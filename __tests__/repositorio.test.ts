jest.mock('expo-sqlite', () => ({
  openDatabaseSync: jest.fn(() => {
    throw new Error('sin SQLite en pruebas');
  }),
}));

jest.mock('../src/services/clienteApi', () => ({
  clienteApi: {
    get: jest.fn(async () => ({ ok: false, error: { codigo: 'SIN_CONEXION', mensaje: 'sin red' } })),
    post: jest.fn(async () => ({ ok: false, error: { codigo: 'SIN_CONEXION', mensaje: 'sin red' } })),
  },
}));

import { crearAlmacenMemoria, crearRepositorio } from '../src/services/RepositorioEventos';
import type { Evento, RespuestaApi } from '../src/types';

const eventoLocal: Evento = {
  id: 'local-1',
  titulo: 'Evento guardado',
  descripcion: '',
  inicio: '2026-12-20T10:00:00Z',
  fin: '2026-12-20T11:00:00Z',
  ubicacion: { lat: 0, lng: 0, etiqueta: 'Centro' },
  categoria: 'social',
  organizadorId: 'yo',
  asistentes: 0,
  actualizadoEn: '2026-12-16T00:00:00Z',
};

function apiFalsa(respuestasPost: boolean[]) {
  let i = 0;
  return {
    async get<T>(_ruta: string, _signal?: AbortSignal): Promise<RespuestaApi<T>> {
      return { ok: false, error: { codigo: 'SIN_CONEXION', mensaje: 'sin red' } };
    },
    async post<T>(_ruta: string, _cuerpo: unknown): Promise<RespuestaApi<T>> {
      const ok = respuestasPost[Math.min(i++, respuestasPost.length - 1)] ?? false;
      return ok
        ? { ok: true, datos: {} as T }
        : { ok: false, error: { codigo: 'SIN_CONEXION', mensaje: 'sin red' } };
    },
  };
}

test('sin conexión lista los eventos guardados en el dispositivo', async () => {
  const almacen = crearAlmacenMemoria();
  almacen.guardar(eventoLocal);
  const repo = crearRepositorio(almacen, apiFalsa([false]));
  const lista = await repo.listar();
  expect(lista.map((e) => e.id)).toEqual(['local-1']);
});

test('sin conexión ni eventos guardados carga los datos de demostración', async () => {
  const repo = crearRepositorio(crearAlmacenMemoria(), apiFalsa([false]));
  const lista = await repo.listar();
  expect(lista.length).toBeGreaterThan(0);
  expect(lista.every((e) => e.id.startsWith('demo-'))).toBe(true);
});

test('asistir sin conexión encola la acción y la sincroniza al volver la red', async () => {
  const almacen = crearAlmacenMemoria();
  const api = apiFalsa([false, true]);
  const repo = crearRepositorio(almacen, api);
  await repo.asistir('local-1');
  expect(almacen.cola()).toHaveLength(1);
  const enviadas = await repo.sincronizarPendientes();
  expect(enviadas).toBe(1);
  expect(almacen.cola()).toHaveLength(0);
});

test('la sincronización se detiene ante un fallo sin perder el orden', async () => {
  const almacen = crearAlmacenMemoria();
  almacen.encolar('asistir', JSON.stringify({ eventoId: 'a' }));
  almacen.encolar('asistir', JSON.stringify({ eventoId: 'b' }));
  const repo = crearRepositorio(almacen, apiFalsa([false]));
  const enviadas = await repo.sincronizarPendientes();
  expect(enviadas).toBe(0);
  expect(almacen.cola().map((c) => JSON.parse(c.datos).eventoId)).toEqual(['a', 'b']);
});

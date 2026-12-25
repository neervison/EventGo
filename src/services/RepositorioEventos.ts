import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { clienteApi } from './clienteApi';
import { eventosEjemplo } from './datosEjemplo';
import type { Evento, RespuestaApi } from '../types';

export interface ItemCola {
  id: number;
  operacion: string;
  datos: string;
}

/** Almacenamiento local de eventos y de la cola de sincronización. */
export interface AlmacenEventos {
  guardar(evento: Evento): void;
  listar(): Evento[];
  encolar(operacion: string, datos: string): void;
  cola(): ItemCola[];
  borrarDeCola(id: number): void;
}

export function crearAlmacenMemoria(): AlmacenEventos {
  const eventos = new Map<string, Evento>();
  const cola: ItemCola[] = [];
  let siguienteId = 1;
  return {
    guardar(e) {
      eventos.set(e.id, e);
    },
    listar() {
      return [...eventos.values()].sort((a, b) => a.inicio.localeCompare(b.inicio));
    },
    encolar(operacion, datos) {
      cola.push({ id: siguienteId++, operacion, datos });
    },
    cola() {
      return [...cola].sort((a, b) => a.id - b.id);
    },
    borrarDeCola(id) {
      const i = cola.findIndex((c) => c.id === id);
      if (i >= 0) cola.splice(i, 1);
    },
  };
}

function crearAlmacenSqlite(): AlmacenEventos {
  const db = SQLite.openDatabaseSync('eventgo.db');
  db.execSync(
    `CREATE TABLE IF NOT EXISTS eventos (id TEXT PRIMARY KEY, datos TEXT NOT NULL, pendiente INTEGER DEFAULT 0);
     CREATE TABLE IF NOT EXISTS cola_sync (id INTEGER PRIMARY KEY AUTOINCREMENT, operacion TEXT NOT NULL, datos TEXT NOT NULL);`,
  );
  return {
    guardar(e) {
      db.runSync('INSERT OR REPLACE INTO eventos (id, datos, pendiente) VALUES (?, ?, ?)', [
        e.id,
        JSON.stringify(e),
        e.pendienteSync ? 1 : 0,
      ]);
    },
    listar() {
      const filas = db.getAllSync<{ datos: string }>('SELECT datos FROM eventos');
      return filas
        .map((f) => JSON.parse(f.datos) as Evento)
        .sort((a, b) => a.inicio.localeCompare(b.inicio));
    },
    encolar(operacion, datos) {
      db.runSync('INSERT INTO cola_sync (operacion, datos) VALUES (?, ?)', [operacion, datos]);
    },
    cola() {
      return db.getAllSync<ItemCola>('SELECT id, operacion, datos FROM cola_sync ORDER BY id');
    },
    borrarDeCola(id) {
      db.runSync('DELETE FROM cola_sync WHERE id = ?', [id]);
    },
  };
}

function crearAlmacen(): AlmacenEventos {
  // En la vista previa web se usa memoria de sesión: SQLite web exige
  // cabeceras especiales del servidor que un archivo estático no da.
  if (Platform.OS === 'web') return crearAlmacenMemoria();
  try {
    return crearAlmacenSqlite();
  } catch {
    return crearAlmacenMemoria();
  }
}

interface ApiEventos {
  get<T>(ruta: string, signal?: AbortSignal): Promise<RespuestaApi<T>>;
  post<T>(ruta: string, cuerpo: unknown): Promise<RespuestaApi<T>>;
  put?<T>(ruta: string, cuerpo: unknown): Promise<RespuestaApi<T>>;
  delete?<T>(ruta: string): Promise<RespuestaApi<T>>;
}

function cuerpoEvento(e: Evento) {
  return {
    titulo: e.titulo,
    descripcion: e.descripcion,
    inicio: e.inicio,
    fin: e.fin,
    ubicacion: e.ubicacion,
    categoria: e.categoria,
    ...(e.imagenUrl ? { imagenUrl: e.imagenUrl } : {}),
  };
}

export const TAMANO_PAGINA = 20;

/**
 * Patrón Repositorio: la interfaz no sabe si los datos vienen de la API
 * o del almacenamiento local. Sin conexión, las acciones se encolan y se
 * envían en orden al recuperar la red.
 */
export function crearRepositorio(almacen: AlmacenEventos, api: ApiEventos = clienteApi) {
  const repositorio = {
    async listar(cursor?: string): Promise<Evento[]> {
      const desde = cursor ? Number(cursor) : 0;
      const res = await api.get<Evento[]>(`/events${cursor ? `?cursor=${cursor}` : ''}`);
      if (res.ok && res.datos) {
        for (const e of res.datos) almacen.guardar(e);
        return res.datos;
      }
      let locales = almacen.listar();
      if (locales.length === 0) {
        for (const e of eventosEjemplo()) almacen.guardar(e);
        locales = almacen.listar();
      }
      return locales.slice(desde, desde + TAMANO_PAGINA);
    },

    listarLocal(): Evento[] {
      return almacen.listar();
    },

    guardarLocal(e: Evento): void {
      almacen.guardar(e);
    },

    /**
     * Crea el evento en la API REST (POST /events). Sin conexión o sin
     * sesión, queda guardado en el equipo como pendiente y se envía al
     * recuperar la red, reemplazando el id local por el del servidor.
     */
    async crear(evento: Evento): Promise<Evento> {
      const res = await api.post<Evento>('/events', cuerpoEvento(evento));
      if (res.ok && res.datos) {
        almacen.guardar(res.datos);
        return res.datos;
      }
      const pendiente = { ...evento, pendienteSync: true };
      almacen.guardar(pendiente);
      almacen.encolar('crear', JSON.stringify(pendiente));
      return pendiente;
    },

    /** Actualiza un evento propio en la API (PUT /events/:id). */
    async actualizar(evento: Evento): Promise<boolean> {
      if (!api.put) return false;
      const res = await api.put<Evento>(`/events/${evento.id}`, cuerpoEvento(evento));
      if (res.ok && res.datos) {
        almacen.guardar(res.datos);
        return true;
      }
      return false;
    },

    /** Elimina un evento propio en la API (DELETE /events/:id). */
    async eliminar(eventoId: string): Promise<boolean> {
      if (!api.delete) return false;
      const res = await api.delete(`/events/${eventoId}`);
      return res.ok;
    },

    async asistir(eventoId: string): Promise<void> {
      const res = await api.post(`/events/${eventoId}/attend`, {});
      if (!res.ok) {
        almacen.encolar('asistir', JSON.stringify({ eventoId }));
      }
    },

    /** Envía en orden las mutaciones pendientes al recuperar la conexión. */
    async sincronizarPendientes(): Promise<number> {
      let enviadas = 0;
      for (const item of almacen.cola()) {
        if (item.operacion === 'crear') {
          const local = JSON.parse(item.datos) as Evento;
          const res = await api.post<Evento>('/events', cuerpoEvento(local));
          if (!res.ok || !res.datos) break;
          almacen.guardar(res.datos);
          almacen.borrarDeCola(item.id);
          enviadas += 1;
          continue;
        }
        if (item.operacion !== 'asistir') {
          almacen.borrarDeCola(item.id);
          continue;
        }
        const datos = JSON.parse(item.datos) as { eventoId: string };
        const res = await api.post(`/events/${datos.eventoId}/attend`, {});
        if (!res.ok) break; // se reintenta en la próxima conexión, sin perder el orden
        almacen.borrarDeCola(item.id);
        enviadas += 1;
      }
      return enviadas;
    },
  };
  return repositorio;
}

export const RepositorioEventos = crearRepositorio(crearAlmacen());

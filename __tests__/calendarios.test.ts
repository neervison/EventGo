import {
  adaptarEventoDispositivo,
  adaptarEventosDispositivo,
  adaptarGoogle,
  adaptarOutlook,
  fusionar,
  importarExternos,
} from '../src/services/calendarios';
import type { Evento } from '../src/types';

const local: Evento = {
  id: '1',
  titulo: 'Título nuevo',
  descripcion: '',
  inicio: '2026-12-20T10:00:00Z',
  fin: '2026-12-20T11:00:00Z',
  ubicacion: { lat: 0, lng: 0, etiqueta: 'X' },
  categoria: 'social',
  organizadorId: 'yo',
  asistentes: 0,
  claveExterna: 'google:abc',
  actualizadoEn: '2026-12-16T10:00:00Z',
  pendienteSync: true,
};

test('adaptadores Google y Outlook producen el mismo modelo', () => {
  const g = adaptarGoogle({
    id: 'abc',
    summary: 'T',
    start: { dateTime: '2026-12-20T10:00:00Z' },
    end: { dateTime: '2026-12-20T11:00:00Z' },
    updated: '2026-12-15T00:00:00Z',
  });
  const o = adaptarOutlook({
    id: 'xyz',
    subject: 'T',
    start: { dateTime: '2026-12-20T10:00:00Z' },
    end: { dateTime: '2026-12-20T11:00:00Z' },
    lastModifiedDateTime: '2026-12-15T00:00:00Z',
  });
  expect(g.claveExterna).toBe('google:abc');
  expect(o.claveExterna).toBe('outlook:xyz');
  expect(g.inicio).toBe(o.inicio);
});

test('una edición local pendiente gana sobre la versión externa', () => {
  const externo = adaptarGoogle({
    id: 'abc',
    summary: 'Título viejo',
    start: { dateTime: '2026-12-20T10:00:00Z' },
    end: { dateTime: '2026-12-20T11:00:00Z' },
    updated: '2026-12-17T00:00:00Z',
  });
  const [resultado] = fusionar([local], [externo]);
  expect(resultado.titulo).toBe('Título nuevo');
});

test('sin edición pendiente gana la versión externa más nueva', () => {
  const sincronizado: Evento = { ...local, pendienteSync: false };
  const externo = adaptarGoogle({
    id: 'abc',
    summary: 'Título actualizado',
    start: { dateTime: '2026-12-20T10:00:00Z' },
    end: { dateTime: '2026-12-20T11:00:00Z' },
    updated: '2026-12-17T00:00:00Z',
  });
  const [resultado] = fusionar([sincronizado], [externo]);
  expect(resultado.titulo).toBe('Título actualizado');
});

test('importar agrega los eventos nuevos sin duplicar los existentes', () => {
  const nuevo = adaptarOutlook({
    id: 'nuevo',
    subject: 'Clase de repaso',
    start: { dateTime: '2026-12-21T10:00:00Z' },
    end: { dateTime: '2026-12-21T11:00:00Z' },
    lastModifiedDateTime: '2026-12-16T00:00:00Z',
  });
  const repetido = adaptarGoogle({
    id: 'abc',
    summary: 'Título viejo',
    start: { dateTime: '2026-12-20T10:00:00Z' },
    end: { dateTime: '2026-12-20T11:00:00Z' },
    updated: '2026-12-15T00:00:00Z',
  });
  const resultado = importarExternos([local], [nuevo, repetido]);
  expect(resultado).toHaveLength(2);
  expect(resultado.map((e) => e.claveExterna)).toEqual(['google:abc', 'outlook:nuevo']);
});


test('el adaptador del equipo conserva lugar y notas al importar', () => {
  const externo = adaptarEventoDispositivo({
    id: 'cal-1',
    title: 'Ensayo del grupo',
    startDate: '2026-12-22T15:00:00Z',
    endDate: '2026-12-22T16:00:00Z',
    location: 'Sala 204',
    notes: 'Traer el informe impreso',
    lastModifiedDate: '2026-12-18T12:00:00Z',
  });
  expect(externo?.claveExterna).toBe('dispositivo:cal-1');
  const [importado] = importarExternos([], externo ? [externo] : []);
  expect(importado.ubicacion.etiqueta).toBe('Sala 204');
  expect(importado.descripcion).toBe('Traer el informe impreso');
});

test('los eventos del equipo inválidos se descartan sin romper la importación', () => {
  const externos = adaptarEventosDispositivo([
    {
      id: 'ok',
      title: 'Válido',
      startDate: '2026-12-22T15:00:00Z',
      endDate: '2026-12-22T16:00:00Z',
    },
    {
      id: 'malo',
      title: '',
      startDate: 'no-es-fecha',
      endDate: '2026-12-22T16:00:00Z',
    },
  ]);
  expect(externos).toHaveLength(1);
  expect(externos[0].claveExterna).toBe('dispositivo:ok');
});

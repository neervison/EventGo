import * as Calendar from 'expo-calendar';
import type { Evento } from '../types';

/**
 * Patrón Adaptador: Google Calendar, Outlook y los calendarios del equipo
 * se traducen a un mismo modelo. La clave externa única evita duplicados
 * al importar; en un conflicto gana la edición local pendiente o la
 * versión con `actualizadoEn` mayor.
 */
export interface EventoCalendario {
  claveExterna: string;
  titulo: string;
  inicio: string;
  fin: string;
  actualizadoEn: string;
  descripcion?: string;
  ubicacionEtiqueta?: string;
  origen?: 'google' | 'outlook' | 'dispositivo';
}

export function adaptarGoogle(e: {
  id: string;
  summary: string;
  start: { dateTime: string };
  end: { dateTime: string };
  updated: string;
  location?: string;
  description?: string;
}): EventoCalendario {
  return {
    claveExterna: `google:${e.id}`,
    titulo: e.summary,
    inicio: e.start.dateTime,
    fin: e.end.dateTime,
    actualizadoEn: e.updated,
    descripcion: e.description,
    ubicacionEtiqueta: e.location,
    origen: 'google',
  };
}

export function adaptarOutlook(e: {
  id: string;
  subject: string;
  start: { dateTime: string };
  end: { dateTime: string };
  lastModifiedDateTime: string;
  location?: { displayName?: string };
  bodyPreview?: string;
}): EventoCalendario {
  return {
    claveExterna: `outlook:${e.id}`,
    titulo: e.subject,
    inicio: e.start.dateTime,
    fin: e.end.dateTime,
    actualizadoEn: e.lastModifiedDateTime,
    descripcion: e.bodyPreview,
    ubicacionEtiqueta: e.location?.displayName,
    origen: 'outlook',
  };
}

export interface EventoDispositivo {
  id: string;
  title: string;
  startDate: Date | string | number;
  endDate: Date | string | number;
  location?: string | null;
  notes?: string | null;
  lastModifiedDate?: Date | string | number | null;
}

function aIso(valor: Date | string | number | null | undefined): string | null {
  if (valor === null || valor === undefined) return null;
  const fecha = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha.toISOString();
}

export function adaptarEventoDispositivo(e: EventoDispositivo): EventoCalendario | null {
  const inicio = aIso(e.startDate);
  const fin = aIso(e.endDate);
  if (!e.id || !e.title?.trim() || !inicio || !fin) return null;
  return {
    claveExterna: `dispositivo:${e.id}`,
    titulo: e.title,
    inicio,
    fin,
    actualizadoEn: aIso(e.lastModifiedDate) ?? inicio,
    descripcion: e.notes ?? undefined,
    ubicacionEtiqueta: e.location ?? undefined,
    origen: 'dispositivo',
  };
}

export function adaptarEventosDispositivo(eventos: EventoDispositivo[]): EventoCalendario[] {
  return eventos
    .map(adaptarEventoDispositivo)
    .filter((e): e is EventoCalendario => e !== null);
}

function fusionarUno(local: Evento, externo: EventoCalendario): Evento {
  const ganaLocal =
    local.pendienteSync === true ||
    new Date(local.actualizadoEn).getTime() >= new Date(externo.actualizadoEn).getTime();
  if (ganaLocal) return local;
  return {
    ...local,
    titulo: externo.titulo,
    descripcion: externo.descripcion ?? local.descripcion,
    inicio: externo.inicio,
    fin: externo.fin,
    ubicacion: {
      ...local.ubicacion,
      etiqueta: externo.ubicacionEtiqueta ?? local.ubicacion.etiqueta,
    },
    actualizadoEn: externo.actualizadoEn,
  };
}

export function fusionar(locales: Evento[], externos: EventoCalendario[]): Evento[] {
  const porClave = new Map(locales.map((e) => [e.claveExterna ?? e.id, e]));
  for (const ext of externos) {
    const local = porClave.get(ext.claveExterna);
    if (local) porClave.set(ext.claveExterna, fusionarUno(local, ext));
  }
  return [...porClave.values()];
}

/**
 * Importa eventos externos: los nuevos se agregan y los que ya existen
 * (misma clave externa) se fusionan sin duplicarse.
 */
export function importarExternos(locales: Evento[], externos: EventoCalendario[]): Evento[] {
  const resultado = fusionar(locales, externos);
  const claves = new Set(resultado.map((e) => e.claveExterna ?? e.id));
  for (const ext of externos) {
    if (claves.has(ext.claveExterna)) continue;
    resultado.push({
      id: ext.claveExterna,
      titulo: ext.titulo,
      descripcion: ext.descripcion ?? 'Importado desde tu calendario externo.',
      inicio: ext.inicio,
      fin: ext.fin,
      ubicacion: {
        lat: -33.4489,
        lng: -70.6693,
        etiqueta: ext.ubicacionEtiqueta ?? 'Calendario externo',
      },
      categoria: 'social',
      organizadorId: 'yo',
      asistentes: 0,
      claveExterna: ext.claveExterna,
      actualizadoEn: ext.actualizadoEn,
    });
    claves.add(ext.claveExterna);
  }
  return resultado.sort((a, b) => a.inicio.localeCompare(b.inicio));
}

export interface ResultadoImportacionCalendarios {
  eventos: Evento[];
  externos: number;
  nuevos: number;
}

/**
 * Importa desde los calendarios del equipo. En Android e iOS esos
 * calendarios ya pueden incluir cuentas Google u Outlook configuradas
 * en el teléfono; EventGo lee los eventos próximos y los fusiona con
 * la misma regla anti-duplicados de los adaptadores.
 */
export async function importarDesdeCalendariosDelEquipo(
  locales: Evento[],
  dias = 30,
): Promise<ResultadoImportacionCalendarios | null> {
  try {
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    if (status !== 'granted') return null;
    const calendarios = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    if (calendarios.length === 0) return { eventos: locales, externos: 0, nuevos: 0 };
    const inicio = new Date();
    const fin = new Date(inicio.getTime() + dias * 24 * 3600 * 1000);
    const delEquipo = await Calendar.getEventsAsync(
      calendarios.map((c) => c.id),
      inicio,
      fin,
    );
    const externos = adaptarEventosDispositivo(delEquipo as unknown as EventoDispositivo[]);
    const eventos = importarExternos(locales, externos);
    return { eventos, externos: externos.length, nuevos: eventos.length - locales.length };
  } catch {
    return null; // sin calendarios disponibles (por ejemplo, vista previa web)
  }
}

export async function agregarAlCalendarioDelEquipo(evento: Evento): Promise<string | null> {
  try {
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    if (status !== 'granted') return null;
    const calendarios = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
    const destino = calendarios.find((c) => c.allowsModifications);
    if (!destino) return null;
    return await Calendar.createEventAsync(destino.id, {
      title: evento.titulo,
      startDate: new Date(evento.inicio),
      endDate: new Date(evento.fin),
      location: evento.ubicacion.etiqueta,
      notes: evento.descripcion,
    });
  } catch {
    return null; // sin calendario disponible (por ejemplo, vista previa web)
  }
}

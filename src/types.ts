export type Categoria = 'cultura' | 'deporte' | 'tecnologia' | 'social';

export interface Ubicacion {
  lat: number;
  lng: number;
  etiqueta: string;
}

export interface Evento {
  id: string;
  titulo: string;
  descripcion: string;
  inicio: string; // ISO 8601
  fin: string;
  ubicacion: Ubicacion;
  categoria: Categoria;
  imagenUrl?: string;
  organizadorId: string;
  asistentes: number;
  /** Clave única del evento en el calendario externo (evita duplicados). */
  claveExterna?: string;
  actualizadoEn: string;
  pendienteSync?: boolean;
}

export interface Usuario {
  id: string;
  nombre: string;
  correo: string;
  preferencias: { avisoPorHora: boolean; avisoPorCercania: boolean; radioMetros: number; plan: PlanCuenta };
}

export interface RespuestaApi<T> {
  ok: boolean;
  datos?: T;
  error?: { codigo: string; mensaje: string };
  siguienteCursor?: string;
}

export type EstrategiaAviso = 'por-hora' | 'por-cercania' | 'silencioso';

export type PlanCuenta = 'gratis' | 'premium';

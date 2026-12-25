import { borrarSeguro, guardarSeguro, leerSeguro } from './almacenSeguro';
import type { RespuestaApi } from '../types';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'https://api.eventgo.example.cl';
const CLAVE_TOKEN = 'eventgo.token-sesion';
const TIEMPO_LIMITE_MS = 4000;

/** Singleton: un único cliente de red para toda la aplicación. */
class ClienteApi {
  private async cabeceras(): Promise<Record<string, string>> {
    const token = await leerSeguro(CLAVE_TOKEN);
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async pedir<T>(ruta: string, opciones: RequestInit, signalExterna?: AbortSignal): Promise<RespuestaApi<T>> {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), TIEMPO_LIMITE_MS);
    const alAbortar = () => control.abort();
    signalExterna?.addEventListener('abort', alAbortar);
    try {
      const res = await fetch(`${BASE}${ruta}`, {
        ...opciones,
        headers: await this.cabeceras(),
        signal: control.signal,
      });
      const datos = (await res.json().catch(() => null)) as RespuestaApi<T> | null;
      if (datos && typeof datos.ok === 'boolean') return datos;
      return {
        ok: false,
        error: { codigo: `HTTP_${res.status}`, mensaje: 'Respuesta no válida del servidor' },
      };
    } catch {
      return { ok: false, error: { codigo: 'SIN_CONEXION', mensaje: 'Sin conexión con el servidor' } };
    } finally {
      clearTimeout(temporizador);
      signalExterna?.removeEventListener('abort', alAbortar);
    }
  }

  async get<T>(ruta: string, signal?: AbortSignal): Promise<RespuestaApi<T>> {
    return this.pedir<T>(ruta, { method: 'GET' }, signal);
  }

  async post<T>(ruta: string, cuerpo: unknown): Promise<RespuestaApi<T>> {
    return this.pedir<T>(ruta, { method: 'POST', body: JSON.stringify(cuerpo) });
  }

  async put<T>(ruta: string, cuerpo: unknown): Promise<RespuestaApi<T>> {
    return this.pedir<T>(ruta, { method: 'PUT', body: JSON.stringify(cuerpo) });
  }

  async delete<T>(ruta: string): Promise<RespuestaApi<T>> {
    return this.pedir<T>(ruta, { method: 'DELETE' });
  }

  async guardarToken(token: string): Promise<void> {
    await guardarSeguro(CLAVE_TOKEN, token);
  }

  async hayToken(): Promise<boolean> {
    return (await leerSeguro(CLAVE_TOKEN)) !== null;
  }

  async cerrarSesion(): Promise<void> {
    await borrarSeguro(CLAVE_TOKEN);
  }
}

export const clienteApi = new ClienteApi();

#!/usr/bin/env node
/**
 * Verifica el contrato del cliente contra el servidor mock local.
 *
 * Levanta `tools/servidor-mock.mjs` en un puerto libre y ejerce los mismos
 * endpoints que consume `src/services/clienteApi.ts`, comprobando la forma
 * RespuestaApi<T> ({ ok, datos?, error? }). Sale con código 1 si algo falla.
 *
 * Uso: `npm run probar-mock`
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PUERTO = 4017;
const BASE = `http://127.0.0.1:${PUERTO}`;
const aqui = path.dirname(fileURLToPath(import.meta.url));

const servidor = spawn(process.execPath, [path.join(aqui, 'servidor-mock.mjs')], {
  env: { ...process.env, PORT: String(PUERTO) },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let fallos = 0;
function comprobar(nombre, condicion, detalle = '') {
  console.log(`${condicion ? 'OK  ' : 'FALLO'} ${nombre}${detalle ? ` — ${detalle}` : ''}`);
  if (!condicion) fallos += 1;
}

async function esperarServidor() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const r = await fetch(`${BASE}/events`);
      if (r.ok) return;
    } catch { /* aún no levanta */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('El servidor mock no levantó');
}

async function pedir(ruta, opciones = {}) {
  const res = await fetch(`${BASE}${ruta}`, {
    ...opciones,
    headers: { 'Content-Type': 'application/json', ...(opciones.headers ?? {}) },
  });
  return { estado: res.status, cuerpo: await res.json() };
}

try {
  await esperarServidor();
  console.log(`Servidor mock levantado en ${BASE}`);

  const lista = await pedir('/events');
  comprobar('GET /events responde ok', lista.cuerpo.ok === true);
  comprobar('GET /events trae los eventos sembrados', Array.isArray(lista.cuerpo.datos) && lista.cuerpo.datos.length === 3,
    `${lista.cuerpo.datos?.length} eventos`);
  const primero = lista.cuerpo.datos[0];
  comprobar('Cada evento trae id, título, inicio y ubicación',
    Boolean(primero.id && primero.titulo && primero.inicio && primero.ubicacion?.etiqueta));

  const sinSesion = await pedir(`/events/${primero.id}/attend`, { method: 'POST', body: '{}' });
  comprobar('POST attend sin sesión devuelve 401 SIN_SESION',
    sinSesion.estado === 401 && sinSesion.cuerpo.error?.codigo === 'SIN_SESION');

  const claveCorta = await pedir('/auth/login', {
    method: 'POST', body: JSON.stringify({ correo: 'ana@ejemplo.cl', clave: '123' }),
  });
  comprobar('POST /auth/login rechaza clave corta', claveCorta.cuerpo.ok === false);

  const login = await pedir('/auth/login', {
    method: 'POST', body: JSON.stringify({ correo: 'ana@ejemplo.cl', clave: 'claveSegura1' }),
  });
  comprobar('POST /auth/login entrega token', login.cuerpo.ok === true && Boolean(login.cuerpo.datos?.token));
  const token = login.cuerpo.datos.token;

  const antes = primero.asistentes;
  const asistencia = await pedir(`/events/${primero.id}/attend`, {
    method: 'POST', body: '{}', headers: { Authorization: `Bearer ${token}` },
  });
  comprobar('POST attend con sesión registra la asistencia',
    asistencia.cuerpo.ok === true && asistencia.cuerpo.datos.asistentes === antes + 1,
    `asistentes ${antes} -> ${asistencia.cuerpo.datos?.asistentes}`);

  const lista2 = await pedir('/events');
  comprobar('La sincronización se refleja al volver a listar',
    lista2.cuerpo.datos.find((e) => e.id === primero.id)?.asistentes === antes + 1);

  const prefs = await pedir('/me/preferences', {
    method: 'POST',
    body: JSON.stringify({ avisoPorHora: true, avisoPorCercania: true, radioMetros: 500 }),
    headers: { Authorization: `Bearer ${token}` },
  });
  comprobar('POST /me/preferences guarda las preferencias', prefs.cuerpo.ok === true);

  const noExiste = await pedir('/events/no-existe/attend', {
    method: 'POST', body: '{}', headers: { Authorization: `Bearer ${token}` },
  });
  comprobar('POST attend a un evento inexistente devuelve 404', noExiste.estado === 404);
} finally {
  servidor.kill();
}

console.log(fallos === 0 ? '\nContrato del cliente verificado contra el mock: todo OK.' : `\n${fallos} comprobaciones fallaron.`);
process.exit(fallos === 0 ? 0 : 1);

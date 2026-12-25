#!/usr/bin/env node
/**
 * Batería de pruebas de la API REST de EventGo.
 *
 * Levanta el servidor real en un puerto libre con una base temporal,
 * ejecuta el flujo completo (registro, sesión, CRUD con permisos,
 * asistencia y preferencias) por HTTP y cuenta los aciertos.
 *
 * Uso: npm run probar-api
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUERTO = 4021;
const BASE = `http://127.0.0.1:${PUERTO}`;
const carpeta = mkdtempSync(join(tmpdir(), 'eventgo-api-'));

const servidor = spawn(process.execPath, [fileURLToPath(new URL('./servidor.mjs', import.meta.url))], {
  env: { ...process.env, PORT: String(PUERTO), JWT_SECRET: 'secreto-de-prueba', EVENTGO_DB: join(carpeta, 'prueba.db') },
  stdio: ['ignore', 'pipe', 'pipe'],
});

servidor.stderr.on('data', (d) => process.stderr.write(`[servidor] ${d}`));
let resultados = [];
function comprobar(nombre, condicion, detalle = '') {
  resultados.push({ nombre, ok: Boolean(condicion), detalle });
  console.log(`${condicion ? 'OK  ' : 'FALLO'} ${nombre}${detalle ? ` — ${detalle}` : ''}`);
}

async function pedir(metodo, ruta, { token, cuerpo } = {}) {
  const res = await fetch(`${BASE}${ruta}`, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}),
  });
  const datos = await res.json().catch(() => null);
  return { estado: res.status, datos };
}

async function esperarServidor() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await pedir('GET', '/health');
      if (r.datos?.ok) return true;
    } catch { /* aún no levanta */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
}

const eventoValido = {
  titulo: 'Taller de fotografía urbana',
  descripcion: 'Salida fotográfica guiada por el centro de Santiago con revisión de encuadres.',
  inicio: new Date(Date.now() + 2 * 86400000).toISOString(),
  fin: new Date(Date.now() + 2 * 86400000 + 3 * 3600000).toISOString(),
  ubicacion: { lat: -33.4372, lng: -70.6506, etiqueta: 'Campus IPSS, Santiago' },
  categoria: 'cultura',
};

try {
  comprobar('el servidor levanta y responde /health', await esperarServidor());

  const salud = await pedir('GET', '/health');
  comprobar('hay eventos semilla para listar', salud.datos?.datos?.eventos >= 3, `${salud.datos?.datos?.eventos} eventos`);

  const registro = await pedir('POST', '/auth/register', {
    cuerpo: { nombre: 'Neervison Laguna', correo: 'neervison@eventgo.cl', clave: 'clave-segura-2026' },
  });
  comprobar('registro crea la cuenta y devuelve token', registro.estado === 201 && registro.datos?.datos?.token);
  const token = registro.datos?.datos?.token;

  const duplicado = await pedir('POST', '/auth/register', {
    cuerpo: { nombre: 'Otro', correo: 'neervison@eventgo.cl', clave: 'clave-segura-2026' },
  });
  comprobar('registro con correo repetido se rechaza (409)', duplicado.estado === 409);

  const claveCorta = await pedir('POST', '/auth/register', {
    cuerpo: { nombre: 'Corto', correo: 'corto@eventgo.cl', clave: '123' },
  });
  comprobar('clave de menos de 8 caracteres se rechaza (400)', claveCorta.estado === 400);

  const loginMalo = await pedir('POST', '/auth/login', { cuerpo: { correo: 'neervison@eventgo.cl', clave: 'incorrecta-123' } });
  comprobar('login con clave incorrecta se rechaza (401)', loginMalo.estado === 401);

  const login = await pedir('POST', '/auth/login', { cuerpo: { correo: 'neervison@eventgo.cl', clave: 'clave-segura-2026' } });
  comprobar('login correcto devuelve token', login.estado === 200 && login.datos?.datos?.token);

  const yo = await pedir('GET', '/me', { token });
  comprobar('GET /me devuelve el usuario de la sesión', yo.datos?.datos?.correo === 'neervison@eventgo.cl');

  const yoSinToken = await pedir('GET', '/me');
  comprobar('GET /me sin token se rechaza (401)', yoSinToken.estado === 401);

  const tokenFalso = await pedir('GET', '/me', { token: 'token.inventado.falso' });
  comprobar('un token con firma falsa se rechaza (401)', tokenFalso.estado === 401);

  const lista = await pedir('GET', '/events');
  comprobar('GET /events lista eventos sin sesión', lista.datos?.ok && lista.datos.datos.length >= 3);

  const creado = await pedir('POST', '/events', { token, cuerpo: eventoValido });
  comprobar('POST /events crea el evento (201)', creado.estado === 201 && creado.datos?.datos?.id);
  const idEvento = creado.datos?.datos?.id;

  const invalido = await pedir('POST', '/events', { token, cuerpo: { ...eventoValido, fin: eventoValido.inicio } });
  comprobar('evento con fin anterior al inicio se rechaza (400)', invalido.estado === 400);

  const sinSesion = await pedir('POST', '/events', { cuerpo: eventoValido });
  comprobar('crear sin sesión se rechaza (401)', sinSesion.estado === 401);

  const detalle = await pedir('GET', `/events/${idEvento}`);
  comprobar('GET /events/:id devuelve el evento creado', detalle.datos?.datos?.titulo === eventoValido.titulo);

  const editado = await pedir('PUT', `/events/${idEvento}`, {
    token,
    cuerpo: { ...eventoValido, titulo: 'Taller de fotografía urbana (editado)' },
  });
  comprobar('PUT del dueño actualiza el evento', editado.estado === 200 && editado.datos?.datos?.titulo.endsWith('(editado)'));

  const otro = await pedir('POST', '/auth/register', {
    cuerpo: { nombre: 'Ignacio Arancibia', correo: 'ignacio@eventgo.cl', clave: 'clave-segura-2026' },
  });
  const tokenOtro = otro.datos?.datos?.token;

  const edicionAjena = await pedir('PUT', `/events/${idEvento}`, { token: tokenOtro, cuerpo: eventoValido });
  comprobar('PUT de otro usuario se rechaza (403)', edicionAjena.estado === 403);

  const antes = (await pedir('GET', `/events/${idEvento}`)).datos?.datos?.asistentes;
  const asistencia = await pedir('POST', `/events/${idEvento}/attend`, { token: tokenOtro });
  comprobar('asistencia suma un asistente', asistencia.datos?.datos?.asistentes === antes + 1);
  const asistencia2 = await pedir('POST', `/events/${idEvento}/attend`, { token: tokenOtro });
  comprobar('la segunda asistencia del mismo usuario no suma de nuevo', asistencia2.datos?.datos?.asistentes === antes + 1 && asistencia2.datos?.datos?.yaAsistia === true);

  const asistenciaSinToken = await pedir('POST', `/events/${idEvento}/attend`);
  comprobar('asistir sin sesión se rechaza (401)', asistenciaSinToken.estado === 401);

  const prefs = await pedir('POST', '/me/preferences', { token, cuerpo: { avisoPorCercania: false, radioMetros: 800 } });
  comprobar('preferencias se guardan', prefs.datos?.datos?.radioMetros === 800 && prefs.datos?.datos?.avisoPorCercania === false);
  const prefsLeidas = await pedir('GET', '/me/preferences', { token });
  comprobar('preferencias se leen de vuelta', prefsLeidas.datos?.datos?.radioMetros === 800);

  const borradoAjeno = await pedir('DELETE', `/events/${idEvento}`, { token: tokenOtro });
  comprobar('DELETE de otro usuario se rechaza (403)', borradoAjeno.estado === 403);

  const borrado = await pedir('DELETE', `/events/${idEvento}`, { token });
  comprobar('DELETE del dueño elimina el evento', borrado.estado === 200);
  const yaNoEsta = await pedir('GET', `/events/${idEvento}`);
  comprobar('el evento eliminado ya no existe (404)', yaNoEsta.estado === 404);
} finally {
  servidor.kill();
  await new Promise((r) => servidor.once('exit', r));
  try {
    rmSync(carpeta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch { /* en Windows la base temporal puede seguir tomada un instante */ }
}

const ok = resultados.filter((r) => r.ok).length;
console.log(`\nAPI de EventGo verificada: ${ok}/${resultados.length} comprobaciones en verde`);
process.exit(ok === resultados.length ? 0 : 1);

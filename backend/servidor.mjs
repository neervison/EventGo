#!/usr/bin/env node
/**
 * API REST de EventGo: autenticación con JWT y CRUD de eventos.
 *
 * Servidor real sin dependencias externas: usa solo módulos de Node
 * (node:http, node:sqlite y node:crypto). Las claves se guardan con
 * scrypt y sal aleatoria; la sesión viaja en un JWT HS256 firmado con
 * JWT_SECRET. Los datos persisten en SQLite (backend/data/eventgo.db).
 *
 * Contrato (el mismo que consume src/services/clienteApi.ts):
 *   RespuestaApi<T> = { ok, datos?, error?: { codigo, mensaje }, siguienteCursor? }
 *
 *   GET    /health                 estado del servicio
 *   POST   /auth/register          { nombre, correo, clave } -> { token, usuario }
 *   POST   /auth/login             { correo, clave }         -> { token, usuario }
 *   GET    /me                     usuario de la sesión (Bearer)
 *   GET    /events?cursor=N        lista pública paginada (20 por página)
 *   GET    /events/:id             detalle de un evento
 *   POST   /events                 crea un evento (Bearer)
 *   PUT    /events/:id             actualiza un evento propio (Bearer, dueño)
 *   DELETE /events/:id             elimina un evento propio (Bearer, dueño)
 *   POST   /events/:id/attend      registra asistencia (Bearer, una por usuario)
 *   GET    /me/preferences         preferencias de aviso (Bearer)
 *   POST   /me/preferences         guarda preferencias de aviso (Bearer)
 *
 * Uso local:  npm run api            (puerto 4010)
 * Despliegue: cualquier host Node (Render, Railway, Fly.io…):
 *             comando de inicio `node backend/servidor.mjs`,
 *             variables PORT y JWT_SECRET (obligatoria en producción).
 */
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUERTO = Number(process.env.PORT ?? 4010);
const SECRETO = process.env.JWT_SECRET ?? 'secreto-de-desarrollo-eventgo';
const TAMANO_PAGINA = 20;
const CATEGORIAS = new Set(['cultura', 'deporte', 'tecnologia', 'social']);

// ---------------------------------------------------------------- base de datos
const rutaDb = process.env.EVENTGO_DB ?? fileURLToPath(new URL('./data/eventgo.db', import.meta.url));
mkdirSync(dirname(rutaDb), { recursive: true });
const db = new DatabaseSync(rutaDb);
db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE,
    clave_hash TEXT NOT NULL,
    preferencias TEXT NOT NULL DEFAULT '{"avisoPorHora":true,"avisoPorCercania":true,"radioMetros":500,"plan":"gratis"}',
    creado_en TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS eventos (
    id TEXT PRIMARY KEY,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    inicio TEXT NOT NULL,
    fin TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    etiqueta TEXT NOT NULL,
    categoria TEXT NOT NULL,
    imagen_url TEXT,
    organizador_id TEXT NOT NULL REFERENCES usuarios(id),
    asistentes INTEGER NOT NULL DEFAULT 0,
    actualizado_en TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS asistencias (
    evento_id TEXT NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
    usuario_id TEXT NOT NULL REFERENCES usuarios(id),
    creado_en TEXT NOT NULL,
    PRIMARY KEY (evento_id, usuario_id)
  );
`);

// ---------------------------------------------------------------- utilidades
const ahora = () => new Date().toISOString();
const nuevoId = (prefijo) => `${prefijo}-${randomBytes(6).toString('hex')}`;

function hashClave(clave) {
  const sal = randomBytes(16).toString('hex');
  const hash = scryptSync(clave, sal, 64).toString('hex');
  return `${sal}:${hash}`;
}

function claveCorrecta(clave, guardado) {
  const [sal, hash] = guardado.split(':');
  const calculado = scryptSync(clave, sal, 64);
  return timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

const b64url = (datos) => Buffer.from(datos).toString('base64url');

function firmarJwt(usuario) {
  const cabecera = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const cuerpo = b64url(
    JSON.stringify({ sub: usuario.id, correo: usuario.correo, exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600 }),
  );
  const firma = createHmac('sha256', SECRETO).update(`${cabecera}.${cuerpo}`).digest('base64url');
  return `${cabecera}.${cuerpo}.${firma}`;
}

function verificarJwt(token) {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  const [cabecera, cuerpo, firma] = partes;
  const esperada = createHmac('sha256', SECRETO).update(`${cabecera}.${cuerpo}`).digest('base64url');
  if (firma.length !== esperada.length) return null;
  if (!timingSafeEqual(Buffer.from(firma), Buffer.from(esperada))) return null;
  try {
    const datos = JSON.parse(Buffer.from(cuerpo, 'base64url').toString());
    if (datos.exp * 1000 < Date.now()) return null;
    return datos;
  } catch {
    return null;
  }
}

function usuarioDeSesion(req) {
  const cabecera = req.headers.authorization ?? '';
  if (!cabecera.startsWith('Bearer ')) return null;
  const datos = verificarJwt(cabecera.slice(7));
  if (!datos) return null;
  return db.prepare('SELECT * FROM usuarios WHERE id = ?').get(datos.sub) ?? null;
}

function usuarioPublico(u) {
  return { id: u.id, nombre: u.nombre, correo: u.correo, preferencias: JSON.parse(u.preferencias) };
}

function eventoPublico(e) {
  return {
    id: e.id,
    titulo: e.titulo,
    descripcion: e.descripcion,
    inicio: e.inicio,
    fin: e.fin,
    ubicacion: { lat: e.lat, lng: e.lng, etiqueta: e.etiqueta },
    categoria: e.categoria,
    ...(e.imagen_url ? { imagenUrl: e.imagen_url } : {}),
    organizadorId: e.organizador_id,
    asistentes: e.asistentes,
    actualizadoEn: e.actualizado_en,
  };
}

function responder(res, codigo, cuerpo) {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(cuerpo));
}

const error = (res, codigoHttp, codigo, mensaje) =>
  responder(res, codigoHttp, { ok: false, error: { codigo, mensaje } });

function leerJson(req) {
  return new Promise((resolve) => {
    let datos = '';
    req.on('data', (trozo) => { datos += trozo; });
    req.on('end', () => {
      try { resolve(datos ? JSON.parse(datos) : {}); } catch { resolve(null); }
    });
  });
}

/** Validación del evento en el servidor (segunda línea tras la del cliente). */
function validarEvento(cuerpo) {
  if (!cuerpo || typeof cuerpo !== 'object') return 'Cuerpo JSON no válido.';
  const { titulo, descripcion, inicio, fin, ubicacion, categoria } = cuerpo;
  if (typeof titulo !== 'string' || titulo.trim().length < 3) return 'El título debe tener al menos 3 caracteres.';
  if (typeof descripcion !== 'string' || descripcion.trim().length < 10) return 'La descripción debe tener al menos 10 caracteres.';
  const ini = Date.parse(inicio);
  const fn = Date.parse(fin);
  if (Number.isNaN(ini) || Number.isNaN(fn)) return 'Las fechas deben ser ISO 8601 válidas.';
  if (fn <= ini) return 'La fecha de término debe ser posterior a la de inicio.';
  if (!ubicacion || typeof ubicacion.lat !== 'number' || typeof ubicacion.lng !== 'number') return 'La ubicación necesita latitud y longitud numéricas.';
  if (ubicacion.lat < -90 || ubicacion.lat > 90 || ubicacion.lng < -180 || ubicacion.lng > 180) return 'Coordenadas fuera de rango.';
  if (typeof ubicacion.etiqueta !== 'string' || ubicacion.etiqueta.trim().length < 3) return 'La etiqueta del lugar es obligatoria.';
  if (!CATEGORIAS.has(categoria)) return 'Categoría no válida.';
  return null;
}

// ---------------------------------------------------------------- datos semilla
function sembrar() {
  const hay = db.prepare('SELECT COUNT(*) AS n FROM usuarios').get();
  if (hay.n > 0) return;
  const organizador = {
    id: 'usr-equipo-eventgo',
    nombre: 'Equipo EventGo',
    correo: 'equipo@eventgo.cl',
  };
  db.prepare('INSERT INTO usuarios (id, nombre, correo, clave_hash, creado_en) VALUES (?, ?, ?, ?, ?)')
    .run(organizador.id, organizador.nombre, organizador.correo, hashClave('clave-equipo-2026'), ahora());
  const enDias = (dias, hora) => {
    const f = new Date();
    f.setDate(f.getDate() + dias);
    f.setHours(hora, 0, 0, 0);
    return f.toISOString();
  };
  const semilla = [
    ['srv-feria-tech', 'Feria Tech 2026', 'Muestra de proyectos de tecnología con charlas cortas y stands de emprendimientos.', enDias(1, 10), enDias(1, 18), -33.4489, -70.6693, 'Centro Cultural, Santiago', 'tecnologia', 128],
    ['srv-taller-ux', 'Taller UX para aplicaciones móviles', 'Diseño de interfaces accesibles: jerarquía visual, contraste y pruebas con lector de pantalla.', enDias(2, 12), enDias(2, 14), -33.4372, -70.6506, 'Campus IPSS, Santiago', 'tecnologia', 42],
    ['srv-concierto', 'Concierto al aire libre', 'Bandas locales en el parque. Trae tu manta; el aviso por cercanía te recuerda al llegar.', enDias(3, 20), enDias(3, 23), -33.4264, -70.6187, 'Parque Bicentenario, Vitacura', 'cultura', 310],
  ];
  const insertar = db.prepare(
    `INSERT INTO eventos (id, titulo, descripcion, inicio, fin, lat, lng, etiqueta, categoria, organizador_id, asistentes, actualizado_en)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const e of semilla) insertar.run(...e.slice(0, 9), organizador.id, e[9], ahora());
}
sembrar();

// ---------------------------------------------------------------- servidor
const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PUERTO}`);
  const ruta = url.pathname;
  const metodo = req.method;

  try {
    if (metodo === 'GET' && ruta === '/health') {
      const n = db.prepare('SELECT COUNT(*) AS n FROM eventos').get();
      responder(res, 200, { ok: true, datos: { estado: 'ok', eventos: n.n } });
      return;
    }

    if (metodo === 'POST' && ruta === '/auth/register') {
      const cuerpo = await leerJson(req);
      const { nombre, correo, clave } = cuerpo ?? {};
      if (typeof nombre !== 'string' || nombre.trim().length < 2) return error(res, 400, 'VALIDACION', 'El nombre es obligatorio.');
      if (typeof correo !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return error(res, 400, 'VALIDACION', 'Correo no válido.');
      if (typeof clave !== 'string' || clave.length < 8) return error(res, 400, 'VALIDACION', 'La clave debe tener al menos 8 caracteres.');
      const existe = db.prepare('SELECT id FROM usuarios WHERE correo = ?').get(correo.toLowerCase());
      if (existe) return error(res, 409, 'CORREO_EN_USO', 'Ya existe una cuenta con ese correo.');
      const usuario = { id: nuevoId('usr'), nombre: nombre.trim(), correo: correo.toLowerCase() };
      db.prepare('INSERT INTO usuarios (id, nombre, correo, clave_hash, creado_en) VALUES (?, ?, ?, ?, ?)')
        .run(usuario.id, usuario.nombre, usuario.correo, hashClave(clave), ahora());
      const creado = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(usuario.id);
      responder(res, 201, { ok: true, datos: { token: firmarJwt(creado), usuario: usuarioPublico(creado) } });
      return;
    }

    if (metodo === 'POST' && ruta === '/auth/login') {
      const cuerpo = await leerJson(req);
      const { correo, clave } = cuerpo ?? {};
      const usuario = typeof correo === 'string'
        ? db.prepare('SELECT * FROM usuarios WHERE correo = ?').get(correo.toLowerCase())
        : null;
      if (!usuario || typeof clave !== 'string' || !claveCorrecta(clave, usuario.clave_hash)) {
        return error(res, 401, 'CREDENCIALES', 'Correo o clave incorrectos.');
      }
      responder(res, 200, { ok: true, datos: { token: firmarJwt(usuario), usuario: usuarioPublico(usuario) } });
      return;
    }

    if (metodo === 'GET' && ruta === '/me') {
      const usuario = usuarioDeSesion(req);
      if (!usuario) return error(res, 401, 'SIN_SESION', 'Inicia sesión para continuar.');
      responder(res, 200, { ok: true, datos: usuarioPublico(usuario) });
      return;
    }

    if (metodo === 'GET' && ruta === '/events') {
      const desde = Math.max(0, Number(url.searchParams.get('cursor') ?? 0) || 0);
      const filas = db.prepare('SELECT * FROM eventos ORDER BY inicio ASC LIMIT ? OFFSET ?')
        .all(TAMANO_PAGINA + 1, desde);
      const hayMas = filas.length > TAMANO_PAGINA;
      responder(res, 200, {
        ok: true,
        datos: filas.slice(0, TAMANO_PAGINA).map(eventoPublico),
        ...(hayMas ? { siguienteCursor: String(desde + TAMANO_PAGINA) } : {}),
      });
      return;
    }

    const detalle = ruta.match(/^\/events\/([^/]+)$/);
    if (metodo === 'GET' && detalle) {
      const evento = db.prepare('SELECT * FROM eventos WHERE id = ?').get(detalle[1]);
      if (!evento) return error(res, 404, 'NO_ENCONTRADO', 'El evento no existe.');
      responder(res, 200, { ok: true, datos: eventoPublico(evento) });
      return;
    }

    if (metodo === 'POST' && ruta === '/events') {
      const usuario = usuarioDeSesion(req);
      if (!usuario) return error(res, 401, 'SIN_SESION', 'Inicia sesión para crear eventos.');
      const cuerpo = await leerJson(req);
      const problema = validarEvento(cuerpo);
      if (problema) return error(res, 400, 'VALIDACION', problema);
      const id = nuevoId('evt');
      db.prepare(
        `INSERT INTO eventos (id, titulo, descripcion, inicio, fin, lat, lng, etiqueta, categoria, imagen_url, organizador_id, asistentes, actualizado_en)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      ).run(id, cuerpo.titulo.trim(), cuerpo.descripcion.trim(), cuerpo.inicio, cuerpo.fin,
        cuerpo.ubicacion.lat, cuerpo.ubicacion.lng, cuerpo.ubicacion.etiqueta.trim(), cuerpo.categoria,
        typeof cuerpo.imagenUrl === 'string' ? cuerpo.imagenUrl : null, usuario.id, ahora());
      const creado = db.prepare('SELECT * FROM eventos WHERE id = ?').get(id);
      responder(res, 201, { ok: true, datos: eventoPublico(creado) });
      return;
    }

    if (metodo === 'PUT' && detalle) {
      const usuario = usuarioDeSesion(req);
      if (!usuario) return error(res, 401, 'SIN_SESION', 'Inicia sesión para editar eventos.');
      const evento = db.prepare('SELECT * FROM eventos WHERE id = ?').get(detalle[1]);
      if (!evento) return error(res, 404, 'NO_ENCONTRADO', 'El evento no existe.');
      if (evento.organizador_id !== usuario.id) return error(res, 403, 'SIN_PERMISO', 'Solo el organizador puede editar este evento.');
      const cuerpo = await leerJson(req);
      const problema = validarEvento(cuerpo);
      if (problema) return error(res, 400, 'VALIDACION', problema);
      db.prepare(
        `UPDATE eventos SET titulo = ?, descripcion = ?, inicio = ?, fin = ?, lat = ?, lng = ?, etiqueta = ?, categoria = ?, imagen_url = ?, actualizado_en = ?
         WHERE id = ?`,
      ).run(cuerpo.titulo.trim(), cuerpo.descripcion.trim(), cuerpo.inicio, cuerpo.fin,
        cuerpo.ubicacion.lat, cuerpo.ubicacion.lng, cuerpo.ubicacion.etiqueta.trim(), cuerpo.categoria,
        typeof cuerpo.imagenUrl === 'string' ? cuerpo.imagenUrl : evento.imagen_url, ahora(), detalle[1]);
      const actualizado = db.prepare('SELECT * FROM eventos WHERE id = ?').get(detalle[1]);
      responder(res, 200, { ok: true, datos: eventoPublico(actualizado) });
      return;
    }

    if (metodo === 'DELETE' && detalle) {
      const usuario = usuarioDeSesion(req);
      if (!usuario) return error(res, 401, 'SIN_SESION', 'Inicia sesión para eliminar eventos.');
      const evento = db.prepare('SELECT * FROM eventos WHERE id = ?').get(detalle[1]);
      if (!evento) return error(res, 404, 'NO_ENCONTRADO', 'El evento no existe.');
      if (evento.organizador_id !== usuario.id) return error(res, 403, 'SIN_PERMISO', 'Solo el organizador puede eliminar este evento.');
      db.prepare('DELETE FROM asistencias WHERE evento_id = ?').run(detalle[1]);
      db.prepare('DELETE FROM eventos WHERE id = ?').run(detalle[1]);
      responder(res, 200, { ok: true, datos: { eliminado: detalle[1] } });
      return;
    }

    const asistir = ruta.match(/^\/events\/([^/]+)\/attend$/);
    if (metodo === 'POST' && asistir) {
      const usuario = usuarioDeSesion(req);
      if (!usuario) return error(res, 401, 'SIN_SESION', 'Inicia sesión para registrar tu asistencia.');
      const evento = db.prepare('SELECT * FROM eventos WHERE id = ?').get(asistir[1]);
      if (!evento) return error(res, 404, 'NO_ENCONTRADO', 'El evento no existe.');
      const previa = db.prepare('SELECT 1 FROM asistencias WHERE evento_id = ? AND usuario_id = ?').get(asistir[1], usuario.id);
      if (!previa) {
        db.prepare('INSERT INTO asistencias (evento_id, usuario_id, creado_en) VALUES (?, ?, ?)').run(asistir[1], usuario.id, ahora());
        db.prepare('UPDATE eventos SET asistentes = asistentes + 1, actualizado_en = ? WHERE id = ?').run(ahora(), asistir[1]);
      }
      const actualizado = db.prepare('SELECT asistentes FROM eventos WHERE id = ?').get(asistir[1]);
      responder(res, 200, { ok: true, datos: { eventoId: asistir[1], asistentes: actualizado.asistentes, yaAsistia: Boolean(previa) } });
      return;
    }

    if (metodo === 'GET' && ruta === '/me/preferences') {
      const usuario = usuarioDeSesion(req);
      if (!usuario) return error(res, 401, 'SIN_SESION', 'Inicia sesión para ver tus preferencias.');
      responder(res, 200, { ok: true, datos: JSON.parse(usuario.preferencias) });
      return;
    }

    if (metodo === 'POST' && ruta === '/me/preferences') {
      const usuario = usuarioDeSesion(req);
      if (!usuario) return error(res, 401, 'SIN_SESION', 'Inicia sesión para guardar preferencias.');
      const cuerpo = await leerJson(req);
      if (!cuerpo || typeof cuerpo !== 'object') return error(res, 400, 'VALIDACION', 'Cuerpo JSON no válido.');
      const actuales = JSON.parse(usuario.preferencias);
      const nuevas = {
        avisoPorHora: typeof cuerpo.avisoPorHora === 'boolean' ? cuerpo.avisoPorHora : actuales.avisoPorHora,
        avisoPorCercania: typeof cuerpo.avisoPorCercania === 'boolean' ? cuerpo.avisoPorCercania : actuales.avisoPorCercania,
        radioMetros: Number.isFinite(cuerpo.radioMetros) ? Math.min(5000, Math.max(50, cuerpo.radioMetros)) : actuales.radioMetros,
        plan: cuerpo.plan === 'premium' ? 'premium' : actuales.plan,
      };
      db.prepare('UPDATE usuarios SET preferencias = ? WHERE id = ?').run(JSON.stringify(nuevas), usuario.id);
      responder(res, 200, { ok: true, datos: nuevas });
      return;
    }

    error(res, 404, 'RUTA_NO_ENCONTRADA', `No existe ${metodo} ${ruta}.`);
  } catch (e) {
    error(res, 500, 'ERROR_INTERNO', 'Error interno del servidor.');
  }
});

servidor.listen(PUERTO, () => {
  console.log(`API de EventGo en http://localhost:${PUERTO}`);
  console.log(`Base de datos: ${rutaDb}`);
});

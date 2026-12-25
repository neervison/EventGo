#!/usr/bin/env node
/**
 * Servidor mock local de la API de EventGo.
 *
 * Implementa, sin dependencias, el mismo contrato que consume
 * `src/services/clienteApi.ts` (RespuestaApi<T>: { ok, datos?, error? }):
 *
 *   GET  /events?cursor=N        lista eventos paginados (20 por página)
 *   POST /events/:id/attend      registra asistencia (requiere Bearer)
 *   POST /auth/login             { correo, clave } -> { token }
 *   POST /auth/register          { nombre, correo, clave } -> { token }
 *   POST /me/preferences         guarda preferencias de aviso (Bearer)
 *
 * Es un servidor de desarrollo para probar el cliente contra HTTP real en
 * local. NO es el servidor productivo: los datos viven en memoria y el
 * token es de demostración. Uso: `npm run mock` (puerto 4010) y la app con
 * EXPO_PUBLIC_API_URL=http://localhost:4010.
 */
import { createServer } from 'node:http';

const PUERTO = Number(process.env.PORT ?? 4010);
const TAMANO_PAGINA = 20;

const enDias = (dias, hora) => {
  const f = new Date();
  f.setDate(f.getDate() + dias);
  f.setHours(hora, 0, 0, 0);
  return f.toISOString();
};

const eventos = [
  {
    id: 'srv-feria-tech',
    titulo: 'Feria Tech 2026',
    descripcion: 'Muestra de proyectos de tecnología con charlas cortas y stands de emprendimientos.',
    inicio: enDias(1, 10),
    fin: enDias(1, 18),
    ubicacion: { lat: -33.4489, lng: -70.6693, etiqueta: 'Centro Cultural, Santiago' },
    categoria: 'tecnologia',
    asistentes: 128,
    actualizadoEn: new Date().toISOString(),
  },
  {
    id: 'srv-taller-ux',
    titulo: 'Taller UX para aplicaciones móviles',
    descripcion: 'Diseño de interfaces accesibles: jerarquía visual, contraste y pruebas con lector de pantalla.',
    inicio: enDias(2, 12),
    fin: enDias(2, 14),
    ubicacion: { lat: -33.4372, lng: -70.6506, etiqueta: 'Campus IPSS, Santiago' },
    categoria: 'tecnologia',
    asistentes: 42,
    actualizadoEn: new Date().toISOString(),
  },
  {
    id: 'srv-concierto',
    titulo: 'Concierto al aire libre',
    descripcion: 'Bandas locales en el parque. Trae tu manta; el aviso por cercanía te recuerda al llegar.',
    inicio: enDias(3, 20),
    fin: enDias(3, 23),
    ubicacion: { lat: -33.4264, lng: -70.6187, etiqueta: 'Parque Bicentenario, Vitacura' },
    categoria: 'cultura',
    asistentes: 310,
    actualizadoEn: new Date().toISOString(),
  },
];

const preferencias = new Map();

function responder(res, codigo, cuerpo) {
  const texto = JSON.stringify(cuerpo);
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(texto);
}

function leerJson(req) {
  return new Promise((resolve) => {
    let datos = '';
    req.on('data', (trozo) => { datos += trozo; });
    req.on('end', () => {
      try { resolve(datos ? JSON.parse(datos) : {}); } catch { resolve({}); }
    });
  });
}

function autorizado(req) {
  const cabecera = req.headers.authorization ?? '';
  return cabecera.startsWith('Bearer token-demo-');
}

const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PUERTO}`);
  const ruta = url.pathname;

  if (req.method === 'GET' && ruta === '/events') {
    const desde = Number(url.searchParams.get('cursor') ?? 0);
    const pagina = eventos.slice(desde, desde + TAMANO_PAGINA);
    const siguiente = desde + TAMANO_PAGINA < eventos.length
      ? String(desde + TAMANO_PAGINA)
      : undefined;
    responder(res, 200, { ok: true, datos: pagina, siguienteCursor: siguiente });
    return;
  }

  const asistir = ruta.match(/^\/events\/([^/]+)\/attend$/);
  if (req.method === 'POST' && asistir) {
    if (!autorizado(req)) {
      responder(res, 401, { ok: false, error: { codigo: 'SIN_SESION', mensaje: 'Inicia sesión para registrar tu asistencia.' } });
      return;
    }
    const evento = eventos.find((e) => e.id === asistir[1]);
    if (!evento) {
      responder(res, 404, { ok: false, error: { codigo: 'NO_ENCONTRADO', mensaje: 'El evento no existe.' } });
      return;
    }
    evento.asistentes += 1;
    evento.actualizadoEn = new Date().toISOString();
    responder(res, 200, { ok: true, datos: { eventoId: evento.id, asistentes: evento.asistentes } });
    return;
  }

  if (req.method === 'POST' && (ruta === '/auth/login' || ruta === '/auth/register')) {
    const { correo, clave } = await leerJson(req);
    if (!correo || !clave || clave.length < 8) {
      responder(res, 400, { ok: false, error: { codigo: 'CREDENCIALES', mensaje: 'Correo y clave de al menos 8 caracteres.' } });
      return;
    }
    responder(res, 200, { ok: true, datos: { token: `token-demo-${correo}` } });
    return;
  }

  if (req.method === 'POST' && ruta === '/me/preferences') {
    if (!autorizado(req)) {
      responder(res, 401, { ok: false, error: { codigo: 'SIN_SESION', mensaje: 'Inicia sesión para guardar preferencias.' } });
      return;
    }
    const cuerpo = await leerJson(req);
    preferencias.set(req.headers.authorization, cuerpo);
    responder(res, 200, { ok: true, datos: cuerpo });
    return;
  }

  responder(res, 404, { ok: false, error: { codigo: 'RUTA_NO_ENCONTRADA', mensaje: `No existe ${req.method} ${ruta}.` } });
});

servidor.listen(PUERTO, () => {
  console.log(`Servidor mock de EventGo en http://localhost:${PUERTO}`);
  console.log(`Eventos sembrados: ${eventos.length}`);
});

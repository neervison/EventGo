# API REST de EventGo

Servidor real de EventGo: autenticación con JWT y CRUD de eventos, sin
dependencias externas (solo módulos de Node: `node:http`, `node:sqlite`
y `node:crypto`). Las claves se guardan con scrypt y sal aleatoria, la
sesión viaja en un JWT HS256 y los datos persisten en SQLite.

## Cómo correrla

```bash
npm run api          # servidor en http://localhost:4010
npm run probar-api   # batería completa: 25 comprobaciones por HTTP
```

La app la consume definiendo la URL base al partir:

```bash
EXPO_PUBLIC_API_URL=http://localhost:4010 npx expo run:android
```

En el emulador Android, `localhost` del computador se alcanza como
`http://10.0.2.2:4010`. Sin la variable, la app funciona con sus datos
locales y encola las acciones para sincronizarlas después.

## Endpoints

| Método y ruta | Sesión | Qué hace |
|---|---|---|
| `GET /health` | no | Estado del servicio y conteo de eventos |
| `POST /auth/register` | no | Crea la cuenta y devuelve token y usuario |
| `POST /auth/login` | no | Inicia sesión y devuelve token y usuario |
| `GET /me` | sí | Usuario de la sesión |
| `GET /events?cursor=N` | no | Lista pública paginada (20 por página) |
| `GET /events/:id` | no | Detalle de un evento |
| `POST /events` | sí | Crea un evento (validado en el servidor) |
| `PUT /events/:id` | sí, dueño | Actualiza un evento propio |
| `DELETE /events/:id` | sí, dueño | Elimina un evento propio |
| `POST /events/:id/attend` | sí | Registra asistencia (una por usuario) |
| `GET /me/preferences` | sí | Lee las preferencias de aviso |
| `POST /me/preferences` | sí | Guarda las preferencias de aviso |

Todas las respuestas usan el contrato `RespuestaApi<T>`:
`{ ok, datos?, error?: { codigo, mensaje }, siguienteCursor? }`.

## Despliegue

Cualquier host Node sirve (Render, Railway, Fly.io…):

- Comando de inicio: `node backend/servidor.mjs`
- Variables: `PORT` (la asigna el host) y `JWT_SECRET` (obligatoria en
  producción; sin ella se usa un secreto de desarrollo).
- La base SQLite se crea sola en `backend/data/eventgo.db` (se puede
  mover con `EVENTGO_DB`). En hosts con disco efímero conviene un
  volumen persistente o migrar a Postgres.

## Alternativa Supabase

El profesor sugirió Supabase o AWS Amplify como opciones de backend.
`supabase.sql` trae el mismo modelo listo para pegar en el editor SQL
de un proyecto Supabase: tablas `eventos` y `asistencias` con Row Level
Security (lectura pública, escritura solo del dueño) usando Supabase
Auth para las cuentas. La evidencia ejecutada de este proyecto es la de
la API Node (`npm run probar-api`, 25/25), que implementa el mismo
contrato REST que consume la app.

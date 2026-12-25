# EventGo — Examen Desarrollo de Aplicaciones Móviles

Aplicación móvil para gestionar eventos y actividades, construida con
**Expo + React Native + TypeScript** por Neervison Bonny Laguna Sánchez,
Ignacio Arancibia Arce y Joaquín Gallardo Larrere (IF206IINF, profesor
Boris Marcelo Belmar Muñoz).

## Por qué esta tecnología

Elegimos **Expo con React Native y TypeScript**, la misma base que venimos
trabajando desde las unidades anteriores de la asignatura. La razón es
práctica: con React Native escribimos una sola base de código que se dibuja
con vistas nativas en Android e iOS, sin mantener dos aplicaciones. Los
módulos de Expo nos dan los periféricos del teléfono —GPS con geocercas,
notificaciones, cámara, calendario y almacenamiento seguro— con una API
uniforme y los permisos declarados, sin escribir código nativo por separado
para cada sistema. TypeScript define los tipos de los eventos, los usuarios
y las respuestas de la API, así un dato que no calza aparece como error al
compilar y no cuando el usuario ya está usando la aplicación. Es el
equivalente funcional de lo que la pauta pide con Ionic y Capacitor, como se
detalla en la tabla de equivalencia del informe del examen.

## Ejecutar

```bash
npm ci
npx expo run:android  # compilación de desarrollo en emulador Android (no corre en Expo Go)
npm run web           # vista previa en el navegador
npm test              # Jest: 28/28 pruebas en 7 suites
npm run typecheck     # tsc --noEmit
npm run e2e           # WebdriverIO + Appium: 2/2 en el emulador EVU_4_7 (requiere compilación de desarrollo)
```

Sin servidor de API la aplicación funciona igual: guarda los eventos en
SQLite, encola las acciones sin conexión y carga eventos de demostración
para recorrerla. La URL de la API se configura con `EXPO_PUBLIC_API_URL`
(ver `.env.example`).

## API REST con autenticación y CRUD de eventos

El proyecto incluye su API REST real en `backend/` (Node sin dependencias
externas, SQLite, claves con scrypt y sesión JWT): registro e inicio de
sesión, CRUD completo de eventos con permisos de dueño, asistencia una
por usuario y preferencias. La app la consume con
`EXPO_PUBLIC_API_URL` y, sin conexión, guarda en el equipo y sincroniza
después.

```bash
npm run api           # levanta la API en http://localhost:4010
npm run probar-api    # batería completa por HTTP: 25/25 comprobaciones
EXPO_PUBLIC_API_URL=http://10.0.2.2:4010 npx expo run:android   # emulador Android
```

Detalle de endpoints, despliegue y la alternativa Supabase (SQL con Row
Level Security listo para pegar) en `backend/README.md`. La evidencia de
la verificación está en `docs/evidencias/api-rest.txt` y
`docs/evidencias/api-sesion.txt`.

## Servidor mock local

Para probar el cliente sin base de datos, el proyecto conserva un
servidor mock sin dependencias que implementa el mismo contrato
(`GET /events`, `POST /events/:id/attend`, `POST /auth/login`,
`POST /auth/register`, `POST /me/preferences`):

```bash
npm run mock          # levanta el mock en http://localhost:4010
npm run probar-mock   # verifica el contrato del cliente contra el mock
```

Es un servidor de desarrollo (datos en memoria, token de demostración).
La evidencia de la verificación está en `docs/evidencias/mock-api.txt`.

## Qué incluye

- Crear, buscar y asistir a eventos (lista virtualizada, paginación por cursor).
- Pestañas Inicio, Buscar y Perfil; filtros por categoría y «Cerca de mí».
- Notificaciones push y recordatorios por hora y por cercanía (geocercas de 500 m).
- Sincronización e importación con Google Calendar y Outlook (adaptadores,
  clave externa única, sin duplicados).
- Cámara para la foto del evento y registro de asistencia con QR; GPS,
  acelerómetro (agitar para actualizar) y vibración háptica.
- Funcionamiento sin conexión: SQLite + cola de mutaciones pendientes.
- Autenticación con token en SecureStore y clave mínima de 8 caracteres.
- Accesibilidad WCAG 2.2 AA: etiquetas, roles, contraste y objetivos de 48 pt.
- Optimización: caché de React Query, debounce de 300 ms, cancelación y reintentos.

## Estructura

- `app/` — rutas de Expo Router: pestañas (inicio, buscar, perfil), detalle,
  crear, sesión y registro con QR.
- `src/components/` — `TarjetaEvento`, `BotonPrimario`, `ChipFiltro`,
  `ListaEventos` (presentacionales).
- `src/hooks/` — `useEventos`, `useUbicacion`, `useSesion`, `useDebounce`.
- `backend/` — API REST real (autenticación JWT, CRUD de eventos, SQLite) y su batería de pruebas.
- `src/services/` — API, repositorio offline, notificaciones, calendarios,
  validación, preferencias y almacén seguro.
- `__tests__/` — Jest. `e2e/` — WebdriverIO + Appium.

## Repositorio

https://github.com/neervison/EventGo

## Evidencias

![Goyo, la mascota de EventGo](assets/mascota.png)

![Cerca de mí con distancias en el emulador](docs/evidencias/10-gps-cerca-de-mi.png)

![Detalle con distancia](docs/evidencias/11-gps-detalle-distancia.png)

![Notificación de geocerca](docs/evidencias/12-gps-geocerca.png)

![Evento creado con la API andando](docs/evidencias/13-evento-creado-api.png)

![Appium en verde, 2 de 2](docs/evidencias/14-appium-verde.png)

El resto de las capturas está en `docs/evidencias/`.

## Pruebas verificadas

- Jest: **28/28** pruebas en 7 suites.
- API REST por HTTP: **25/25** comprobaciones (`npm run probar-api`).
- Appium en el emulador EVU_4_7: **2/2** especificaciones en verde
  (crear un evento y buscar desde la pestaña Buscar). Evidencia en
  `docs/evidencias/resultado-appium.txt`.
- GPS real en el emulador: «Cerca de mí» con distancias, detalle con
  distancia, geocerca y evento creado contra la API andando
  (Figuras 16 a 20 del informe del examen).

## Integrantes y asignatura

Neervison Bonny Laguna Sánchez, Ignacio Arancibia Arce y Joaquín
Gallardo Larrere. Desarrollo de Aplicaciones Móviles (IF206IINF),
Instituto Profesional San Sebastián, profesor Boris Marcelo Belmar Muñoz.

# Evidencias de ejecución

Capturas reales de EventGo en ejecución (vista previa web en viewport de teléfono), ya con Goyo, la mascota de la aplicación:

- `01-inicio.png` — Inicio con Goyo saludando, filtros y eventos.
- `02-detalle.png` — Detalle de Feria Tech 2026.
- `03-crear.png` — Formulario de creación de evento.
- `04-perfil.png` — Perfil con Goyo junto a «Mi cuenta»: avisos, plan Premium demo e importación desde calendarios del equipo.
- `05-creando.png` — Formulario completado (Taller de fotografía).
- `06-evento-creado.png` — El evento creado aparece en Inicio, bajo el saludo de Goyo.
- `07-asistencia.png` — Asistencia confirmada en pantalla, con Goyo celebrando.
- `08-buscar-vacio.png` — Búsqueda sin resultados: Goyo guía hacia otra palabra o las categorías de Inicio.
- `09-pruebas.png` — Terminal con Jest, TypeScript y E2E web en verde.
- `10-instalacion.png` — Terminal con instalación limpia y compilación web.

Salidas de comandos verificadas:

- `instalacion.txt` — `npm ci`: 1.504 paquetes; compilación web: 1.139 módulos.
- `jest.txt` — Jest: 7 suites, 28 de 28 pruebas en verde (corrida del 25 de diciembre de 2026).
- `typecheck.txt` — `tsc --noEmit` sin errores.
- `e2e-web.txt` — Playwright: 3 de 3 flujos E2E web en verde (teclado, crear evento y Premium demo).
- `api-rest.txt` — Batería de la API REST real (`npm run probar-api`): 25 de 25 comprobaciones en verde (registro, sesión JWT, CRUD con permisos de dueño, asistencia y preferencias).
- `api-sesion.txt` — Sesión HTTP real contra la API: registro, creación de evento, asistencia y listado con respuestas 201/200.
- `mock-api.txt` — Contrato del cliente verificado contra el servidor mock local.

El 25 de diciembre de 2026 se ejecutó Appium/WebdriverIO de forma nativa en el emulador Android EVU_4_7: la automatización creó el Evento E2E y el GPS mostró distancias en «Cerca de mí» y en el detalle, con notificación de geocerca (`10-gps-cerca-de-mi.png`, `11-gps-detalle-distancia.png`, `12-gps-geocerca.png`). Tras corregir la ruta de especificaciones de `e2e/wdio.conf.ts`, los selectores de pestaña y el estado inicial en `e2e/eventgo.e2e.ts`, y activar Premium demo (el plan gratis permite 3 eventos propios), la repetición cerró en verde: **2 passing (6m 4.5s)**, Spec Files 1 passed, 1 total (100% completed) en 00:06:07 (`14-appium-verde.png`; transcripción y registro anterior en `resultado-appium.txt`). Ese mismo día, con la API real andando en el computador (puerto 4010) y la aplicación abierta contra ella desde el emulador, se creó desde el formulario el evento «Taller de navidad EventGo», visible primero en «Cerca de mí» a 0.0 km (`13-evento-creado-api.png`, Figura 19 del informe). La API aún no está publicada en la nube.

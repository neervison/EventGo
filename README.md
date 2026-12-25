# EventGo

Aplicación móvil de gestión de eventos desarrollada con Expo, React Native y TypeScript para la asignatura **IF206IINF Desarrollo de Aplicaciones Móviles**.

**Integrantes**

- Neervison Bonny Laguna Sánchez
- Ignacio Arancibia Arce
- Joaquín Gallardo Larrere

**Docente:** Boris Marcelo Belmar Muñoz

**Código fuente:** [https://github.com/neervison/EventGo](https://github.com/neervison/EventGo)

## Descripción

EventGo permite descubrir, crear y asistir a eventos. Cada evento tiene título, descripción, fecha, lugar y categoría, y la aplicación avisa a tiempo: recordatorios por hora y por cercanía con geocercas de 500 metros, filtro «Cerca de mí» con la distancia real a cada evento y funcionamiento sin conexión, con los cambios encolados para sincronizar después. Incluye su API REST real con autenticación y CRUD de eventos, importación desde los calendarios del equipo y adaptadores de Google Calendar y Outlook.

![Goyo, la mascota de EventGo](assets/mascota.png)

**Qué se ve:** Goyo, la mascota de EventGo, un zorro con entrada de evento y pin de ubicación. Acompaña al usuario en las pantallas de la aplicación.

## ¿Por qué usamos estas tecnologías?

Elegimos **Expo con React Native y TypeScript**, la misma base que venimos trabajando desde las unidades anteriores de la asignatura. La razón es práctica: con React Native escribimos una sola base de código que se dibuja con vistas nativas en Android e iOS, sin mantener dos aplicaciones. Los módulos de Expo nos dan los periféricos del teléfono —GPS con geocercas, notificaciones, cámara, calendario y almacenamiento seguro— con una API uniforme y los permisos declarados, sin escribir código nativo por separado para cada sistema. TypeScript define los tipos de los eventos, los usuarios y las respuestas de la API, así un dato que no calza aparece como error al compilar y no cuando el usuario ya está usando la aplicación. Es el equivalente funcional de lo que la pauta pide con Ionic y Capacitor, como se detalla en la tabla de equivalencia del informe del examen.

## Funcionalidades

- Crear, buscar y asistir a eventos, con lista virtualizada y paginación por cursor.
- Pestañas Inicio, Buscar y Perfil, con filtros por categoría y «Cerca de mí» con distancias.
- Notificaciones push y recordatorios por hora y por cercanía (geocercas de 500 m).
- API REST real con autenticación JWT y CRUD de eventos con permisos de dueño.
- Sincronización e importación con Google Calendar y Outlook, sin duplicados.
- Cámara para la foto del evento y registro de asistencia con código QR.
- GPS, acelerómetro (agitar para actualizar) y vibración háptica.
- Almacenamiento local en SQLite y funcionamiento sin conexión, con cola de sincronización.
- Accesibilidad: etiquetas, roles, contraste y objetivos de 48 pt.

## Tecnologías

- Expo SDK 58
- React Native
- TypeScript
- Expo Router
- Expo Location, Notifications, Camera, Calendar, Sensors, Haptics
- Expo SQLite y Expo SecureStore
- Node.js con SQLite para la API REST (`backend/`)
- Jest, Playwright y WebdriverIO con Appium

## Requisitos

- Node.js 20 o superior
- npm
- Android Studio para utilizar un emulador, o un dispositivo físico con compilación de desarrollo (la aplicación no corre en Expo Go)

## Instalación

```bash
npm ci
```

## Ejecución

```bash
npx expo run:android
```

Para la vista previa en el navegador:

```bash
npm run web
```

Sin servidor de API la aplicación funciona igual: guarda los eventos en SQLite, encola las acciones sin conexión y carga eventos de demostración para recorrerla. La URL de la API se configura con `EXPO_PUBLIC_API_URL` (ver `.env.example`).

## API REST

La API real vive en `backend/` (Node sin dependencias externas, SQLite, claves con scrypt y sesión JWT): registro e inicio de sesión, CRUD completo de eventos con permisos de dueño, asistencia una por usuario y preferencias.

```bash
npm run api           # levanta la API en http://localhost:4010
npm run probar-api    # batería completa por HTTP: 25/25 comprobaciones
EXPO_PUBLIC_API_URL=http://10.0.2.2:4010 npx expo run:android   # emulador Android
```

Detalle de endpoints, despliegue y la alternativa Supabase en `backend/README.md`. También se conserva un servidor mock local (`npm run mock`, `npm run probar-mock`) para probar el cliente sin base de datos.

## Pruebas

Verificación de tipos:

```bash
npm run typecheck
```

Pruebas unitarias y de servicios:

```bash
npm test
```

La suite contiene **28 pruebas en 7 suites**. Las pruebas de extremo a extremo web con Playwright son **3 flujos en verde**, la batería de la API pasa **25 de 25** comprobaciones por HTTP real y la corrida nativa con Appium en el emulador EVU_4_7 cerró con **2 de 2 especificaciones en verde** (crear un evento y buscar desde la pestaña Buscar):

```bash
npx appium
npm run e2e
```

## Seguridad

- Clave mínima de ocho caracteres, con letras y números.
- Claves guardadas con scrypt y sal en la API; sesión con token JWT.
- Token almacenado en el almacén seguro del sistema (Expo SecureStore).
- Validación de datos en la aplicación y en el servidor.
- Ningún secreto en el código.

## Evidencias

### 1. Inicio con próximos eventos

![Inicio de EventGo con Goyo y próximos eventos](docs/evidencias/01-inicio.png)

**Qué se ve y qué prueba:** la pantalla de Inicio con Goyo, los filtros por categoría y la lista de próximos eventos con fecha, lugar y asistentes. Prueba que la aplicación carga y muestra los eventos disponibles.

### 2. Detalle de un evento

![Detalle de la Feria Tech 2026](docs/evidencias/02-detalle.png)

**Qué se ve y qué prueba:** el detalle de la Feria Tech 2026 con fecha, lugar, descripción, asistentes y los botones para asistir, registrar asistencia con QR y compartir. Prueba la navegación desde la lista al detalle de cada evento.

### 3. Formulario para crear un evento

![Formulario de creación de evento vacío](docs/evidencias/03-crear.png)

**Qué se ve y qué prueba:** el formulario «Crear evento» con título, descripción, fecha, hora, lugar, categoría, recordatorio y foto del evento. Prueba que la creación pide todos los datos del evento en una sola pantalla.

### 4. Perfil, avisos y plan

![Perfil con avisos, plan y calendarios externos](docs/evidencias/04-perfil.png)

**Qué se ve y qué prueba:** la pestaña Perfil con la cuenta, los interruptores de aviso una hora antes y al acercarse a 500 metros, el plan con Premium demo y la importación desde calendarios del equipo. Prueba las preferencias del usuario y los calendarios externos.

### 5. Creando un evento con los datos llenos

![Formulario con el Taller de fotografía completado](docs/evidencias/05-creando.png)

**Qué se ve y qué prueba:** el formulario completado con el Taller de fotografía, su descripción, fecha, hora, lugar en el Campus IPSS, categoría Social y recordatorio una hora antes. Prueba el llenado real antes de guardar.

### 6. Evento creado en la lista

![Taller de fotografía ya creado en Inicio](docs/evidencias/06-evento-creado.png)

**Qué se ve y qué prueba:** Inicio con el Taller de fotografía ya en la lista de próximos eventos. Prueba que el evento guardado queda disponible de inmediato en la aplicación.

### 7. Asistencia confirmada

![Asistencia confirmada en la Feria Tech 2026](docs/evidencias/07-asistencia.png)

**Qué se ve y qué prueba:** el detalle de la Feria Tech 2026 con Goyo avisando «¡Asistirás! Programamos tus avisos para este evento» y el botón «Asistencia confirmada». Prueba la confirmación de asistencia y la programación de avisos.

### 8. Búsqueda sin resultados

![Búsqueda sin resultados con Goyo](docs/evidencias/08-buscar-vacio.png)

**Qué se ve y qué prueba:** la pestaña Buscar con un texto que no calza con ningún evento y el mensaje «No encontramos eventos con eso», acompañado por Goyo. Prueba que la búsqueda responde bien también cuando no hay resultados.

### 9. Permiso de ubicación

![Permiso de ubicación precisa en el emulador](docs/evidencias/09-gps-permiso.png)

**Qué se ve y qué prueba:** el diálogo del teléfono pidiendo permiso de ubicación para EventGo, con ubicación precisa mientras se usa la aplicación. Prueba que el GPS se pide con el permiso oficial del sistema.

### 10. Pruebas automáticas en la terminal

![Terminal con pruebas Jest, tipos y Playwright en verde](docs/evidencias/09-pruebas.png)

**Qué se ve y qué prueba:** la terminal con las suites Jest en verde, la verificación de tipos sin errores y los 3 flujos web de Playwright aprobados. Prueba la verificación automática del código y de los flujos principales.

### 11. Cerca de mí con distancias

![Cerca de mí con distancias en el emulador](docs/evidencias/10-gps-cerca-de-mi.png)

**Qué se ve y qué prueba:** la lista «Cerca de mí» en el emulador, con los eventos ordenados por distancia y la Feria Tech 2026 a 0.0 km primero. Prueba que el GPS entrega la ubicación y la aplicación calcula la distancia a cada evento.

### 12. Instalación y exportación web

![Terminal de instalación y exportación web](docs/evidencias/10-instalacion.png)

**Qué se ve y qué prueba:** la terminal con la instalación de dependencias terminada y la exportación web de Expo generada. Prueba que el proyecto se instala y compila desde cero.

### 13. Detalle del evento con su distancia

![Detalle del evento con su distancia](docs/evidencias/11-gps-detalle-distancia.png)

**Qué se ve y qué prueba:** el detalle del Evento E2E con el texto «A 0.0 km de ti» y la asistencia confirmada. Prueba que la distancia también se muestra dentro de cada evento, no solo en la lista.

### 14. Aplicación con datos de demostración

![Inicio de EventGo con eventos de demostración](docs/evidencias/12-app-mock.png)

**Qué se ve y qué prueba:** Inicio funcionando con los eventos de demostración cargados, sin depender del servidor. Prueba que la aplicación se puede recorrer completa en modo local.

### 15. Notificación de geocerca

![Notificación de geocerca al acercarse a un evento](docs/evidencias/12-gps-geocerca.png)

**Qué se ve y qué prueba:** la notificación «Estás cerca de un evento» que llegó sola al teléfono. Prueba la geocerca de 500 metros: al entrar en la zona del evento, la aplicación avisa sin que el usuario la esté mirando.

### 16. Evento creado con la API andando

![Evento creado desde la aplicación con la API andando](docs/evidencias/13-evento-creado-api.png)

**Qué se ve y qué prueba:** el Taller de navidad EventGo recién creado, primero en la lista a 0.0 km. Prueba la creación real desde el formulario de la aplicación contra la API REST andando en el computador.

### 17. Appium en verde en el emulador

![Appium en verde, 2 de 2 especificaciones](docs/evidencias/14-appium-verde.png)

**Qué se ve y qué prueba:** la terminal de Appium con 2 pruebas en verde. Prueba de forma automática, en el emulador real, que la aplicación muestra los eventos, permite crear uno nuevo y busca desde la pestaña Buscar.

Los registros de texto de las verificaciones están en `docs/evidencias/`.


## Estructura del proyecto

```text
EventGo/
├── app/            # rutas de Expo Router: pestañas, detalle, crear, sesión
├── assets/         # ícono y mascota Goyo
├── backend/        # API REST real y su batería de pruebas
├── docs/evidencias/  # capturas y registros de verificación
├── e2e/            # WebdriverIO y Appium
├── src/
│   ├── components/ # componentes presentacionales
│   ├── hooks/      # useEventos, useUbicacion, useSesion
│   └── services/   # API, repositorio offline, notificaciones, calendarios
├── tools/          # servidor mock local
└── __tests__/      # pruebas Jest
```

/**
 * Configuración de WebdriverIO + Appium para las pruebas de extremo a
 * extremo sobre un emulador Android con la compilación de desarrollo
 * instalada (`npx expo run:android`).
 * Requiere el servidor de Appium con el driver UiAutomator2.
 *
 * El nombre del emulador y la versión de Android se pueden ajustar sin
 * tocar este archivo, con variables de entorno:
 *   ANDROID_DEVICE_NAME=Pixel_8_API_34 ANDROID_PLATFORM_VERSION=14 npm run e2e
 * Si no se definen, se usan los valores por defecto de abajo. Para ver
 * el nombre exacto de tu emulador: `emulator -list-avds`.
 */
const deviceName = process.env.ANDROID_DEVICE_NAME ?? 'Pixel_8_API_34';
const platformVersion = process.env.ANDROID_PLATFORM_VERSION ?? '14';

export const config = {
  runner: 'local',
  specs: ['./*.e2e.ts'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:deviceName': deviceName,
      'appium:platformVersion': platformVersion,
      'appium:automationName': 'UiAutomator2',
      'appium:appPackage': 'cl.ipss.eventgo',
      'appium:appActivity': '.MainActivity',
      'appium:noReset': true,
      // Acepta automáticamente los diálogos de permisos del sistema
      // (ubicación, notificaciones) al abrir la aplicación.
      'appium:autoGrantPermissions': true,
    },
  ],
  logLevel: 'info',
  bail: 0,
  waitforTimeout: 30000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,
  services: ['appium'],
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: { ui: 'bdd', timeout: 240000 },
};

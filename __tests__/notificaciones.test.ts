jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  setNotificationChannelAsync: jest.fn(async () => undefined),
  getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[demo]' })),
  scheduleNotificationAsync: jest.fn(async () => 'id-aviso'),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

jest.mock('expo-location', () => ({
  requestBackgroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  startGeofencingAsync: jest.fn(async () => undefined),
  GeofencingEventType: { Enter: 1, Exit: 2 },
}));

jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
}));

import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { manejarGeocerca, programarAviso, registrarPush } from '../src/services/notificaciones';
import type { Evento } from '../src/types';

const evento: Evento = {
  id: 'evt-1',
  titulo: 'Feria Tech 2026',
  descripcion: '',
  inicio: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
  fin: new Date(Date.now() + 5 * 3600 * 1000).toISOString(),
  ubicacion: { lat: -33.4489, lng: -70.6693, etiqueta: 'Centro Cultural' },
  categoria: 'tecnologia',
  organizadorId: 'yo',
  asistentes: 0,
  actualizadoEn: new Date().toISOString(),
};

beforeEach(() => jest.clearAllMocks());

test('la estrategia silenciosa no programa ningún aviso', async () => {
  await programarAviso(evento, 'silencioso');
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  expect(Location.startGeofencingAsync).not.toHaveBeenCalled();
});

test('el aviso por hora se programa una hora antes del evento', async () => {
  await programarAviso(evento, 'por-hora');
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  const llamada = (Notifications.scheduleNotificationAsync as jest.Mock).mock.calls[0][0];
  expect(llamada.content.data.eventoId).toBe('evt-1');
  const fechaAviso = (llamada.trigger.date as Date).getTime();
  expect(new Date(evento.inicio).getTime() - fechaAviso).toBe(60 * 60 * 1000);
});

test('el aviso por cercanía registra una geocerca de 500 metros', async () => {
  await programarAviso(evento, 'por-cercania');
  expect(Location.startGeofencingAsync).toHaveBeenCalledWith('eventgo-cercania', [
    expect.objectContaining({ identifier: 'evt-1', radius: 500, notifyOnEnter: true }),
  ]);
});

test('registrarPush devuelve el token cuando hay permiso', async () => {
  await expect(registrarPush()).resolves.toBe('ExponentPushToken[demo]');
});

test('manejarGeocerca avisa de inmediato al entrar en la zona del evento', async () => {
  await manejarGeocerca({
    data: {
      eventType: Location.GeofencingEventType.Enter,
      region: { identifier: 'evt-1', latitude: -33.4489, longitude: -70.6693, radius: 500 },
    },
    error: null,
    executionInfo: { eventId: '1', taskName: 'eventgo-cercania' },
  });
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  const llamada = (Notifications.scheduleNotificationAsync as jest.Mock).mock.calls[0][0];
  expect(llamada.content.data.eventoId).toBe('evt-1');
  expect(llamada.trigger).toBeNull();
});

test('manejarGeocerca no avisa al salir de la zona del evento', async () => {
  await manejarGeocerca({
    data: {
      eventType: Location.GeofencingEventType.Exit,
      region: { identifier: 'evt-1', latitude: -33.4489, longitude: -70.6693, radius: 500 },
    },
    error: null,
    executionInfo: { eventId: '2', taskName: 'eventgo-cercania' },
  });
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('manejarGeocerca no avisa cuando la tarea recibe un error', async () => {
  await manejarGeocerca({
    data: {
      eventType: Location.GeofencingEventType.Enter,
      region: { identifier: 'evt-1', latitude: -33.4489, longitude: -70.6693, radius: 500 },
    },
    error: { code: 'error-geocerca', message: 'No se pudo leer la geocerca' },
    executionInfo: { eventId: '3', taskName: 'eventgo-cercania' },
  });
  expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
});

import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import type { Evento, EstrategiaAviso } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const TAREA_CERCANIA = 'eventgo-cercania';

type DatosGeocerca = {
  eventType: Location.GeofencingEventType;
  region: Location.LocationRegion;
};

/** Tarea de geocerca: al entrar en la zona de un evento, avisa de inmediato. */
export async function manejarGeocerca({ data, error }: TaskManager.TaskManagerTaskBody<DatosGeocerca>): Promise<void> {
  if (error) return;
  if (data?.eventType === Location.GeofencingEventType.Enter && data.region?.identifier) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Estás cerca de un evento',
        body: 'Abre EventGo para registrar tu asistencia.',
        data: { eventoId: data.region.identifier },
      },
      trigger: null,
    });
  }
}

if (Platform.OS !== 'web') {
  TaskManager.defineTask(TAREA_CERCANIA, manejarGeocerca);
}

export async function registrarPush(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return null;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('eventos', {
        name: 'Eventos',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const token = await Notifications.getExpoPushTokenAsync();
    return token.data;
  } catch {
    return null;
  }
}

/** Patrón Estrategia: el aviso cambia según la preferencia del usuario. */
export async function programarAviso(evento: Evento, estrategia: EstrategiaAviso): Promise<void> {
  if (estrategia === 'silencioso') return;
  try {
    await programarAvisoInterno(evento, estrategia);
  } catch {
    // El aviso es un complemento: si la plataforma no lo soporta
    // (por ejemplo, la vista previa web), el evento se guarda igual.
  }
}

async function programarAvisoInterno(evento: Evento, estrategia: EstrategiaAviso): Promise<void> {
  if (estrategia === 'por-hora') {
    const unaHoraAntes = new Date(evento.inicio).getTime() - 60 * 60 * 1000;
    if (unaHoraAntes <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `En una hora: ${evento.titulo}`,
        body: evento.ubicacion.etiqueta,
        data: { eventoId: evento.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(unaHoraAntes) },
    });
    return;
  }
  // por-cercania: geocerca del sistema operativo (sin GPS continuo)
  const { status } = await Location.requestBackgroundPermissionsAsync();
  if (status !== 'granted') return;
  await Location.startGeofencingAsync(TAREA_CERCANIA, [
    {
      identifier: evento.id,
      latitude: evento.ubicacion.lat,
      longitude: evento.ubicacion.lng,
      radius: 500,
      notifyOnEnter: true,
    },
  ]);
}

/** Patrón Observador: reacciona a los push recibidos en tiempo real. */
export function escucharNotificaciones(alRecibir: (eventoId: string) => void): () => void {
  const sub = Notifications.addNotificationReceivedListener((n) => {
    const id = n.request.content.data?.eventoId;
    if (typeof id === 'string') alRecibir(id);
  });
  return () => sub.remove();
}

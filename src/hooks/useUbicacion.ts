import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import type { Ubicacion } from '../types';

export type EstadoUbicacion =
  | 'cargando'
  | 'disponible'
  | 'sin-permiso'
  | 'servicios-desactivados'
  | 'sin-senal';

/** GPS en primer plano; mantiene una suscripción para recibir la primera fijación disponible. */
export function useUbicacion() {
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [estado, setEstado] = useState<EstadoUbicacion>('cargando');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let activo = true;
    let suscripcion: { remove: () => void } | undefined;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    let hayUbicacion = false;
    let etiquetaResuelta = false;

    const aplicarPosicion = (posicion: Location.LocationObject) => {
      if (!activo) return;
      if (temporizador) clearTimeout(temporizador);
      hayUbicacion = true;
      setEstado('disponible');
      setUbicacion((anterior) => ({
        lat: posicion.coords.latitude,
        lng: posicion.coords.longitude,
        etiqueta: anterior?.etiqueta ?? 'Mi ubicación',
      }));

      if (!etiquetaResuelta) {
        etiquetaResuelta = true;
        void Location.reverseGeocodeAsync(posicion.coords)
          .then(([lugar]) => {
            if (activo && lugar?.city) {
              setUbicacion((anterior) => anterior && { ...anterior, etiqueta: lugar.city! });
            }
          })
          .catch(() => {});
      }
    };

    const localizar = async () => {
      setEstado('cargando');
      try {
        const permiso = await Location.requestForegroundPermissionsAsync();
        if (!activo) return;
        if (permiso.status !== 'granted') {
          setEstado('sin-permiso');
          return;
        }
        if (!(await Location.hasServicesEnabledAsync())) {
          setEstado('servicios-desactivados');
          return;
        }

        temporizador = setTimeout(() => {
          if (activo && !hayUbicacion) setEstado('sin-senal');
        }, 15000);

        try {
          const ultima = await Location.getLastKnownPositionAsync();
          if (ultima) aplicarPosicion(ultima);
        } catch {
          // Continúa con la ubicación actual aunque no haya una posición en caché.
        }

        try {
          suscripcion = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              timeInterval: 5000,
              distanceInterval: 10,
            },
            aplicarPosicion,
          );
        } catch {
          if (!hayUbicacion && activo) setEstado('sin-senal');
        }

        try {
          aplicarPosicion(
            await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.High,
              mayShowUserSettingsDialog: true,
            }),
          );
        } catch {
          if (activo && !hayUbicacion) setEstado('sin-senal');
        }
      } catch {
        if (activo && !hayUbicacion) setEstado('sin-senal');
      }
    };

    void localizar();
    return () => {
      activo = false;
      if (temporizador) clearTimeout(temporizador);
      suscripcion?.remove();
    };
  }, [intento]);

  return { ubicacion, estado, reintentar: () => setIntento((valor) => valor + 1) };
}

export function distanciaKm(a: Ubicacion, b: Ubicacion): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(async () => ({ coords: { latitude: 0, longitude: 0 } })),
  reverseGeocodeAsync: jest.fn(async () => [{ city: 'Santiago' }]),
  Accuracy: { Balanced: 3 },
}));

import { distanciaKm } from '../src/hooks/useUbicacion';

test('la distancia entre un punto y sí mismo es cero', () => {
  const p = { lat: -33.4489, lng: -70.6693, etiqueta: 'Santiago' };
  expect(distanciaKm(p, p)).toBe(0);
});

test('la distancia Santiago–Valparaíso es de unos 98 km en línea recta', () => {
  const santiago = { lat: -33.4489, lng: -70.6693, etiqueta: 'Santiago' };
  const valparaiso = { lat: -33.0472, lng: -71.6127, etiqueta: 'Valparaíso' };
  const d = distanciaKm(santiago, valparaiso);
  expect(d).toBeGreaterThan(95);
  expect(d).toBeLessThan(102);
});

test('el concierto queda a 0,4 km de la ubicación de prueba del emulador', () => {
  const ubicacion = { lat: -33.4248, lng: -70.615, etiqueta: 'Providencia' };
  const concierto = { lat: -33.4264, lng: -70.6187, etiqueta: 'Parque Bicentenario' };

  expect(distanciaKm(ubicacion, concierto)).toBeCloseTo(0.4, 1);
});

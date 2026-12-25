import React from 'react';
import { act, create } from 'react-test-renderer';
import { useUbicacion } from '../src/hooks/useUbicacion';

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  hasServicesEnabledAsync: jest.fn(async () => true),
  getLastKnownPositionAsync: jest.fn(async () => null),
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
  getCurrentPositionAsync: jest.fn(() => new Promise(() => {})),
  Accuracy: { Balanced: 3, High: 4 },
}));

let estadoUbicacion = 'cargando';

function SondaUbicacion() {
  estadoUbicacion = useUbicacion().estado;
  return null;
}

test('deja de mostrar carga si el GPS no entrega ubicación', async () => {
  jest.useFakeTimers();
  let renderer: ReturnType<typeof create> | undefined;

  try {
    await act(async () => {
      renderer = create(React.createElement(SondaUbicacion));
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(estadoUbicacion).toBe('cargando');

    act(() => {
      jest.advanceTimersByTime(15000);
    });
    expect(estadoUbicacion).toBe('sin-senal');
  } finally {
    if (renderer) act(() => renderer?.unmount());
    jest.useRealTimers();
  }
});

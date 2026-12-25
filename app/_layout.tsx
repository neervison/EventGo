import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { escucharNotificaciones, registrarPush } from '../src/services/notificaciones';
import { RepositorioEventos } from '../src/services/RepositorioEventos';

const clienteConsultas = new QueryClient();

export default function Raiz() {
  useEffect(() => {
    void registrarPush();
    void RepositorioEventos.sincronizarPendientes();
    const dejarDeEscuchar = escucharNotificaciones(() => {
      void clienteConsultas.invalidateQueries({ queryKey: ['eventos'] });
    });
    return dejarDeEscuchar;
  }, []);

  return (
    <QueryClientProvider client={clienteConsultas}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="event/[id]" options={{ title: 'Detalle del evento' }} />
        <Stack.Screen name="create" options={{ title: 'Crear evento' }} />
        <Stack.Screen name="login" options={{ title: 'Iniciar sesión' }} />
        <Stack.Screen name="qr" options={{ title: 'Registrar asistencia' }} />
      </Stack>
    </QueryClientProvider>
  );
}

import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { BotonPrimario } from '../../src/components/BotonPrimario';
import { Mascota } from '../../src/components/Mascota';
import { useAsistir, useEventos } from '../../src/hooks/useEventos';
import { distanciaKm, useUbicacion } from '../../src/hooks/useUbicacion';
import { agregarAlCalendarioDelEquipo } from '../../src/services/calendarios';
import { programarAviso } from '../../src/services/notificaciones';
import { cargarPreferencias } from '../../src/services/preferencias';
import { tema } from '../../src/theme';

export default function DetalleEvento() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useEventos();
  const { ubicacion, estado: estadoUbicacion, reintentar: reintentarUbicacion } = useUbicacion();
  const asistir = useAsistir();
  const [confirmado, setConfirmado] = useState(false);
  const evento = data?.pages.flat().find((e) => e.id === id);

  if (!evento) return <Text style={estilos.texto}>Evento no encontrado.</Text>;

  const confirmarAsistencia = async () => {
    await asistir.mutateAsync(evento.id);
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Háptica no disponible (vista previa web).
    }
    const preferencias = await cargarPreferencias();
    if (preferencias.avisoPorHora) await programarAviso(evento, 'por-hora');
    if (preferencias.avisoPorCercania) await programarAviso(evento, 'por-cercania');
    const agregado = await agregarAlCalendarioDelEquipo(evento);
    setConfirmado(true);
    Alert.alert(
      '¡Asistirás!',
      agregado ? 'Se añadió a tu calendario y programamos tus avisos.' : 'Programamos tus avisos.',
    );
  };

  const compartir = async () => {
    try {
      await Share.share({
        title: evento.titulo,
        message: `${evento.titulo} — ${evento.ubicacion.etiqueta}`,
        url: `eventgo://event/${evento.id}`,
      });
    } catch {
      // El usuario canceló la hoja de compartir.
    }
  };

  const distancia = ubicacion ? distanciaKm(ubicacion, evento.ubicacion) : undefined;

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenedor}>
      <Text style={estilos.titulo}>{evento.titulo}</Text>
      <Text style={estilos.texto}>
        {new Date(evento.inicio).toLocaleString('es-CL', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          hour: '2-digit',
          minute: '2-digit',
        })}{' '}
        · {evento.ubicacion.etiqueta}
      </Text>
      {distancia !== undefined ? (
        <Text style={estilos.texto}>A {distancia.toFixed(1)} km de ti</Text>
      ) : (
        <View style={estilos.avisoUbicacion} accessibilityLiveRegion="polite">
          <Text style={estilos.texto}>
            {estadoUbicacion === 'cargando'
              ? 'Obteniendo tu ubicación para calcular la distancia…'
              : estadoUbicacion === 'sin-permiso'
                ? 'Permite el acceso a la ubicación para ver la distancia.'
                : estadoUbicacion === 'servicios-desactivados'
                  ? 'Activa la ubicación del dispositivo para ver la distancia.'
                  : 'No pudimos obtener tu ubicación. Comprueba el GPS e inténtalo de nuevo.'}
          </Text>
          {estadoUbicacion !== 'cargando' && (
            <Pressable onPress={reintentarUbicacion} accessibilityRole="button">
              <Text style={estilos.botonReintentar}>Reintentar ubicación</Text>
            </Pressable>
          )}
        </View>
      )}
      <Text style={estilos.texto}>{evento.descripcion}</Text>
      <Text style={estilos.texto}>
        {evento.asistentes + (confirmado ? 1 : 0)}{' '}
        {evento.asistentes + (confirmado ? 1 : 0) === 1 ? 'persona asistirá' : 'personas asistirán'}
      </Text>
      {confirmado && (
        <View style={estilos.filaConfirmacion}>
          <View style={estilos.escenaCelebracion}>
            <View style={estilos.circuloCelebracion} />
            <View style={[estilos.confeti, estilos.confetiDorado]} />
            <View style={[estilos.confeti, estilos.confetiCoral]} />
            <View style={[estilos.confeti, estilos.confetiPrimario]} />
            <View style={[estilos.confeti, estilos.confetiAccion]} />
            <Mascota tamano={96} modo="celebracion" />
          </View>
          <Text style={[estilos.confirmacion, estilos.textoConfirmacion]} accessibilityLiveRegion="polite">
            ¡Asistirás! Programamos tus avisos para este evento.
          </Text>
        </View>
      )}
      <View style={estilos.acciones}>
        <BotonPrimario
          texto={confirmado ? 'Asistencia confirmada' : 'Asistiré'}
          onPress={confirmarAsistencia}
          cargando={asistir.isPending}
          deshabilitado={confirmado}
        />
        <BotonPrimario texto="Registrar asistencia con QR" onPress={() => router.push(`/qr?id=${evento.id}`)} />
        <BotonPrimario texto="Compartir" onPress={compartir} />
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { backgroundColor: tema.colores.fondo },
  contenedor: { padding: tema.espaciado.m, gap: tema.espaciado.s },
  titulo: { fontSize: tema.tipografia.titulo, fontWeight: '700', color: tema.colores.texto },
  texto: { fontSize: tema.tipografia.cuerpo, color: tema.colores.texto },
  confirmacion: { fontSize: tema.tipografia.cuerpo, color: tema.colores.accion, fontWeight: '700' },
  filaConfirmacion: { flexDirection: 'row', alignItems: 'center', gap: tema.espaciado.m },
  escenaCelebracion: { width: 118, height: 118, alignItems: 'center', justifyContent: 'center' },
  circuloCelebracion: {
    position: 'absolute',
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: tema.colores.menta,
  },
  confeti: { position: 'absolute', borderRadius: 4 },
  confetiDorado: { width: 8, height: 8, backgroundColor: tema.colores.dorado, top: 8, left: 14 },
  confetiCoral: { width: 7, height: 7, backgroundColor: tema.colores.coral, top: 16, right: 10 },
  confetiPrimario: { width: 6, height: 6, backgroundColor: tema.colores.primario, bottom: 14, left: 8 },
  confetiAccion: { width: 9, height: 9, backgroundColor: tema.colores.accion, bottom: 20, right: 16 },
  textoConfirmacion: { flex: 1 },
  acciones: { gap: tema.espaciado.s, marginTop: tema.espaciado.m },
  avisoUbicacion: { gap: tema.espaciado.xs },
  botonReintentar: { fontSize: tema.tipografia.cuerpo, color: tema.colores.primario, fontWeight: '700' },
});

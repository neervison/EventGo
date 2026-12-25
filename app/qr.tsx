import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { BotonPrimario } from '../src/components/BotonPrimario';
import { useAsistir } from '../src/hooks/useEventos';
import { tema } from '../src/theme';

/** Extrae el id del evento desde el contenido del QR (enlace profundo o id). */
export function idDesdeQr(contenido: string): string | null {
  const limpio = contenido.trim();
  const coincidencia = limpio.match(/eventgo:\/\/event\/(.+)/);
  if (coincidencia?.[1]) return coincidencia[1];
  return limpio.length > 0 ? limpio : null;
}

export default function RegistrarConQr() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [codigoManual, setCodigoManual] = useState('');
  const [mensaje, setMensaje] = useState<string | null>(null);
  const yaRegistrado = useRef(false);
  const asistir = useAsistir();

  const registrar = async (contenido: string) => {
    if (yaRegistrado.current) return;
    const eventoId = idDesdeQr(contenido) ?? id;
    if (!eventoId) {
      setMensaje('Ese código no corresponde a un evento de EventGo.');
      return;
    }
    yaRegistrado.current = true;
    await asistir.mutateAsync(eventoId);
    setMensaje('Asistencia registrada. ¡Nos vemos en el evento!');
  };

  if (Platform.OS === 'web') {
    return (
      <View style={estilos.contenedor}>
        <Text style={estilos.texto}>
          En la vista previa web no hay cámara: escribe el código del evento para registrar tu asistencia.
        </Text>
        <TextInput
          value={codigoManual}
          onChangeText={setCodigoManual}
          accessibilityLabel="Código del evento"
          style={estilos.campo}
        />
        {mensaje && <Text style={estilos.texto}>{mensaje}</Text>}
        <BotonPrimario texto="Registrar asistencia" onPress={() => void registrar(codigoManual)} />
        <BotonPrimario texto="Volver" onPress={() => router.back()} />
      </View>
    );
  }

  if (!permiso) return <Text style={estilos.texto}>Revisando el permiso de cámara…</Text>;
  if (!permiso.granted) {
    return (
      <View style={estilos.contenedor}>
        <Text style={estilos.texto}>EventGo necesita la cámara para leer el código QR del evento.</Text>
        <BotonPrimario texto="Permitir cámara" onPress={() => void pedirPermiso()} />
        <BotonPrimario texto="Volver" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={estilos.contenedor}>
      <CameraView
        style={estilos.camara}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => void registrar(data)}
      />
      <Text style={estilos.texto}>Apunta al código QR del evento para registrar tu asistencia.</Text>
      {mensaje && <Text style={estilos.texto}>{mensaje}</Text>}
      <BotonPrimario texto="Volver" onPress={() => router.back()} />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, padding: tema.espaciado.m, gap: tema.espaciado.s },
  camara: { flex: 1, borderRadius: tema.radios.m },
  texto: { fontSize: tema.tipografia.cuerpo, color: tema.colores.texto },
  campo: {
    borderColor: tema.colores.borde,
    borderWidth: 1,
    borderRadius: tema.radios.m,
    minHeight: tema.toqueMinimo,
    paddingHorizontal: tema.espaciado.m,
    fontSize: tema.tipografia.cuerpo,
  },
});

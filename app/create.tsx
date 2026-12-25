import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState, type ElementRef } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BotonPrimario } from '../src/components/BotonPrimario';
import { ChipFiltro } from '../src/components/ChipFiltro';
import { useUbicacion } from '../src/hooks/useUbicacion';
import { programarAviso } from '../src/services/notificaciones';
import { cargarPreferencias } from '../src/services/preferencias';
import { LIMITE_EVENTOS_GRATIS, puedeCrearEvento } from '../src/services/premium';
import { RepositorioEventos } from '../src/services/RepositorioEventos';
import { esquemaEvento } from '../src/services/validacion';
import { tema } from '../src/theme';
import type { Categoria, EstrategiaAviso, Evento } from '../src/types';

const CATEGORIAS: { clave: Categoria; texto: string }[] = [
  { clave: 'cultura', texto: 'Cultura' },
  { clave: 'deporte', texto: 'Deporte' },
  { clave: 'tecnologia', texto: 'Tecnología' },
  { clave: 'social', texto: 'Social' },
];

const RECORDATORIOS: { clave: EstrategiaAviso; texto: string }[] = [
  { clave: 'por-hora', texto: 'Una hora antes' },
  { clave: 'por-cercania', texto: 'Al acercarme' },
  { clave: 'silencioso', texto: 'Sin aviso' },
];

function fechaManana(): string {
  const f = new Date(Date.now() + 24 * 3600 * 1000);
  return f.toISOString().slice(0, 10);
}

export default function CrearEvento() {
  const router = useRouter();
  const clienteConsultas = useQueryClient();
  const { ubicacion } = useUbicacion();
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fecha, setFecha] = useState(fechaManana());
  const [hora, setHora] = useState('10:00');
  const [lugar, setLugar] = useState('');
  const [categoria, setCategoria] = useState<Categoria>('social');
  const [recordatorio, setRecordatorio] = useState<EstrategiaAviso>('por-hora');
  const [fotoUri, setFotoUri] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const refDescripcion = useRef<ElementRef<typeof TextInput> | null>(null);
  const refFecha = useRef<ElementRef<typeof TextInput> | null>(null);
  const refHora = useRef<ElementRef<typeof TextInput> | null>(null);
  const refLugar = useRef<ElementRef<typeof TextInput> | null>(null);

  const tomarFoto = async () => {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      setError('Sin permiso de cámara: el evento se puede guardar igual, sin foto.');
      return;
    }
    const foto = await ImagePicker.launchCameraAsync({ quality: 0.7 }); // compresión antes de subir
    if (!foto.canceled && foto.assets[0]) setFotoUri(foto.assets[0].uri);
  };

  const guardar = async () => {
    const inicio = new Date(`${fecha}T${hora}:00`);
    if (Number.isNaN(inicio.getTime())) {
      setError('Revisa la fecha (AAAA-MM-DD) y la hora (HH:MM).');
      return;
    }
    const borrador = {
      titulo,
      descripcion,
      inicio: inicio.toISOString(),
      fin: new Date(inicio.getTime() + 2 * 3600 * 1000).toISOString(),
      ubicacion: {
        lat: ubicacion?.lat ?? -33.4489,
        lng: ubicacion?.lng ?? -70.6693,
        etiqueta: lugar,
      },
      categoria,
    };
    const preferencias = await cargarPreferencias();
    const eventosPropios = RepositorioEventos.listarLocal().filter((e) => e.id.startsWith('local-')).length;
    if (!puedeCrearEvento(preferencias.plan, eventosPropios)) {
      setError(
        `Plan gratis: ya tienes ${LIMITE_EVENTOS_GRATIS} eventos propios. Activa Premium en Perfil (demo local) para crear más.`,
      );
      return;
    }
    const resultado = esquemaEvento.safeParse(borrador);
    if (!resultado.success) {
      setError(resultado.error.issues[0]?.message ?? 'Revisa los datos');
      return;
    }
    setGuardando(true);
    const evento: Evento = {
      ...resultado.data,
      id: `local-${Date.now()}`,
      imagenUrl: fotoUri,
      organizadorId: 'yo',
      asistentes: 0,
      actualizadoEn: new Date().toISOString(),
      pendienteSync: true,
    };
    const guardado = await RepositorioEventos.crear(evento);
    await programarAviso(guardado, recordatorio);
    await clienteConsultas.invalidateQueries({ queryKey: ['eventos'] });
    setGuardando(false);
    router.back();
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenedor}>
      <Text style={estilos.etiqueta}>Título</Text>
      <TextInput
        value={titulo}
        onChangeText={setTitulo}
        accessibilityLabel="Título del evento"
        returnKeyType="next"
        onSubmitEditing={() => refDescripcion.current?.focus()}
        style={estilos.campo}
      />
      <Text style={estilos.etiqueta}>Descripción</Text>
      <TextInput
        ref={refDescripcion}
        value={descripcion}
        onChangeText={setDescripcion}
        accessibilityLabel="Descripción del evento"
        returnKeyType="next"
        onSubmitEditing={() => refFecha.current?.focus()}
        style={estilos.campo}
        multiline
      />
      <Text style={estilos.etiqueta}>Fecha (AAAA-MM-DD)</Text>
      <TextInput
        ref={refFecha}
        value={fecha}
        onChangeText={setFecha}
        accessibilityLabel="Fecha del evento"
        returnKeyType="next"
        onSubmitEditing={() => refHora.current?.focus()}
        style={estilos.campo}
      />
      <Text style={estilos.etiqueta}>Hora (HH:MM)</Text>
      <TextInput
        ref={refHora}
        value={hora}
        onChangeText={setHora}
        accessibilityLabel="Hora del evento"
        returnKeyType="next"
        onSubmitEditing={() => refLugar.current?.focus()}
        style={estilos.campo}
      />
      <Text style={estilos.etiqueta}>Lugar</Text>
      <TextInput
        ref={refLugar}
        value={lugar}
        onChangeText={setLugar}
        accessibilityLabel="Lugar del evento"
        returnKeyType="done"
        onSubmitEditing={() => void guardar()}
        style={estilos.campo}
      />
      <Text style={estilos.etiqueta}>Categoría</Text>
      <View style={estilos.fila}>
        {CATEGORIAS.map((c) => (
          <ChipFiltro key={c.clave} texto={c.texto} activo={categoria === c.clave} onPress={() => setCategoria(c.clave)} />
        ))}
      </View>
      <Text style={estilos.etiqueta}>Recordatorio</Text>
      <View style={estilos.fila}>
        {RECORDATORIOS.map((r) => (
          <ChipFiltro
            key={r.clave}
            texto={r.texto}
            activo={recordatorio === r.clave}
            onPress={() => setRecordatorio(r.clave)}
          />
        ))}
      </View>
      {fotoUri && <Text style={estilos.texto}>Foto adjunta lista para subir.</Text>}
      {error && (
        <Text style={estilos.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <BotonPrimario texto="Tomar foto del evento" onPress={tomarFoto} />
      <BotonPrimario texto="Guardar evento" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { backgroundColor: tema.colores.fondo },
  contenedor: { padding: tema.espaciado.m, gap: tema.espaciado.s },
  etiqueta: { fontSize: tema.tipografia.secundario, fontWeight: '700', color: tema.colores.texto },
  campo: {
    borderColor: tema.colores.borde,
    borderWidth: 1,
    borderRadius: tema.radios.m,
    minHeight: tema.toqueMinimo,
    paddingHorizontal: tema.espaciado.m,
    fontSize: tema.tipografia.cuerpo,
  },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: tema.espaciado.s },
  texto: { fontSize: tema.tipografia.secundario, color: tema.colores.textoSecundario },
  error: { color: tema.colores.error, fontSize: tema.tipografia.secundario },
});

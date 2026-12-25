import { useFocusEffect, useRouter } from 'expo-router';
import { Accelerometer } from 'expo-sensors';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChipFiltro } from '../../src/components/ChipFiltro';
import { ListaEventos } from '../../src/components/ListaEventos';
import { Mascota } from '../../src/components/Mascota';
import { useEventos } from '../../src/hooks/useEventos';
import { distanciaKm, useUbicacion } from '../../src/hooks/useUbicacion';
import { cargarPreferencias } from '../../src/services/preferencias';
import { esPremium, ordenarDestacados, radioCercaKm } from '../../src/services/premium';
import { tema } from '../../src/theme';
import type { Categoria } from '../../src/types';

const CATEGORIAS: { clave: Categoria | 'todas'; texto: string }[] = [
  { clave: 'todas', texto: 'Todas' },
  { clave: 'cultura', texto: 'Cultura' },
  { clave: 'deporte', texto: 'Deporte' },
  { clave: 'tecnologia', texto: 'Tecnología' },
  { clave: 'social', texto: 'Social' },
];


/** Pantalla contenedora: obtiene datos con hooks y delega el dibujo. */
export default function PantallaInicio() {
  const router = useRouter();
  const { data, isLoading, refetch, isRefetching, fetchNextPage, hasNextPage } = useEventos();
  const { ubicacion, estado: estadoUbicacion, reintentar: reintentarUbicacion } = useUbicacion();
  const [categoria, setCategoria] = useState<Categoria | 'todas'>('todas');
  const [cercaDeMi, setCercaDeMi] = useState(false);
  const [destacados, setDestacados] = useState(false);
  const [planPremium, setPlanPremium] = useState(false);
  const [avisoPremium, setAvisoPremium] = useState<string | null>(null);
  const [fabEnfocado, setFabEnfocado] = useState(false);
  const ultimoAgite = useRef(0);

  useFocusEffect(
    useCallback(() => {
      void cargarPreferencias().then((p) => setPlanPremium(esPremium(p.plan)));
    }, []),
  );

  // Sensor: agitar el teléfono actualiza la lista (con pausa para no repetir).
  useEffect(() => {
    let suscripcion: { remove: () => void } | undefined;
    try {
      Accelerometer.setUpdateInterval(300);
      suscripcion = Accelerometer.addListener(({ x, y, z }) => {
        const fuerza = Math.sqrt(x * x + y * y + z * z);
        const ahora = Date.now();
        if (fuerza > 1.8 && ahora - ultimoAgite.current > 2000) {
          ultimoAgite.current = ahora;
          void refetch();
        }
      });
    } catch {
      // Sin acelerómetro disponible (vista previa web): se ignora.
    }
    return () => suscripcion?.remove();
  }, [refetch]);

  const eventos = useMemo(() => {
    const todos = data?.pages.flat() ?? [];
    const filtrados = todos.filter((e) => categoria === 'todas' || e.categoria === categoria);
    const cercanos =
      !cercaDeMi
        ? filtrados
        : !ubicacion
          ? []
          : filtrados
            .filter((e) => distanciaKm(ubicacion, e.ubicacion) <= radioCercaKm(planPremium ? 'premium' : 'gratis'))
            .sort((a, b) => distanciaKm(ubicacion, a.ubicacion) - distanciaKm(ubicacion, b.ubicacion));
    return destacados && planPremium ? ordenarDestacados(cercanos) : cercanos;
  }, [data, categoria, cercaDeMi, ubicacion, destacados, planPremium]);

  if (isLoading) {
    return <ActivityIndicator style={estilos.centrado} accessibilityLabel="Cargando eventos" />;
  }

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.tarjetaSaludo}>
        <View style={estilos.circulosSaludo} pointerEvents="none">
          <View style={estilos.circuloGrande} />
          <View style={estilos.circuloChico} />
          <View style={estilos.circuloPunto} />
        </View>
        <View style={estilos.textosSaludo}>
          <Text style={estilos.saludoGoyo}>¡Hola! ¿Qué panorama buscamos hoy?</Text>
          <Text style={estilos.subSaludo}>Soy Goyo, te acompaño a encontrar tu próximo evento.</Text>
        </View>
        <View style={estilos.goyoSaludo}>
          <Mascota tamano={110} modo="saludo" />
        </View>
      </View>
      <Text style={estilos.saludo}>Próximos eventos</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={estilos.filtros}>
        <View style={estilos.filaFiltros}>
          {CATEGORIAS.map((c) => (
            <Fragment key={c.clave}>
              <ChipFiltro
                texto={c.texto}
                activo={categoria === c.clave}
                onPress={() => setCategoria(c.clave)}
              />
              {c.clave === 'todas' && (
                <ChipFiltro texto="Cerca de mí" activo={cercaDeMi} onPress={() => setCercaDeMi((v) => !v)} />
              )}
            </Fragment>
          ))}
          <ChipFiltro
            texto="Destacados"
            activo={destacados && planPremium}
            onPress={() => {
              if (!planPremium) {
                setAvisoPremium('Destacados es Premium: actívalo en Perfil (demo local, sin cobro).');
                return;
              }
              setAvisoPremium(null);
              setDestacados((v) => !v);
            }}
          />
        </View>
      </ScrollView>
      {avisoPremium && (
        <Text style={estilos.avisoPremium} accessibilityLiveRegion="polite">
          {avisoPremium}
        </Text>
      )}
      {cercaDeMi && !ubicacion && (
        <View style={estilos.avisoUbicacion} accessibilityLiveRegion="polite">
          <Text style={estilos.textoAvisoUbicacion}>
            {estadoUbicacion === 'cargando'
              ? 'Obteniendo tu ubicación para buscar eventos cercanos…'
              : estadoUbicacion === 'sin-permiso'
                ? 'Permite el acceso a la ubicación para filtrar eventos y ver distancias.'
                : estadoUbicacion === 'servicios-desactivados'
                  ? 'Activa la ubicación del dispositivo para buscar eventos cercanos.'
                  : 'No pudimos obtener tu ubicación. Comprueba el GPS e inténtalo de nuevo.'}
          </Text>
          {estadoUbicacion !== 'cargando' && (
            <Pressable onPress={reintentarUbicacion} accessibilityRole="button">
              <Text style={estilos.botonReintentar}>Reintentar ubicación</Text>
            </Pressable>
          )}
        </View>
      )}
      <ListaEventos
        eventos={eventos}
        ubicacion={ubicacion}
        refrescando={isRefetching}
        onRefrescar={() => void refetch()}
        onCargarMas={() => hasNextPage && void fetchNextPage()}
        onAbrir={(id) => router.push(`/event/${id}`)}
        mensajeVacio="No hay eventos con este filtro. Crea el primero con el botón +."
      />
      <Pressable
        onPress={() => router.push('/create')}
        onFocus={() => setFabEnfocado(true)}
        onBlur={() => setFabEnfocado(false)}
        accessibilityRole="button"
        accessibilityLabel="Crear evento"
        accessibilityHint="Abre el formulario con Enter o Espacio cuando navegas con teclado"
        style={({ pressed }) => [
          estilos.fab,
          pressed && estilos.fabPresionado,
          fabEnfocado && estilos.fabEnfocado,
        ]}
      >
        <Text style={estilos.fabTexto}>+</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, padding: tema.espaciado.m, backgroundColor: tema.colores.fondo },
  centrado: { flex: 1 },
  tarjetaSaludo: {
    position: 'relative',
    backgroundColor: tema.colores.accion,
    borderRadius: 20,
    padding: tema.espaciado.m,
    paddingRight: tema.espaciado.s,
    marginTop: 26,
    marginBottom: tema.espaciado.m,
    minHeight: 116,
    justifyContent: 'center',
  },
  circulosSaludo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    overflow: 'hidden',
  },
  circuloGrande: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    right: -34,
    top: -46,
  },
  circuloChico: {
    position: 'absolute',
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    left: -22,
    bottom: -30,
  },
  circuloPunto: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: tema.colores.dorado,
    right: 136,
    bottom: 12,
  },
  textosSaludo: { gap: tema.espaciado.xs, marginRight: 106 },
  saludoGoyo: { fontSize: tema.tipografia.encabezado, fontWeight: '700', color: '#FFFFFF' },
  subSaludo: { fontSize: tema.tipografia.secundario, color: 'rgba(255, 255, 255, 0.92)' },
  goyoSaludo: { position: 'absolute', right: 4, top: -30 },
  saludo: {
    fontSize: tema.tipografia.encabezado,
    fontWeight: '700',
    color: tema.colores.texto,
    marginBottom: tema.espaciado.s,
  },
  filtros: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: tema.toqueMinimo,
    marginBottom: tema.espaciado.m,
  },
  filaFiltros: {
    flexDirection: 'row',
    gap: tema.espaciado.s,
    minHeight: tema.toqueMinimo,
    alignItems: 'center',
  },
  fab: {
    position: 'absolute',
    right: tema.espaciado.m,
    bottom: tema.espaciado.m,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: tema.colores.accion,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabTexto: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  fabPresionado: { opacity: 0.85 },
  fabEnfocado: { borderWidth: 3, borderColor: tema.colores.dorado },
  avisoPremium: {
    fontSize: tema.tipografia.secundario,
    color: tema.colores.primario,
    marginBottom: tema.espaciado.s,
  },
  avisoUbicacion: { gap: tema.espaciado.xs, marginBottom: tema.espaciado.s },
  textoAvisoUbicacion: { fontSize: tema.tipografia.secundario, color: tema.colores.textoSecundario },
  botonReintentar: { fontSize: tema.tipografia.secundario, color: tema.colores.primario, fontWeight: '700' },
});

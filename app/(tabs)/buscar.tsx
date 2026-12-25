import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ListaEventos } from '../../src/components/ListaEventos';
import { Mascota } from '../../src/components/Mascota';
import { useDebounce } from '../../src/hooks/useDebounce';
import { useEventos } from '../../src/hooks/useEventos';
import { useUbicacion } from '../../src/hooks/useUbicacion';
import { tema } from '../../src/theme';

export default function Buscar() {
  const router = useRouter();
  const { data, refetch, isRefetching, fetchNextPage, hasNextPage } = useEventos();
  const { ubicacion } = useUbicacion();
  const [busqueda, setBusqueda] = useState('');
  const busquedaEstable = useDebounce(busqueda, 300);

  const eventos = useMemo(() => {
    const todos = data?.pages.flat() ?? [];
    const q = busquedaEstable.trim().toLowerCase();
    if (!q) return todos;
    return todos.filter(
      (e) =>
        e.titulo.toLowerCase().includes(q) ||
        e.ubicacion.etiqueta.toLowerCase().includes(q) ||
        e.categoria.toLowerCase().includes(q),
    );
  }, [data, busquedaEstable]);

  return (
    <View style={estilos.contenedor}>
      <TextInput
        value={busqueda}
        onChangeText={setBusqueda}
        placeholder="Buscar por nombre, lugar o categoría"
        returnKeyType="search"
        accessibilityLabel="Buscar eventos"
        accessibilityHint="Escribe y recorre los resultados con Tab; abre un evento con Enter o Espacio"
        style={estilos.buscador}
      />
      <ListaEventos
        eventos={eventos}
        ubicacion={ubicacion}
        refrescando={isRefetching}
        onRefrescar={() => void refetch()}
        onCargarMas={() => hasNextPage && void fetchNextPage()}
        onAbrir={(id) => router.push(`/event/${id}`)}
        mensajeVacio="Sin resultados para esa búsqueda."
        vacioPersonalizado={
          <View style={estilos.vacio}>
            <View style={estilos.escenaVacio}>
              <View style={estilos.circuloVacio} />
              <Mascota tamano={150} modo="espera" />
            </View>
            <Text style={estilos.textoVacio}>
              No encontramos eventos con eso. Prueba con otra palabra o revisa las categorías de Inicio.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { flex: 1, padding: tema.espaciado.m, backgroundColor: tema.colores.fondo },
  buscador: {
    borderColor: tema.colores.borde,
    borderWidth: 1,
    borderRadius: tema.radios.m,
    minHeight: tema.toqueMinimo,
    paddingHorizontal: tema.espaciado.m,
    marginBottom: tema.espaciado.m,
    fontSize: tema.tipografia.cuerpo,
  },
  vacio: { alignItems: 'center', gap: tema.espaciado.m, marginTop: tema.espaciado.xl, paddingHorizontal: tema.espaciado.l },
  escenaVacio: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  circuloVacio: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: tema.colores.menta,
  },
  textoVacio: {
    fontSize: tema.tipografia.cuerpo,
    color: tema.colores.textoSecundario,
    textAlign: 'center',
  },
});

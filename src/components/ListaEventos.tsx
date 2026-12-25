import type { ReactElement } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { distanciaKm } from '../hooks/useUbicacion';
import { tema } from '../theme';
import type { Evento, Ubicacion } from '../types';
import { TarjetaEvento } from './TarjetaEvento';

interface Props {
  eventos: Evento[];
  ubicacion: Ubicacion | null;
  refrescando: boolean;
  onRefrescar: () => void;
  onCargarMas: () => void;
  onAbrir: (id: string) => void;
  mensajeVacio: string;
  /** Estado vacío alternativo (por ejemplo, con la mascota guiando). */
  vacioPersonalizado?: ReactElement;
}

/** Componente presentacional: solo dibuja la lista; los datos llegan por props. */
export function ListaEventos({
  eventos,
  ubicacion,
  refrescando,
  onRefrescar,
  onCargarMas,
  onAbrir,
  mensajeVacio,
  vacioPersonalizado,
}: Props) {
  return (
    <FlatList
      style={estilos.lista}
      contentContainerStyle={estilos.contenido}
      data={eventos}
      keyExtractor={(e) => e.id}
      renderItem={({ item, index }) => (
        <TarjetaEvento
          evento={item}
          distanciaKm={ubicacion ? distanciaKm(ubicacion, item.ubicacion) : undefined}
          indice={index}
          onPress={() => onAbrir(item.id)}
        />
      )}
      onRefresh={onRefrescar}
      refreshing={refrescando}
      onEndReached={onCargarMas}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={vacioPersonalizado ?? <Text style={estilos.vacio}>{mensajeVacio}</Text>}
    />
  );
}

const estilos = StyleSheet.create({
  lista: { flex: 1, minHeight: 0 },
  contenido: { paddingBottom: tema.toqueMinimo + tema.espaciado.m * 2 },
  vacio: {
    fontSize: tema.tipografia.cuerpo,
    color: tema.colores.textoSecundario,
    textAlign: 'center',
    marginTop: tema.espaciado.xl,
  },
});

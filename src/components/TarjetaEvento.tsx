import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { memo, useEffect, useRef, useState } from 'react';
import { tema } from '../theme';
import type { Evento } from '../types';

interface Props {
  evento: Evento;
  distanciaKm?: number;
  /** Posición en la lista: ordena la animación de entrada. */
  indice?: number;
  onPress: () => void;
}

const ETIQUETAS_CATEGORIA: Record<Evento['categoria'], string> = {
  cultura: 'Cultura',
  deporte: 'Deporte',
  tecnologia: 'Tecnología',
  social: 'Social',
};

/** Componente presentacional: solo dibuja; la lógica vive en los hooks. */
export const TarjetaEvento = memo(function TarjetaEvento({ evento, distanciaKm, indice = 0, onPress }: Props) {
  const fecha = new Date(evento.inicio).toLocaleString('es-CL', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });

  // Entrada suave: aparece con un fade y una subida corta, en cascada por posición.
  const [enfocada, setEnfocada] = useState(false);
  const opacidad = useRef(new Animated.Value(0)).current;
  const subida = useRef(new Animated.Value(14)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacidad, {
        toValue: 1,
        duration: 320,
        delay: Math.min(indice, 8) * 60,
        useNativeDriver: true,
      }),
      Animated.timing(subida, {
        toValue: 0,
        duration: 320,
        delay: Math.min(indice, 8) * 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, [indice, opacidad, subida]);

  return (
    <Animated.View style={{ opacity: opacidad, transform: [{ translateY: subida }] }}>
    <Pressable
      onPress={onPress}
      onFocus={() => setEnfocada(true)}
      onBlur={() => setEnfocada(false)}
      accessibilityRole="button"
      accessibilityLabel={`${evento.titulo}, ${fecha}, en ${evento.ubicacion.etiqueta}`}
      accessibilityHint="Abre el detalle con Enter o Espacio cuando navegas con teclado"
      style={({ pressed }) => [
        estilos.tarjeta,
        pressed && estilos.presionada,
        enfocada && estilos.enfocada,
      ]}
    >
      <Text style={estilos.titulo}>{evento.titulo}</Text>
      <Text style={estilos.detalle}>{fecha} · {evento.ubicacion.etiqueta}</Text>
      <View style={estilos.fila}>
        <Text style={estilos.chip}>{ETIQUETAS_CATEGORIA[evento.categoria]}</Text>
        {distanciaKm !== undefined && (
          <Text style={estilos.detalle}>a {distanciaKm.toFixed(1)} km</Text>
        )}
        <Text style={estilos.detalle}>
          {evento.asistentes} {evento.asistentes === 1 ? 'asistirá' : 'asistirán'}
        </Text>
      </View>
    </Pressable>
    </Animated.View>
  );
});

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: tema.colores.fondo, borderColor: tema.colores.borde, borderWidth: 1,
    borderRadius: tema.radios.m, padding: tema.espaciado.m, marginBottom: tema.espaciado.s,
    minHeight: tema.toqueMinimo,
  },
  presionada: { backgroundColor: tema.colores.superficie },
  enfocada: { borderWidth: 3, borderColor: tema.colores.dorado },
  titulo: { fontSize: tema.tipografia.encabezado, fontWeight: '700', color: tema.colores.texto },
  detalle: { fontSize: tema.tipografia.secundario, color: tema.colores.textoSecundario },
  fila: { flexDirection: 'row', gap: tema.espaciado.s, alignItems: 'center', marginTop: tema.espaciado.xs },
  chip: {
    fontSize: tema.tipografia.minimo, color: tema.colores.primario, backgroundColor: tema.colores.superficie,
    paddingHorizontal: tema.espaciado.s, paddingVertical: 2, borderRadius: tema.radios.s, overflow: 'hidden',
  },
});

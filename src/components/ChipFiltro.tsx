import { useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { tema } from '../theme';

interface Props {
  texto: string;
  activo: boolean;
  onPress: () => void;
}

export function ChipFiltro({ texto, activo, onPress }: Props) {
  const escala = useRef(new Animated.Value(1)).current;
  const [enfocado, setEnfocado] = useState(false);
  const animar = (destino: number) =>
    Animated.spring(escala, { toValue: destino, friction: 6, tension: 140, useNativeDriver: true }).start();

  return (
    <Animated.View style={{ transform: [{ scale: escala }] }}>
      <Pressable
        onPress={onPress}
        onFocus={() => setEnfocado(true)}
        onBlur={() => setEnfocado(false)}
        onPressIn={() => animar(0.92)}
        onPressOut={() => animar(1)}
        accessibilityRole="button"
        accessibilityLabel={`Filtro ${texto}`}
        accessibilityHint="Activa con Enter o Espacio cuando navegas con teclado"
        accessibilityState={{ selected: activo }}
        style={({ pressed }) => [
          estilos.chip,
          activo && estilos.activo,
          pressed && estilos.presionado,
          enfocado && estilos.enfocado,
        ]}
      >
        <Text style={[estilos.texto, activo && estilos.textoActivo]}>{texto}</Text>
      </Pressable>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  chip: {
    borderColor: tema.colores.borde,
    borderWidth: 1,
    borderRadius: tema.radios.l,
    minHeight: tema.toqueMinimo,
    paddingHorizontal: tema.espaciado.m,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tema.colores.fondo,
  },
  activo: { backgroundColor: tema.colores.primario, borderColor: tema.colores.primario },
  presionado: { opacity: 0.85 },
  enfocado: { borderWidth: 3, borderColor: tema.colores.dorado },
  texto: { fontSize: tema.tipografia.secundario, color: tema.colores.texto, fontWeight: '600' },
  textoActivo: { color: '#FFFFFF' },
});

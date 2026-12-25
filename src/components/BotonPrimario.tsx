import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { tema } from '../theme';

interface Props {
  texto: string;
  onPress: () => void;
  cargando?: boolean;
  deshabilitado?: boolean;
}

export function BotonPrimario({ texto, onPress, cargando, deshabilitado }: Props) {
  const inactivo = cargando || deshabilitado;
  const [enfocado, setEnfocado] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setEnfocado(true)}
      onBlur={() => setEnfocado(false)}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityLabel={texto}
      accessibilityHint="Activa con Enter o Espacio cuando navegas con teclado"
      accessibilityState={{ disabled: !!inactivo, busy: !!cargando }}
      style={({ pressed }) => [
        estilos.boton,
        pressed && estilos.presionado,
        enfocado && estilos.enfocado,
        inactivo && estilos.inactivo,
      ]}
    >
      {cargando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={estilos.texto}>{texto}</Text>}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    backgroundColor: tema.colores.accion, borderRadius: tema.radios.m,
    minHeight: tema.toqueMinimo, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: tema.espaciado.m,
  },
  presionado: { opacity: 0.85 },
  enfocado: { borderWidth: 3, borderColor: tema.colores.dorado },
  inactivo: { opacity: 0.5 },
  texto: { color: '#FFFFFF', fontSize: tema.tipografia.cuerpo, fontWeight: '700' },
});

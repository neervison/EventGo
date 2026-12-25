import { useRouter } from 'expo-router';
import { useRef, useState, type ElementRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { BotonPrimario } from '../src/components/BotonPrimario';
import { useSesion } from '../src/hooks/useSesion';
import { tema } from '../src/theme';

export default function IniciarSesion() {
  const router = useRouter();
  const { entrar, registrar } = useSesion();
  const [modoRegistro, setModoRegistro] = useState(false);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);
  const refClave = useRef<ElementRef<typeof TextInput> | null>(null);

  const alEntrar = async () => {
    setEntrando(true);
    const problema = modoRegistro ? await registrar(nombre, correo, clave) : await entrar(correo, clave);
    setEntrando(false);
    if (problema) {
      setError(problema);
      return;
    }
    router.replace('/');
  };

  return (
    <View style={estilos.contenedor}>
      {modoRegistro && (
        <>
          <Text style={estilos.etiqueta}>Nombre</Text>
          <TextInput
            value={nombre}
            onChangeText={setNombre}
            autoCapitalize="words"
            returnKeyType="next"
            accessibilityLabel="Nombre"
            style={estilos.campo}
          />
        </>
      )}
      <Text style={estilos.etiqueta}>Correo</Text>
      <TextInput
        value={correo}
        onChangeText={setCorreo}
        autoCapitalize="none"
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => refClave.current?.focus()}
        accessibilityLabel="Correo"
        style={estilos.campo}
      />
      <Text style={estilos.etiqueta}>Clave</Text>
      <TextInput
        ref={refClave}
        value={clave}
        onChangeText={setClave}
        secureTextEntry
        returnKeyType="done"
        onSubmitEditing={() => void alEntrar()}
        accessibilityLabel="Clave"
        style={estilos.campo}
      />
      {error && (
        <Text style={estilos.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <BotonPrimario texto={modoRegistro ? 'Crear cuenta' : 'Iniciar sesión'} onPress={alEntrar} cargando={entrando} />
      <BotonPrimario
        texto={modoRegistro ? 'Ya tengo cuenta' : 'Crear cuenta nueva'}
        onPress={() => { setModoRegistro(!modoRegistro); setError(null); }}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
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
  error: { color: tema.colores.error, fontSize: tema.tipografia.secundario },
});

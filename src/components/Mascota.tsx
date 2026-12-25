import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, Pressable, View } from 'react-native';

type Modo = 'saludo' | 'celebracion' | 'espera';

interface Props {
  tamano?: number;
  modo?: Modo;
}

const FUENTE = require('../../assets/mascota.png');

/**
 * Goyo, la mascota de EventGo. Es decorativa: el lector de pantalla la
 * ignora y el texto que la acompaña en cada pantalla lleva el mensaje.
 * Las animaciones usan Animated con el driver nativo para no cargar el hilo JS.
 */
export function Mascota({ tamano = 96, modo = 'saludo' }: Props) {
  const desplazamiento = useRef(new Animated.Value(0)).current;
  const escala = useRef(new Animated.Value(1)).current;
  const giro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let bucle: Animated.CompositeAnimation | undefined;

    if (modo === 'celebracion') {
      // Entrada con rebote elástico y giro breve; después queda flotando suave.
      escala.setValue(0.6);
      Animated.parallel([
        Animated.spring(escala, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }),
        Animated.sequence([
          Animated.timing(giro, { toValue: -1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(giro, { toValue: 1, duration: 180, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(giro, { toValue: 0, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
      ]).start();
      bucle = Animated.loop(
        Animated.sequence([
          Animated.timing(desplazamiento, { toValue: -5, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(desplazamiento, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
      );
      bucle.start();
    } else if (modo === 'espera') {
      // Flotación lenta: acompaña sin apurar.
      bucle = Animated.loop(
        Animated.sequence([
          Animated.timing(desplazamiento, { toValue: -4, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(desplazamiento, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
      );
      bucle.start();
    } else {
      // Saludo: rebote suave continuo con balanceo leve.
      bucle = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(desplazamiento, { toValue: -7, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(desplazamiento, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(giro, { toValue: -0.6, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(giro, { toValue: 0.6, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.timing(giro, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          ]),
        ]),
      );
      bucle.start();
    }

    return () => bucle?.stop();
  }, [modo, desplazamiento, escala, giro]);

  const tocar = () => {
    try {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // Háptica no disponible (vista previa web).
    }
    Animated.sequence([
      Animated.timing(escala, { toValue: 1.12, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(escala, { toValue: 0.96, duration: 110, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.spring(escala, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  const rotacion = giro.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] });
  // La sombra del suelo se achica y se aclara cuando Goyo sube: se siente apoyado.
  const sombraEscala = desplazamiento.interpolate({ inputRange: [-7, 0], outputRange: [0.82, 1] });
  const sombraOpacidad = desplazamiento.interpolate({ inputRange: [-7, 0], outputRange: [0.5, 0.9] });

  return (
    <Pressable
      onPress={tocar}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: tamano, height: tamano }}
    >
      <View style={{ width: tamano, height: tamano }}>
        <Animated.View
          style={{
            position: 'absolute',
            bottom: tamano * 0.015,
            left: tamano * 0.19,
            width: tamano * 0.62,
            height: tamano * 0.1,
            borderRadius: tamano * 0.05,
            backgroundColor: 'rgba(18, 54, 94, 0.22)',
            opacity: sombraOpacidad,
            transform: [{ scaleX: sombraEscala }],
          }}
        />
        <Animated.View
          style={{
            transform: [{ translateY: desplazamiento }, { scale: escala }, { rotate: rotacion }],
            ...Platform.select({
              ios: {
                shadowColor: '#12365E',
                shadowOpacity: 0.18,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 3 },
              },
              android: { elevation: 3 },
              default: {},
            }),
          }}
        >
          <Image
            source={FUENTE}
            style={{ width: tamano, height: tamano }}
            resizeMode="contain"
            accessible={false}
          />
        </Animated.View>
      </View>
    </Pressable>
  );
}

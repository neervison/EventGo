import { Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { tema } from '../../src/theme';

function icono(simbolo: string) {
  return function IconoPestana({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 20 }}>{simbolo}</Text>;
  };
}

export default function Pestanas() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: tema.colores.primario,
        tabBarInactiveTintColor: tema.colores.textoSecundario,
        tabBarLabelStyle: { fontSize: tema.tipografia.minimo, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'EventGo', tabBarLabel: 'Inicio', tabBarIcon: icono('⌂') }}
      />
      <Tabs.Screen
        name="buscar"
        options={{ title: 'Buscar', tabBarLabel: 'Buscar', tabBarIcon: icono('⌕') }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: 'Perfil', tabBarLabel: 'Perfil', tabBarIcon: icono('◉') }}
      />
    </Tabs>
  );
}

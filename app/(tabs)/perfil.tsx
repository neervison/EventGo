import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { BotonPrimario } from '../../src/components/BotonPrimario';
import { Mascota } from '../../src/components/Mascota';
import { useSesion } from '../../src/hooks/useSesion';
import {
  adaptarGoogle,
  adaptarOutlook,
  importarDesdeCalendariosDelEquipo,
  importarExternos,
} from '../../src/services/calendarios';
import { BENEFICIOS_PREMIUM, esPremium } from '../../src/services/premium';
import {
  cargarPreferencias,
  guardarPreferencias,
  PREFERENCIAS_DEFECTO,
  type PreferenciasAviso,
} from '../../src/services/preferencias';
import { RepositorioEventos } from '../../src/services/RepositorioEventos';
import { tema } from '../../src/theme';

export default function Perfil() {
  const router = useRouter();
  const clienteConsultas = useQueryClient();
  const { autenticado, salir } = useSesion();
  const [preferencias, setPreferencias] = useState<PreferenciasAviso>(PREFERENCIAS_DEFECTO);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    void cargarPreferencias().then(setPreferencias);
  }, []);

  const cambiar = (cambio: Partial<PreferenciasAviso>) => {
    const nuevas = { ...preferencias, ...cambio };
    setPreferencias(nuevas);
    void guardarPreferencias(nuevas);
  };

  const guardarImportados = (resultado: ReturnType<typeof importarExternos>, locales: number, origen: string) => {
    for (const e of resultado) RepositorioEventos.guardarLocal(e);
    void clienteConsultas.invalidateQueries({ queryKey: ['eventos'] });
    const nuevos = resultado.length - locales;
    setMensaje(
      nuevos > 0
        ? `${origen}: se importaron ${nuevos} eventos sin duplicados.`
        : `${origen}: sin eventos nuevos; ya estaban importados.`,
    );
  };

  const importarEquipo = async () => {
    const locales = RepositorioEventos.listarLocal();
    const resultado = await importarDesdeCalendariosDelEquipo(locales);
    if (!resultado) {
      setMensaje('No pude leer los calendarios del equipo: revisa el permiso de calendario o pruébalo en el teléfono.');
      return;
    }
    guardarImportados(resultado.eventos, locales.length, 'Calendarios del equipo');
  };

  const probarAdaptadores = () => {
    // Prueba de adaptadores con respuestas de ejemplo en el formato de
    // Google Calendar y Outlook. El OAuth directo con client IDs de cada
    // proveedor queda como trabajo futuro; la sincronización del equipo
    // lee los calendarios que el teléfono ya expone.
    const manana = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const externos = [
      adaptarGoogle({
        id: 'demo-google-1',
        summary: 'Reunión de grupo (Google)',
        start: { dateTime: manana },
        end: { dateTime: new Date(Date.now() + 25 * 3600 * 1000).toISOString() },
        updated: new Date().toISOString(),
      }),
      adaptarOutlook({
        id: 'demo-outlook-1',
        subject: 'Clase de repaso (Outlook)',
        start: { dateTime: manana },
        end: { dateTime: new Date(Date.now() + 26 * 3600 * 1000).toISOString() },
        lastModifiedDateTime: new Date().toISOString(),
      }),
    ];
    const locales = RepositorioEventos.listarLocal();
    const resultado = importarExternos(locales, externos);
    guardarImportados(resultado, locales.length, 'Adaptadores Google/Outlook');
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenedor}>
      <View style={estilos.encabezadoCuenta}>
        <View style={estilos.avatarGoyo}>
          <Mascota tamano={60} modo="saludo" />
        </View>
        <Text style={[estilos.titulo, estilos.tituloCuenta]}>Mi cuenta</Text>
      </View>
      <Text style={estilos.texto}>
        {autenticado ? 'Sesión iniciada. Tu token vive en el almacén seguro del sistema.' : 'Sin sesión iniciada.'}
      </Text>
      {autenticado ? (
        <BotonPrimario
          texto="Cerrar sesión"
          onPress={() =>
            Alert.alert('Cerrar sesión', '¿Seguro que quieres salir?', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Salir', onPress: () => void salir() },
            ])
          }
        />
      ) : (
        <BotonPrimario texto="Iniciar sesión" onPress={() => router.push('/login')} />
      )}

      <Text style={estilos.titulo}>Avisos</Text>
      <View style={estilos.fila}>
        <Text style={estilos.texto}>Aviso una hora antes</Text>
        <Switch
          value={preferencias.avisoPorHora}
          onValueChange={(v) => cambiar({ avisoPorHora: v })}
          accessibilityLabel="Aviso una hora antes"
        />
      </View>
      <View style={estilos.fila}>
        <Text style={estilos.texto}>Aviso al acercarme (500 m)</Text>
        <Switch
          value={preferencias.avisoPorCercania}
          onValueChange={(v) => cambiar({ avisoPorCercania: v })}
          accessibilityLabel="Aviso al acercarme"
        />
      </View>

      <Text style={estilos.titulo}>Plan</Text>
      <Text style={estilos.texto}>
        Plan actual: {esPremium(preferencias.plan) ? 'Premium' : 'Gratis'}. Premium incluye: {BENEFICIOS_PREMIUM.join(' ')}
      </Text>
      <Text style={estilos.texto}>Demo local sin cobro: el pago real queda para la tienda de aplicaciones.</Text>
      <BotonPrimario
        texto={esPremium(preferencias.plan) ? 'Volver a Gratis' : 'Activar Premium (demo local)'}
        onPress={() => cambiar({ plan: esPremium(preferencias.plan) ? 'gratis' : 'premium' })}
      />

      <Text style={estilos.titulo}>Calendarios externos</Text>
      <Text style={estilos.texto}>
        Importa desde los calendarios del equipo —donde el teléfono ya expone cuentas Google u Outlook configuradas— y fusiona sin duplicar: cada evento conserva su clave externa única.
      </Text>
      <BotonPrimario texto="Importar desde calendarios del equipo" onPress={() => void importarEquipo()} />
      <BotonPrimario texto="Probar adaptadores Google/Outlook" onPress={probarAdaptadores} />
      {mensaje && (
        <Text style={estilos.texto} accessibilityLiveRegion="polite">
          {mensaje}
        </Text>
      )}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  pantalla: { backgroundColor: tema.colores.fondo },
  contenedor: { padding: tema.espaciado.m, gap: tema.espaciado.s, backgroundColor: tema.colores.fondo },
  titulo: { fontSize: tema.tipografia.encabezado, fontWeight: '700', color: tema.colores.texto, marginTop: tema.espaciado.m },
  encabezadoCuenta: { flexDirection: 'row', alignItems: 'center', gap: tema.espaciado.s },
  avatarGoyo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: tema.colores.menta,
    borderWidth: 2,
    borderColor: tema.colores.mentaFuerte,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tituloCuenta: { marginTop: 0 },
  texto: { fontSize: tema.tipografia.cuerpo, color: tema.colores.texto },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: tema.toqueMinimo },
});

import type { Evento } from '../types';

/**
 * Eventos de demostración que se cargan solo cuando no hay conexión con
 * la API ni eventos guardados, para poder recorrer la aplicación sin
 * servidor. Se distinguen por el prefijo «demo-» en su identificador.
 */
export function eventosEjemplo(ahora = new Date()): Evento[] {
  const enDias = (dias: number, hora: number) => {
    const f = new Date(ahora);
    f.setDate(f.getDate() + dias);
    f.setHours(hora, 0, 0, 0);
    return f;
  };
  const base = [
    {
      id: 'demo-feria-tech',
      titulo: 'Feria Tech 2026',
      descripcion: 'Muestra de proyectos de tecnología con charlas cortas y stands de emprendimientos.',
      inicio: enDias(1, 10),
      ubicacion: { lat: -33.4489, lng: -70.6693, etiqueta: 'Centro Cultural, Santiago' },
      categoria: 'tecnologia' as const,
      asistentes: 128,
    },
    {
      id: 'demo-taller-ux',
      titulo: 'Taller UX para aplicaciones móviles',
      descripcion: 'Diseño de interfaces accesibles: jerarquía visual, contraste y pruebas con lector de pantalla.',
      inicio: enDias(2, 12),
      ubicacion: { lat: -33.4372, lng: -70.6506, etiqueta: 'Campus IPSS, Santiago' },
      categoria: 'tecnologia' as const,
      asistentes: 42,
    },
    {
      id: 'demo-concierto',
      titulo: 'Concierto al aire libre',
      descripcion: 'Bandas locales en el parque. Trae tu manta; el aviso por cercanía te recuerda al llegar.',
      inicio: enDias(3, 20),
      ubicacion: { lat: -33.4264, lng: -70.6187, etiqueta: 'Parque Bicentenario, Vitacura' },
      categoria: 'cultura' as const,
      asistentes: 310,
    },
    {
      id: 'demo-corrida',
      titulo: 'Corrida familiar 5K',
      descripcion: 'Recorrido familiar por la ribera del río, con registro de asistencia por código QR.',
      inicio: enDias(5, 8),
      ubicacion: { lat: -33.4314, lng: -70.6345, etiqueta: 'Costanera del Mapocho, Providencia' },
      categoria: 'deporte' as const,
      asistentes: 95,
    },
    {
      id: 'demo-astronomia',
      titulo: 'Charla de astronomía',
      descripcion: 'Observación con telescopios y charla sobre el cielo de verano en el hemisferio sur.',
      inicio: enDias(6, 21),
      ubicacion: { lat: -33.4498, lng: -70.6643, etiqueta: 'Planetario, Estación Central' },
      categoria: 'cultura' as const,
      asistentes: 67,
    },
  ];
  return base.map((e) => ({
    ...e,
    inicio: e.inicio.toISOString(),
    fin: new Date(e.inicio.getTime() + 2 * 3600 * 1000).toISOString(),
    organizadorId: 'eventgo',
    actualizadoEn: ahora.toISOString(),
  }));
}

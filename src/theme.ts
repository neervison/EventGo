/** Sistema de diseño único: lo consumen todos los componentes. */
export const tema = {
  colores: {
    primario: '#12365E',
    accion: '#1B7A6B', // contraste AA con texto blanco
    texto: '#1A2733',
    textoSecundario: '#5B6B7C',
    fondo: '#FFFFFF',
    superficie: '#EEF2F5',
    borde: '#C9D4DE',
    error: '#B3261E',
    menta: '#DFF5EE', // fondo suave detrás de Goyo
    mentaFuerte: '#BFE9DD',
    dorado: '#F2A93B',
    coral: '#FF7A59',
  },
  espaciado: { xs: 4, s: 8, m: 16, l: 24, xl: 32 },
  radios: { s: 8, m: 12, l: 16 },
  tipografia: { titulo: 28, encabezado: 20, cuerpo: 16, secundario: 14, minimo: 12 },
  /** Objetivo táctil mínimo (WCAG / guías de plataforma). */
  toqueMinimo: 48,
} as const;

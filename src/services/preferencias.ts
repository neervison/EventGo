import type { PlanCuenta } from '../types';
import { guardarSeguro, leerSeguro } from './almacenSeguro';

export interface PreferenciasAviso {
  avisoPorHora: boolean;
  avisoPorCercania: boolean;
  radioMetros: number;
  plan: PlanCuenta;
}

export const PREFERENCIAS_DEFECTO: PreferenciasAviso = {
  avisoPorHora: true,
  avisoPorCercania: true,
  radioMetros: 500,
  plan: 'gratis',
};

const CLAVE = 'eventgo.preferencias';

export async function cargarPreferencias(): Promise<PreferenciasAviso> {
  const texto = await leerSeguro(CLAVE);
  if (!texto) return PREFERENCIAS_DEFECTO;
  try {
    return { ...PREFERENCIAS_DEFECTO, ...(JSON.parse(texto) as Partial<PreferenciasAviso>) };
  } catch {
    return PREFERENCIAS_DEFECTO;
  }
}

export async function guardarPreferencias(p: PreferenciasAviso): Promise<void> {
  await guardarSeguro(CLAVE, JSON.stringify(p));
}

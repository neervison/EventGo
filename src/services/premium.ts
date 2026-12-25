import type { PlanCuenta } from '../types';

/** Reglas del plan de la cuenta. Premium se activa como demo local sin cobro. */
export const LIMITE_EVENTOS_GRATIS = 3;
export const RADIO_CERCA_GRATIS_KM = 10;
export const RADIO_CERCA_PREMIUM_KM = 25;

export function esPremium(plan: PlanCuenta): boolean {
  return plan === 'premium';
}

export function puedeCrearEvento(plan: PlanCuenta, eventosPropios: number): boolean {
  return esPremium(plan) || eventosPropios < LIMITE_EVENTOS_GRATIS;
}

export function radioCercaKm(plan: PlanCuenta): number {
  return esPremium(plan) ? RADIO_CERCA_PREMIUM_KM : RADIO_CERCA_GRATIS_KM;
}

export function ordenarDestacados<T extends { asistentes: number; inicio: string }>(eventos: T[]): T[] {
  return [...eventos].sort((a, b) => b.asistentes - a.asistentes || a.inicio.localeCompare(b.inicio));
}

export const BENEFICIOS_PREMIUM = [
  'Eventos propios sin límite (el plan gratis permite 3).',
  'Radio «Cerca de mí» ampliado a 25 km.',
  'Vista Destacados ordenada por asistencia.',
] as const;

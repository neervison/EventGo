import {
  LIMITE_EVENTOS_GRATIS,
  ordenarDestacados,
  puedeCrearEvento,
  radioCercaKm,
} from '../src/services/premium';

test('el plan gratis limita los eventos propios y premium no', () => {
  expect(puedeCrearEvento('gratis', LIMITE_EVENTOS_GRATIS - 1)).toBe(true);
  expect(puedeCrearEvento('gratis', LIMITE_EVENTOS_GRATIS)).toBe(false);
  expect(puedeCrearEvento('premium', LIMITE_EVENTOS_GRATIS + 10)).toBe(true);
});

test('premium amplía el radio de cercanía', () => {
  expect(radioCercaKm('gratis')).toBe(10);
  expect(radioCercaKm('premium')).toBe(25);
});

test('destacados ordena por asistencia y luego por fecha', () => {
  const eventos = [
    { id: 'a', asistentes: 10, inicio: '2026-12-20T10:00:00Z' },
    { id: 'b', asistentes: 30, inicio: '2026-12-21T10:00:00Z' },
    { id: 'c', asistentes: 30, inicio: '2026-12-19T10:00:00Z' },
  ];
  expect(ordenarDestacados(eventos).map((e) => e.id)).toEqual(['c', 'b', 'a']);
});

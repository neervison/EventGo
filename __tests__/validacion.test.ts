import { esquemaClave, esquemaEvento } from '../src/services/validacion';

test('rechaza claves débiles', () => {
  expect(esquemaClave.safeParse('1234').success).toBe(false);
  expect(esquemaClave.safeParse('solo-letras').success).toBe(false);
  expect(esquemaClave.safeParse('12345678').success).toBe(false);
  expect(esquemaClave.safeParse('clave123').success).toBe(true);
});

test('rechaza un evento que termina antes de empezar', () => {
  const r = esquemaEvento.safeParse({
    titulo: 'Feria',
    descripcion: '',
    inicio: '2026-12-20T11:00:00Z',
    fin: '2026-12-20T10:00:00Z',
    ubicacion: { lat: 0, lng: 0, etiqueta: 'Centro' },
    categoria: 'cultura',
  });
  expect(r.success).toBe(false);
});

test('rechaza títulos cortos y lugares vacíos', () => {
  const r = esquemaEvento.safeParse({
    titulo: 'ab',
    descripcion: '',
    inicio: '2026-12-20T10:00:00Z',
    fin: '2026-12-20T11:00:00Z',
    ubicacion: { lat: 0, lng: 0, etiqueta: '  ' },
    categoria: 'cultura',
  });
  expect(r.success).toBe(false);
});

test('acepta un evento válido', () => {
  const r = esquemaEvento.safeParse({
    titulo: 'Feria Tech',
    descripcion: 'Muestra de proyectos',
    inicio: '2026-12-20T10:00:00Z',
    fin: '2026-12-20T12:00:00Z',
    ubicacion: { lat: -33.4489, lng: -70.6693, etiqueta: 'Centro Cultural' },
    categoria: 'tecnologia',
  });
  expect(r.success).toBe(true);
});

import { z } from 'zod';

export const esquemaEvento = z.object({
  titulo: z.string().trim().min(3, 'El título necesita al menos 3 caracteres').max(80),
  descripcion: z.string().max(500).default(''),
  inicio: z.string().datetime(),
  fin: z.string().datetime(),
  ubicacion: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    etiqueta: z.string().trim().min(1, 'Indica el lugar'),
  }),
  categoria: z.enum(['cultura', 'deporte', 'tecnologia', 'social']),
}).refine((e) => new Date(e.fin) > new Date(e.inicio), {
  message: 'El término debe ser posterior al inicio',
  path: ['fin'],
});

export const esquemaClave = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .regex(/[A-Za-z]/, 'Debe incluir una letra')
  .regex(/[0-9]/, 'Debe incluir un número');

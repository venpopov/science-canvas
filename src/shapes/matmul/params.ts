import { z } from 'zod'

export const paramSchema = z.object({
  n: z.number().int().min(2).max(12).default(4),
  input: z.array(z.number()).default([1, 0, 0, 0]),
  matrix: z
    .array(z.array(z.number()))
    .default([
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ]),
  matrixKind: z.enum(['dft', 'custom', 'identity']).default('identity'),
  w: z.number().default(340),
  h: z.number().default(140),
})

export type MatmulParams = z.infer<typeof paramSchema>

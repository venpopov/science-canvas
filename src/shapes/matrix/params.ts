import { z } from 'zod'

export const paramSchema = z.object({
  n: z.number().int().min(2).max(12).default(4),
  kind: z.enum(['custom', 'identity', 'dft']).default('identity'),
  values: z
    .array(z.array(z.number()))
    .default([
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ]),
})

export type MatrixParams = z.infer<typeof paramSchema>

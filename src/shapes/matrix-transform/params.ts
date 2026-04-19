import { z } from 'zod'

export const paramSchema = z.object({
  n: z.number().int().min(2).max(12).default(4),
})

export type MatrixTransformParams = z.infer<typeof paramSchema>

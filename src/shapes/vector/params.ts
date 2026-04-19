import { z } from 'zod'

export const paramSchema = z.object({
  n: z.number().int().min(2).max(16).default(4),
  values: z.array(z.number()).default([1, 0, 0, 0]),
})

export type VectorParams = z.infer<typeof paramSchema>

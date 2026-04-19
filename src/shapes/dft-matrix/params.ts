import { z } from 'zod'

export const paramSchema = z.object({
  n: z.number().int().min(2).max(64).default(8),
  w: z.number().default(240),
  h: z.number().default(240),
})

export type DftMatrixParams = z.infer<typeof paramSchema>

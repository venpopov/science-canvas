import type { ReactNode } from 'react'
import type { z, ZodObject } from 'zod'

export interface ShapeMeta<Schema extends ZodObject<any> = ZodObject<any>> {
  id: string
  name: string
  description: string
  icon?: ReactNode
  defaultProps: z.infer<Schema>
  paramSchema: Schema
  category?: string
}

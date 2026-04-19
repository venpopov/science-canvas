import type { ShapeMeta } from '../_types'
import { VectorShapeUtil } from './util'
import { paramSchema } from './params'

export const util = VectorShapeUtil
export const meta: ShapeMeta<typeof paramSchema> = {
  id: 'vector',
  name: 'Vector',
  description: 'An N-dimensional column vector with editable cells.',
  paramSchema,
  defaultProps: { n: 4, values: [1, 0, 0, 0] },
  category: 'math',
}

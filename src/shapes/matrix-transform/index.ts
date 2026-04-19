import type { ShapeMeta } from '../_types'
import { MatrixTransformShapeUtil } from './util'
import { paramSchema } from './params'

export const util = MatrixTransformShapeUtil
export const meta: ShapeMeta<typeof paramSchema> = {
  id: 'matrix-transform',
  name: 'Matrix Transform',
  description:
    'Holds three slots: input vector, matrix, output vector. Drag existing Vector / Matrix / DFT Matrix shapes near a slot to snap them in. Output is computed live.',
  paramSchema,
  defaultProps: { n: 4 },
  category: 'math',
}

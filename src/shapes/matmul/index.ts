import type { ShapeMeta } from '../_types'
import { MatmulShapeUtil } from './util'
import { paramSchema } from './params'

export const util = MatmulShapeUtil
export const meta: ShapeMeta<typeof paramSchema> = {
  id: 'matmul',
  name: 'Vector × Matrix',
  description:
    'Matrix-vector multiplication. Input vector on the left, matrix in the middle (DFT, identity, or custom with editable cells), output vector on the right. Pick DFT for compatibility with the DFT Matrix shape.',
  paramSchema,
  defaultProps: {
    n: 4,
    input: [1, 0, 0, 0],
    matrix: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
    matrixKind: 'identity',
    w: 340,
    h: 140,
  },
  category: 'math',
}

import type { ShapeMeta } from '../_types'
import { MatrixShapeUtil } from './util'
import { paramSchema } from './params'

export const util = MatrixShapeUtil
export const meta: ShapeMeta<typeof paramSchema> = {
  id: 'matrix',
  name: 'Matrix',
  description:
    'N×N matrix. Kind selector: identity / DFT / custom. Cells are editable in custom mode (or when you edit a cell of any kind, it switches to custom).',
  paramSchema,
  defaultProps: {
    n: 4,
    kind: 'identity',
    values: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ],
  },
  category: 'math',
}

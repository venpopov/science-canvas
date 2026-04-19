import type { ShapeMeta } from '../_types'
import { DftMatrixShapeUtil } from './util'
import { paramSchema } from './params'

export const util = DftMatrixShapeUtil
export const meta: ShapeMeta<typeof paramSchema> = {
  id: 'dft-matrix',
  name: 'DFT Matrix',
  description: 'Discrete Fourier transform basis matrix (real part), N×N.',
  paramSchema,
  defaultProps: { n: 8, w: 240, h: 240 },
  category: 'math',
}

import {
  BindingUtil,
  T,
  type BindingOnShapeChangeOptions,
  type RecordProps,
  type TLBaseBinding,
} from 'tldraw'
import { transformSlotOffsets } from '../shapes/_layout'
import type { MatrixTransformShape } from '../shapes/matrix-transform/util'

export type SlotKind = 'input' | 'matrix' | 'output'

type SlotBindingProps = {
  slot: SlotKind
}

export type SlotBinding = TLBaseBinding<'slot', SlotBindingProps>

declare module '@tldraw/tlschema' {
  interface TLGlobalBindingPropsMap {
    slot: SlotBindingProps
  }
}

// Accepted shape types per slot.
export const SLOT_ACCEPTS: Record<SlotKind, string[]> = {
  input: ['vector'],
  matrix: ['matrix', 'dft-matrix'],
  output: ['vector'],
}

// Radii for snap-on-bind and snap-off-unbind. Hysteresis prevents oscillation.
export const BIND_RADIUS = 60
export const UNBIND_RADIUS = 100

export class SlotBindingUtil extends BindingUtil<SlotBinding> {
  static override type = 'slot' as const
  static override props: RecordProps<SlotBinding> = {
    slot: T.literalEnum('input', 'matrix', 'output'),
  }

  override getDefaultProps(): Partial<SlotBindingProps> {
    return { slot: 'input' }
  }

  // When the transform (fromId) moves, reposition the bound shape to keep
  // it snapped to the slot.
  override onAfterChangeFromShape({
    binding,
    shapeAfter,
  }: BindingOnShapeChangeOptions<SlotBinding>) {
    if (shapeAfter.type !== 'matrix-transform') return
    const transform = shapeAfter as MatrixTransformShape
    const n = transform.props.n
    const off = transformSlotOffsets(n)[binding.props.slot]
    const toShape = this.editor.getShape(binding.toId)
    if (!toShape) return
    const targetX = transform.x + off.x
    const targetY = transform.y + off.y
    if (Math.abs(toShape.x - targetX) < 0.5 && Math.abs(toShape.y - targetY) < 0.5) return
    this.editor.updateShape({
      id: toShape.id,
      type: toShape.type,
      x: targetX,
      y: targetY,
    } as Parameters<typeof this.editor.updateShape>[0])
  }
}

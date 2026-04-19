import {
  HTMLContainer,
  Rectangle2d,
  ShapeUtil,
  T,
  type Geometry2d,
  type RecordProps,
  type TLBaseShape,
} from 'tldraw'
import {
  CELL,
  PAD,
  transformSize,
  transformSlotOffsets,
} from '../_layout'
import type { SlotBinding, SlotKind } from '../../bindings/slot'

type MatrixTransformProps = { n: number }

export type MatrixTransformShape = TLBaseShape<'matrix-transform', MatrixTransformProps>

declare module '@tldraw/tlschema' {
  interface TLGlobalShapePropsMap {
    'matrix-transform': MatrixTransformProps
  }
}

export class MatrixTransformShapeUtil extends ShapeUtil<MatrixTransformShape> {
  static override type = 'matrix-transform' as const
  static override props: RecordProps<MatrixTransformShape> = {
    n: T.number,
  }

  override canResize = () => false

  override getDefaultProps(): MatrixTransformProps {
    return { n: 4 }
  }

  override getGeometry(shape: MatrixTransformShape): Geometry2d {
    const { w, h } = transformSize(shape.props.n)
    return new Rectangle2d({ width: w, height: h, isFilled: true })
  }

  override component(shape: MatrixTransformShape) {
    const editor = this.editor
    const n = shape.props.n
    const { w, h } = transformSize(n)
    const off = transformSlotOffsets(n)

    const slotInfo: { kind: SlotKind; x: number; y: number; w: number; h: number; label: string }[] = [
      { kind: 'input', x: off.input.x, y: off.input.y, w: CELL, h: CELL * n, label: 'input' },
      { kind: 'matrix', x: off.matrix.x, y: off.matrix.y, w: CELL * n, h: CELL * n, label: 'matrix' },
      { kind: 'output', x: off.output.x, y: off.output.y, w: CELL, h: CELL * n, label: 'output' },
    ]

    // Find which slots are occupied (to draw dashed placeholders for empty ones).
    const bindings = editor.getBindingsFromShape<SlotBinding>(shape.id, 'slot')
    const occupiedSlots = new Set(bindings.map((b) => b.props.slot))

    return (
      <HTMLContainer
        style={{
          width: w,
          height: h,
          pointerEvents: 'all',
          background: 'rgba(250,250,255,0.4)',
          border: '1.5px dashed #99a',
          borderRadius: 6,
          position: 'relative',
          fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
          fontSize: 10,
          color: '#668',
        }}
      >
        {slotInfo.map((s) =>
          occupiedSlots.has(s.kind) ? null : (
            <div
              key={s.kind}
              style={{
                position: 'absolute',
                left: s.x,
                top: s.y,
                width: s.w,
                height: s.h,
                boxSizing: 'border-box',
                border: '1px dashed #99a',
                borderRadius: 3,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#aab',
                fontSize: 10,
                letterSpacing: 0.5,
                background: 'rgba(255,255,255,0.3)',
              }}
            >
              {s.label.toUpperCase()}
            </div>
          ),
        )}
        <div
          style={{
            position: 'absolute',
            left: off.opTimesX,
            top: PAD + (CELL * n) / 2 - 10,
            width: 24,
            height: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            color: '#556',
          }}
        >
          ×
        </div>
        <div
          style={{
            position: 'absolute',
            left: off.opEqualsX,
            top: PAD + (CELL * n) / 2 - 10,
            width: 24,
            height: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            color: '#556',
          }}
        >
          =
        </div>
      </HTMLContainer>
    )
  }

  override indicator(shape: MatrixTransformShape) {
    const { w, h } = transformSize(shape.props.n)
    return <rect width={w} height={h} rx={6} ry={6} />
  }
}

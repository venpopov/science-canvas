import {
  HTMLContainer,
  Rectangle2d,
  ShapeUtil,
  T,
  type Geometry2d,
  type RecordProps,
  type TLBaseShape,
} from 'tldraw'
import { CELL, PAD, vectorSize } from '../_layout'

type VectorProps = { n: number; values: number[] }

export type VectorShape = TLBaseShape<'vector', VectorProps>

declare module '@tldraw/tlschema' {
  interface TLGlobalShapePropsMap {
    vector: VectorProps
  }
}

export function readVector(shape: VectorShape | { props: VectorProps }): number[] {
  return normalize(shape.props.values, shape.props.n)
}

export class VectorShapeUtil extends ShapeUtil<VectorShape> {
  static override type = 'vector' as const
  static override props: RecordProps<VectorShape> = {
    n: T.number,
    values: T.arrayOf(T.number),
  }

  override canResize = () => false

  override getDefaultProps(): VectorProps {
    return { n: 4, values: [1, 0, 0, 0] }
  }

  override getGeometry(shape: VectorShape): Geometry2d {
    const { w, h } = vectorSize(shape.props.n)
    return new Rectangle2d({ width: w, height: h, isFilled: true })
  }

  override component(shape: VectorShape) {
    const editor = this.editor
    const n = shape.props.n
    const values = normalize(shape.props.values, n)
    const { w, h } = vectorSize(n)
    const stop = (e: React.PointerEvent | React.MouseEvent) => e.stopPropagation()

    const updateCell = (i: number, v: number) => {
      const next = values.slice()
      next[i] = v
      editor.updateShape<VectorShape>({
        id: shape.id,
        type: 'vector',
        props: { values: next },
      })
    }

    return (
      <HTMLContainer
        style={{
          width: w,
          height: h,
          pointerEvents: 'all',
          padding: PAD,
          boxSizing: 'border-box',
          background: '#f5faff',
          border: '1px solid #bcd',
          borderRadius: 4,
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        }}
      >
        {values.map((v, i) => (
          <input
            key={i}
            type="number"
            step="any"
            value={Number.isFinite(v) ? v : 0}
            onChange={(e) => updateCell(i, parseNumber(e.target.value))}
            onPointerDown={stop}
            onMouseDown={stop}
            style={{
              width: CELL,
              height: CELL,
              boxSizing: 'border-box',
              border: '1px solid #cde',
              borderRadius: 2,
              textAlign: 'center',
              fontFamily: 'inherit',
              fontSize: 11,
              padding: 0,
              background: '#fff',
            }}
          />
        ))}
      </HTMLContainer>
    )
  }

  override indicator(shape: VectorShape) {
    const { w, h } = vectorSize(shape.props.n)
    return <rect width={w} height={h} rx={4} ry={4} />
  }
}

function normalize(v: number[], n: number): number[] {
  const r = v.slice(0, n)
  while (r.length < n) r.push(0)
  return r
}

function parseNumber(s: string): number {
  const n = Number(s)
  return Number.isFinite(n) ? n : 0
}

import {
  HTMLContainer,
  Rectangle2d,
  ShapeUtil,
  T,
  type Geometry2d,
  type RecordProps,
  type TLBaseShape,
} from 'tldraw'
import { CELL, PAD, matrixSize } from '../_layout'

type MatrixKind = 'custom' | 'identity' | 'dft'

type MatrixProps = {
  n: number
  kind: MatrixKind
  values: number[][]
}

export type MatrixShape = TLBaseShape<'matrix', MatrixProps>

declare module '@tldraw/tlschema' {
  interface TLGlobalShapePropsMap {
    matrix: MatrixProps
  }
}

export function readMatrix(shape: MatrixShape | { props: MatrixProps }): number[][] {
  return currentMatrix(shape.props)
}

export class MatrixShapeUtil extends ShapeUtil<MatrixShape> {
  static override type = 'matrix' as const
  static override props: RecordProps<MatrixShape> = {
    n: T.number,
    kind: T.literalEnum('custom', 'identity', 'dft'),
    values: T.arrayOf(T.arrayOf(T.number)),
  }

  override canResize = () => false

  override getDefaultProps(): MatrixProps {
    return {
      n: 4,
      kind: 'identity',
      values: [
        [1, 0, 0, 0],
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1],
      ],
    }
  }

  override getGeometry(shape: MatrixShape): Geometry2d {
    const { w, h } = matrixSize(shape.props.n)
    return new Rectangle2d({ width: w, height: h, isFilled: true })
  }

  override component(shape: MatrixShape) {
    const editor = this.editor
    const n = shape.props.n
    const kind = shape.props.kind
    const m = currentMatrix(shape.props)
    const { w, h } = matrixSize(n)
    const stop = (e: React.PointerEvent | React.MouseEvent) => e.stopPropagation()

    const updateCell = (i: number, j: number, v: number) => {
      const next = m.map((row) => row.slice())
      next[i][j] = v
      editor.updateShape<MatrixShape>({
        id: shape.id,
        type: 'matrix',
        props: { values: next, kind: 'custom' },
      })
    }

    const setKind = (k: MatrixKind) => {
      editor.updateShape<MatrixShape>({
        id: shape.id,
        type: 'matrix',
        props: { kind: k },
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
          background: '#fafafa',
          border: '1px solid #bbb',
          borderRadius: 4,
          fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${n}, ${CELL}px)`,
            gridTemplateRows: `repeat(${n}, ${CELL}px)`,
          }}
        >
          {m.flatMap((row, i) =>
            row.map((v, j) => {
              if (kind === 'custom') {
                return (
                  <input
                    key={`${i}-${j}`}
                    type="number"
                    step="any"
                    value={Number.isFinite(v) ? round(v) : 0}
                    onChange={(e) => updateCell(i, j, parseNumber(e.target.value))}
                    onPointerDown={stop}
                    onMouseDown={stop}
                    style={{
                      width: CELL,
                      height: CELL,
                      boxSizing: 'border-box',
                      border: '1px solid #ddd',
                      borderRadius: 2,
                      textAlign: 'center',
                      fontFamily: 'inherit',
                      fontSize: 11,
                      padding: 0,
                      background: '#fff',
                    }}
                  />
                )
              }
              const bg = cellColor(v)
              const color = isDark(bg) ? '#fff' : '#222'
              return (
                <div
                  key={`${i}-${j}`}
                  style={{
                    width: CELL,
                    height: CELL,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    background: bg,
                    color,
                    border: '1px solid rgba(0,0,0,0.05)',
                    boxSizing: 'border-box',
                  }}
                >
                  {round(v)}
                </div>
              )
            }),
          )}
        </div>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as MatrixKind)}
          onPointerDown={stop}
          onMouseDown={stop}
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            fontSize: 10,
            padding: '1px 4px',
            border: '1px solid #ddd',
            borderRadius: 3,
            background: 'rgba(255,255,255,0.9)',
          }}
        >
          <option value="identity">identity</option>
          <option value="dft">DFT</option>
          <option value="custom">custom</option>
        </select>
      </HTMLContainer>
    )
  }

  override indicator(shape: MatrixShape) {
    const { w, h } = matrixSize(shape.props.n)
    return <rect width={w} height={h} rx={4} ry={4} />
  }
}

function currentMatrix(props: MatrixProps): number[][] {
  const n = props.n
  if (props.kind === 'identity') {
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
    )
  }
  if (props.kind === 'dft') {
    const s = 1 / Math.sqrt(n)
    return Array.from({ length: n }, (_, k) =>
      Array.from({ length: n }, (_, j) => s * Math.cos((-2 * Math.PI * k * j) / n)),
    )
  }
  const rows = props.values.slice(0, n).map((row) => {
    const r = row.slice(0, n)
    while (r.length < n) r.push(0)
    return r
  })
  while (rows.length < n) rows.push(new Array(n).fill(0))
  return rows
}

function round(x: number): string {
  if (!Number.isFinite(x)) return '0'
  const abs = Math.abs(x)
  if (abs === 0) return '0'
  if (abs >= 100) return x.toFixed(0)
  if (abs >= 10) return x.toFixed(1)
  return x.toFixed(2)
}

function parseNumber(s: string): number {
  const n = Number(s)
  return Number.isFinite(n) ? n : 0
}

function cellColor(v: number): string {
  const clamped = Math.max(-1, Math.min(1, v))
  const g = Math.round((clamped + 1) * 127.5)
  return `rgb(${g}, ${g}, ${g})`
}

function isDark(rgb: string): boolean {
  const first = parseInt(rgb.replace(/[^\d,]/g, '').split(',')[0] ?? '255', 10)
  return first < 128
}

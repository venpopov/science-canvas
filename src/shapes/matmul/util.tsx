import {
  HTMLContainer,
  Rectangle2d,
  ShapeUtil,
  T,
  resizeBox,
  type Geometry2d,
  type RecordProps,
  type TLBaseShape,
  type TLResizeInfo,
} from 'tldraw'

type MatrixKind = 'dft' | 'custom' | 'identity'

type MatmulProps = {
  n: number
  input: number[]
  matrix: number[][]
  matrixKind: MatrixKind
  w: number
  h: number
}

export type MatmulShape = TLBaseShape<'matmul', MatmulProps>

declare module '@tldraw/tlschema' {
  interface TLGlobalShapePropsMap {
    matmul: MatmulProps
  }
}

export class MatmulShapeUtil extends ShapeUtil<MatmulShape> {
  static override type = 'matmul' as const
  static override props: RecordProps<MatmulShape> = {
    n: T.number,
    input: T.arrayOf(T.number),
    matrix: T.arrayOf(T.arrayOf(T.number)),
    matrixKind: T.literalEnum('dft', 'custom', 'identity'),
    w: T.number,
    h: T.number,
  }

  override canResize = () => true

  override getDefaultProps(): MatmulProps {
    return {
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
    }
  }

  override getGeometry(shape: MatmulShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  override onResize(shape: MatmulShape, info: TLResizeInfo<MatmulShape>) {
    return resizeBox(shape, info)
  }

  override component(shape: MatmulShape) {
    const editor = this.editor
    const { n, w, h, matrixKind } = shape.props
    const input = normalizeVec(shape.props.input, n)
    const matrix = currentMatrix(shape.props.matrix, matrixKind, n)
    const output = matVecMul(matrix, input)

    const gap = 12
    const padY = 8
    const padX = 10
    const cellH = Math.max(16, Math.floor((h - padY * 2) / n))
    const vecColW = Math.max(30, Math.floor(cellH * 1.1))
    const matCellW = Math.max(
      20,
      Math.floor((w - padX * 2 - vecColW * 2 - gap * 4 - 14 - 14) / n),
    )
    const cellH2 = cellH // square-ish matrix cells use cellH

    const stop = (e: React.PointerEvent | React.MouseEvent) => e.stopPropagation()

    const updateInputCell = (i: number, value: number) => {
      const next = input.slice()
      next[i] = value
      editor.updateShape<MatmulShape>({
        id: shape.id,
        type: 'matmul',
        props: { input: next },
      })
    }

    const updateMatrixCell = (i: number, j: number, value: number) => {
      const next = matrix.map((row) => row.slice())
      next[i][j] = value
      editor.updateShape<MatmulShape>({
        id: shape.id,
        type: 'matmul',
        props: { matrix: next, matrixKind: 'custom' },
      })
    }

    const setKind = (kind: MatrixKind) => {
      editor.updateShape<MatmulShape>({
        id: shape.id,
        type: 'matmul',
        props: { matrixKind: kind },
      })
    }

    const matrixIsEditable = matrixKind === 'custom'

    return (
      <HTMLContainer
        style={{
          width: w,
          height: h,
          pointerEvents: 'all',
          background: '#fff',
          border: '1px solid #ccc',
          borderRadius: 6,
          padding: `${padY}px ${padX}px`,
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          gap,
          fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
          fontSize: 11,
        }}
      >
        {/* Input vector column */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {input.map((v, i) => (
            <input
              key={i}
              type="number"
              value={Number.isFinite(v) ? v : 0}
              onChange={(e) => updateInputCell(i, parseNumber(e.target.value))}
              onPointerDown={stop}
              onMouseDown={stop}
              style={cellInputStyle(vecColW, cellH2, 'input')}
              step="any"
            />
          ))}
        </div>

        <span style={opStyle}>×</span>

        {/* Matrix — read-only if dft/identity, editable if custom */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${n}, ${matCellW}px)`,
            gridTemplateRows: `repeat(${n}, ${cellH2}px)`,
          }}
        >
          {matrix.flatMap((row, i) =>
            row.map((v, j) => {
              if (matrixIsEditable) {
                return (
                  <input
                    key={`${i}-${j}`}
                    type="number"
                    value={Number.isFinite(v) ? round(v) : 0}
                    onChange={(e) =>
                      updateMatrixCell(i, j, parseNumber(e.target.value))
                    }
                    onPointerDown={stop}
                    onMouseDown={stop}
                    style={cellInputStyle(matCellW, cellH2, 'matrix')}
                    step="any"
                  />
                )
              }
              const bg = dftCellColor(v)
              return (
                <div key={`${i}-${j}`} style={cellStaticStyle(matCellW, cellH2, bg)}>
                  {round(v)}
                </div>
              )
            }),
          )}
        </div>

        <span style={opStyle}>=</span>

        {/* Output vector column */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {output.map((v, i) => (
            <div key={i} style={cellOutputStyle(vecColW, cellH2)}>
              {round(v)}
            </div>
          ))}
        </div>

        {/* Kind selector, overlaid top-right */}
        <select
          value={matrixKind}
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
            background: '#fafafa',
          }}
        >
          <option value="identity">identity</option>
          <option value="dft">DFT</option>
          <option value="custom">custom</option>
        </select>
      </HTMLContainer>
    )
  }

  override indicator(shape: MatmulShape) {
    return <rect width={shape.props.w} height={shape.props.h} rx={6} ry={6} />
  }
}

function normalizeVec(v: number[], n: number): number[] {
  const r = v.slice(0, n)
  while (r.length < n) r.push(0)
  return r
}

function normalizeMatrix(m: number[][], n: number): number[][] {
  const rows = m.slice(0, n).map((row) => normalizeVec(row, n))
  while (rows.length < n) rows.push(new Array(n).fill(0))
  return rows
}

function currentMatrix(custom: number[][], kind: MatrixKind, n: number): number[][] {
  if (kind === 'identity') {
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
    )
  }
  if (kind === 'dft') {
    // Real part of unitary DFT basis: (1/sqrt(n)) * cos(-2*pi*k*j/n)
    const s = 1 / Math.sqrt(n)
    return Array.from({ length: n }, (_, k) =>
      Array.from({ length: n }, (_, j) => s * Math.cos((-2 * Math.PI * k * j) / n)),
    )
  }
  return normalizeMatrix(custom, n)
}

function matVecMul(m: number[][], v: number[]): number[] {
  return m.map((row) => row.reduce((acc, x, j) => acc + x * v[j], 0))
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

function dftCellColor(v: number): string {
  // Map [-1/sqrt(n).. 1/sqrt(n)] approximately to a grey scale for DFT.
  const clamped = Math.max(-1, Math.min(1, v))
  const g = Math.round((clamped + 1) * 127.5)
  return `rgb(${g}, ${g}, ${g})`
}

const opStyle = {
  fontSize: 14,
  color: '#666',
  padding: '0 2px',
  userSelect: 'none' as const,
}

function cellInputStyle(width: number, height: number, variant: 'input' | 'matrix') {
  return {
    width,
    height,
    boxSizing: 'border-box' as const,
    border: '1px solid #ddd',
    borderRadius: 2,
    textAlign: 'center' as const,
    fontFamily: 'inherit',
    fontSize: 10,
    padding: 0,
    background: variant === 'input' ? '#f5faff' : '#fff',
  }
}

function cellStaticStyle(width: number, height: number, bg: string) {
  const luminance = parseInt(bg.replace(/[^\d,]/g, '').split(',')[0] ?? '255', 10)
  const color = luminance < 128 ? '#fff' : '#222'
  return {
    width,
    height,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 9,
    background: bg,
    color,
    border: '1px solid rgba(0,0,0,0.05)',
    boxSizing: 'border-box' as const,
  }
}

function cellOutputStyle(width: number, height: number) {
  return {
    width,
    height,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 10,
    background: '#f5fff5',
    border: '1px solid #d5e6d5',
    boxSizing: 'border-box' as const,
  }
}

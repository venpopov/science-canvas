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
import type { ReactElement } from 'react'

type DftMatrixProps = { n: number; w: number; h: number }

export type DftMatrixShape = TLBaseShape<'dft-matrix', DftMatrixProps>

declare module '@tldraw/tlschema' {
  interface TLGlobalShapePropsMap {
    'dft-matrix': DftMatrixProps
  }
}

export class DftMatrixShapeUtil extends ShapeUtil<DftMatrixShape> {
  static override type = 'dft-matrix' as const
  static override props: RecordProps<DftMatrixShape> = {
    n: T.number,
    w: T.number,
    h: T.number,
  }

  override canResize = () => true
  override isAspectRatioLocked = () => true

  override getDefaultProps(): DftMatrixShape['props'] {
    return { n: 8, w: 240, h: 240 }
  }

  override getGeometry(shape: DftMatrixShape): Geometry2d {
    return new Rectangle2d({
      width: shape.props.w,
      height: shape.props.h,
      isFilled: true,
    })
  }

  override onResize(shape: DftMatrixShape, info: TLResizeInfo<DftMatrixShape>) {
    return resizeBox(shape, info)
  }

  override component(shape: DftMatrixShape) {
    const { n, w, h } = shape.props
    const size = Math.min(w, h)
    const cell = size / n
    const cells: ReactElement[] = []
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < n; j++) {
        const v = Math.cos((-2 * Math.PI * k * j) / n)
        const gray = Math.round((v + 1) * 127.5)
        cells.push(
          <rect
            key={`${k}-${j}`}
            x={j * cell}
            y={k * cell}
            width={cell}
            height={cell}
            fill={`rgb(${gray}, ${gray}, ${gray})`}
          />,
        )
      }
    }
    return (
      <HTMLContainer
        style={{
          width: w,
          height: h,
          pointerEvents: 'all',
          background: 'white',
          border: '1px solid #ccc',
        }}
      >
        <svg width={size} height={size} style={{ display: 'block' }}>
          {cells}
        </svg>
      </HTMLContainer>
    )
  }

  override indicator(shape: DftMatrixShape) {
    return <rect width={shape.props.w} height={shape.props.h} />
  }
}

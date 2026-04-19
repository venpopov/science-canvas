import type { Editor, TLShape } from 'tldraw'
import type { SlotBinding, SlotKind } from '../bindings/slot'
import { BIND_RADIUS, SLOT_ACCEPTS, UNBIND_RADIUS } from '../bindings/slot'
import { CELL, transformSlotOffsets } from '../shapes/_layout'
import type { VectorShape } from '../shapes/vector/util'
import { readVector } from '../shapes/vector/util'
import { readMatrix, type MatrixShape } from '../shapes/matrix/util'
import type { MatrixTransformShape } from '../shapes/matrix-transform/util'

const RELEVANT_SHAPE_TYPES = new Set([
  'vector',
  'matrix',
  'dft-matrix',
  'matrix-transform',
])

export function isRelevantShapeType(type: string): boolean {
  return RELEVANT_SHAPE_TYPES.has(type)
}

export function syncTransforms(editor: Editor) {
  if (editor.inputs.isPointing) return

  const transforms = editor
    .getCurrentPageShapes()
    .filter((s) => s.type === 'matrix-transform') as MatrixTransformShape[]

  for (const transform of transforms) {
    syncTransform(editor, transform)
  }
}

function syncTransform(editor: Editor, transform: MatrixTransformShape) {
  const n = transform.props.n
  const offsets = transformSlotOffsets(n)

  const bindings = editor.getBindingsFromShape<SlotBinding>(transform.id, 'slot')
  const bySlot = new Map<SlotKind, SlotBinding>()
  for (const b of bindings) bySlot.set(b.props.slot, b)

  const slots: { kind: SlotKind; w: number; h: number }[] = [
    { kind: 'input', w: CELL, h: CELL * n },
    { kind: 'matrix', w: CELL * n, h: CELL * n },
    { kind: 'output', w: CELL, h: CELL * n },
  ]

  for (const s of slots) {
    const off = offsets[s.kind]
    const slotCenter = {
      x: transform.x + off.x + s.w / 2,
      y: transform.y + off.y + s.h / 2,
    }
    const existing = bySlot.get(s.kind)

    if (existing) {
      const bound = editor.getShape(existing.toId)
      if (!bound) {
        editor.deleteBinding(existing)
        continue
      }
      const c = shapeCenter(editor, bound)
      if (dist(c, slotCenter) > UNBIND_RADIUS) {
        editor.deleteBinding(existing)
      }
    } else {
      const accepted = SLOT_ACCEPTS[s.kind]
      let best: { shape: TLShape; d: number } | null = null
      for (const sh of editor.getCurrentPageShapes()) {
        if (!accepted.includes(sh.type)) continue
        const to = editor.getBindingsToShape<SlotBinding>(sh.id, 'slot')
        if (to.length > 0) continue
        const d = dist(shapeCenter(editor, sh), slotCenter)
        if (d > BIND_RADIUS) continue
        if (!best || d < best.d) best = { shape: sh, d }
      }
      if (best) {
        editor.createBinding<SlotBinding>({
          type: 'slot',
          fromId: transform.id,
          toId: best.shape.id,
          props: { slot: s.kind },
        })
        editor.updateShape({
          id: best.shape.id,
          type: best.shape.type,
          x: transform.x + off.x,
          y: transform.y + off.y,
        } as Parameters<typeof editor.updateShape>[0])
      }
    }
  }

  recomputeOutput(editor, transform)
}

function recomputeOutput(editor: Editor, transform: MatrixTransformShape) {
  const bindings = editor.getBindingsFromShape<SlotBinding>(transform.id, 'slot')
  const bySlot = new Map(bindings.map((b) => [b.props.slot, b] as const))
  const inputB = bySlot.get('input')
  const matrixB = bySlot.get('matrix')
  const outputB = bySlot.get('output')
  if (!inputB || !matrixB || !outputB) return

  const input = editor.getShape(inputB.toId)
  const matrix = editor.getShape(matrixB.toId)
  const output = editor.getShape(outputB.toId)
  if (!input || !matrix || !output) return
  if (input.type !== 'vector' || output.type !== 'vector') return

  const x = readVector(input as VectorShape)
  const m = readMatrixFromShape(matrix)
  if (!m) return
  const y = matVecMul(m, x)

  const cur = (output as VectorShape).props.values
  const n = (output as VectorShape).props.n
  if (sameVec(cur, y, n)) return
  editor.updateShape<VectorShape>({
    id: output.id,
    type: 'vector',
    props: { values: y.slice(0, n) },
  })
}

function readMatrixFromShape(shape: TLShape): number[][] | null {
  if (shape.type === 'matrix') return readMatrix(shape as MatrixShape)
  if (shape.type === 'dft-matrix') {
    const n = Number((shape as { props: { n: number } }).props.n)
    const s = 1 / Math.sqrt(n)
    return Array.from({ length: n }, (_, k) =>
      Array.from({ length: n }, (_, j) => s * Math.cos((-2 * Math.PI * k * j) / n)),
    )
  }
  return null
}

function matVecMul(m: number[][], v: number[]): number[] {
  return m.map((row) => row.reduce((acc, val, j) => acc + val * (v[j] ?? 0), 0))
}

function sameVec(a: number[], b: number[], n: number): boolean {
  for (let i = 0; i < n; i++) {
    if (Math.abs((a[i] ?? 0) - (b[i] ?? 0)) > 1e-10) return false
  }
  return true
}

function shapeCenter(editor: Editor, shape: TLShape): { x: number; y: number } {
  const bounds = editor.getShapePageBounds(shape)
  if (!bounds) return { x: shape.x, y: shape.y }
  return { x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h / 2 }
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

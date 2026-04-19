// Shared sizing constants for vector / matrix / matrix-transform shapes so
// slots and shape geometry stay in sync.
export const CELL = 36
export const GAP = 8
export const OP_W = 24
export const PAD = 8

export function vectorSize(n: number) {
  return { w: PAD * 2 + CELL, h: PAD * 2 + CELL * n }
}

export function matrixSize(n: number) {
  return { w: PAD * 2 + CELL * n, h: PAD * 2 + CELL * n }
}

/** Offsets of each slot's top-left, relative to the transform's top-left. */
export function transformSlotOffsets(n: number) {
  const inputX = PAD
  const matrixX = inputX + CELL + GAP + OP_W + GAP
  const outputX = matrixX + CELL * n + GAP + OP_W + GAP
  return {
    input: { x: inputX, y: PAD },
    matrix: { x: matrixX, y: PAD },
    output: { x: outputX, y: PAD },
    opTimesX: inputX + CELL + GAP,
    opEqualsX: matrixX + CELL * n + GAP,
  }
}

export function transformSize(n: number) {
  const off = transformSlotOffsets(n)
  return {
    w: off.output.x + CELL + PAD,
    h: PAD * 2 + CELL * n,
  }
}

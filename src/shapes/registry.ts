import type { TLAnyShapeUtilConstructor } from 'tldraw'
import type { ShapeMeta } from './_types'

interface ShapeEntry {
  util: TLAnyShapeUtilConstructor
  meta: ShapeMeta
}

const modules = import.meta.glob<ShapeEntry>('./*/index.ts', { eager: true })

const entries = Object.entries(modules).sort(([a], [b]) => a.localeCompare(b))

export const registry = {
  utils: entries.map(([, m]) => m.util),
  metas: entries.map(([, m]) => m.meta),
  version: hashKeys(entries.map(([p]) => p)),
}

function hashKeys(keys: string[]): string {
  let h = 5381
  const s = keys.join('|')
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i)
  return (h >>> 0).toString(36)
}

if (import.meta.hot) {
  import.meta.hot.accept()
}

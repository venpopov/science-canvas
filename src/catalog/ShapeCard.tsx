import type { DragEvent } from 'react'
import type { ShapeMeta } from '../shapes/_types'
import { DRAG_MIME, type DragPayload } from './dnd'

interface ShapeCardProps {
  meta: ShapeMeta
}

export function ShapeCard({ meta }: ShapeCardProps) {
  const onDragStart = (e: DragEvent<HTMLDivElement>) => {
    const payload: DragPayload = {
      id: meta.id,
      defaultProps: meta.defaultProps as Record<string, unknown>,
    }
    e.dataTransfer.setData(DRAG_MIME, JSON.stringify(payload))
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <div
      draggable
      onDragStart={onDragStart}
      style={{
        padding: 10,
        border: '1px solid #d0d0d0',
        borderRadius: 6,
        background: '#fff',
        cursor: 'grab',
        userSelect: 'none',
      }}
      title={meta.description}
    >
      <div style={{ fontWeight: 600, fontSize: 13 }}>{meta.name}</div>
      {meta.category && (
        <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{meta.category}</div>
      )}
    </div>
  )
}

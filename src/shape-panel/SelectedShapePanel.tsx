import type { Editor, TLShape } from 'tldraw'
import { registry } from '../shapes/registry'
import { ParamForm } from '../catalog/ParamForm'

interface SelectedShapePanelProps {
  editor: Editor
  shape: TLShape
}

export function SelectedShapePanel({ editor, shape }: SelectedShapePanelProps) {
  const meta = registry.metas.find((m) => m.id === shape.type)
  if (!meta) return null

  const handleChange = (next: Record<string, unknown>) => {
    editor.updateShape({ id: shape.id, type: shape.type, props: next })
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 60,
        right: 12,
        width: 220,
        padding: 12,
        background: '#fff',
        border: '1px solid #ddd',
        borderRadius: 8,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        zIndex: 300,
      }}
    >
      <div style={{ fontSize: 11, fontWeight: 600, color: '#666', marginBottom: 8, letterSpacing: 0.5 }}>
        {meta.name.toUpperCase()}
      </div>
      <ParamForm
        schema={meta.paramSchema}
        value={shape.props as Record<string, unknown>}
        onChange={handleChange}
      />
    </div>
  )
}

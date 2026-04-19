import { registry } from '../shapes/registry'
import { ShapeCard } from './ShapeCard'

interface FullPageProps {
  onCollapse: () => void
}

export function FullPage({ onCollapse }: FullPageProps) {
  const byCategory = groupByCategory(registry.metas)

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#ffffff',
        zIndex: 500,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <header
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid #e5e5e5',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div style={{ fontWeight: 600 }}>Shape Catalog</div>
        <div style={{ marginLeft: 'auto', fontSize: 12, color: '#888' }}>
          {registry.metas.length} shape{registry.metas.length === 1 ? '' : 's'} · drag onto the canvas
        </div>
        <button
          type="button"
          onClick={onCollapse}
          style={iconButtonStyle}
          title="Collapse to sidebar (Esc)"
          aria-label="Collapse catalog"
        >
          ×
        </button>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        {registry.metas.length === 0 && (
          <div style={{ color: '#888', fontSize: 13 }}>No shapes registered.</div>
        )}
        {Object.entries(byCategory).map(([category, metas]) => (
          <section key={category} style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 13, color: '#666', margin: '0 0 12px', letterSpacing: 0.5 }}>
              {category.toUpperCase()}
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: 12,
              }}
            >
              {metas.map((meta) => (
                <ShapeCard key={meta.id} meta={meta} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function groupByCategory(metas: typeof registry.metas): Record<string, typeof registry.metas> {
  const out: Record<string, typeof registry.metas> = {}
  for (const meta of metas) {
    const key = meta.category ?? 'other'
    if (!out[key]) out[key] = []
    out[key].push(meta)
  }
  return out
}

const iconButtonStyle = {
  width: 28,
  height: 28,
  border: '1px solid #ddd',
  background: '#fff',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 16,
  lineHeight: 1,
} as const

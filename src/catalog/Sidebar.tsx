import { registry } from '../shapes/registry'
import { ShapeCard } from './ShapeCard'

interface SidebarProps {
  onCollapse: () => void
  onExpand: () => void
}

export function Sidebar({ onCollapse, onExpand }: SidebarProps) {
  return (
    <aside
      style={{
        width: 220,
        borderRight: '1px solid #e5e5e5',
        background: '#fafafa',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          padding: '10px 12px',
          borderBottom: '1px solid #eee',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 600, color: '#666', letterSpacing: 0.5, flex: 1 }}>
          CATALOG
        </div>
        <button
          type="button"
          onClick={onExpand}
          style={iconButtonStyle}
          title="Expand (full page)"
          aria-label="Expand catalog to full page"
        >
          ⤢
        </button>
        <button
          type="button"
          onClick={onCollapse}
          style={iconButtonStyle}
          title="Collapse (Esc)"
          aria-label="Collapse sidebar"
        >
          ‹
        </button>
      </header>
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {registry.metas.length === 0 && (
          <div style={{ fontSize: 12, color: '#888' }}>No shapes registered.</div>
        )}
        {registry.metas.map((meta) => (
          <ShapeCard key={meta.id} meta={meta} />
        ))}
      </div>
    </aside>
  )
}

const iconButtonStyle = {
  width: 22,
  height: 22,
  border: '1px solid #ddd',
  background: '#fff',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 12,
  lineHeight: 1,
  padding: 0,
} as const

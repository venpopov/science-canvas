import { useEffect, useState } from 'react'
import type { CanvasSummary, CanvasMeta } from './useCanvasLibrary'

interface LibraryPanelProps {
  list: CanvasSummary[]
  currentId: string | null
  onSwitch: (id: string) => void
  onNew: () => void
  onSave: () => void
  onBranch: (fromSnapshot?: string) => void
  onRestore: (snapshot: string) => void
  loadMeta: (id: string) => Promise<{ meta: CanvasMeta; document: unknown }>
  onClose: () => void
}

export function LibraryPanel({
  list,
  currentId,
  onSwitch,
  onNew,
  onSave,
  onBranch,
  onRestore,
  loadMeta,
  onClose,
}: LibraryPanelProps) {
  const [currentMeta, setCurrentMeta] = useState<CanvasMeta | null>(null)

  useEffect(() => {
    if (!currentId) return
    let cancelled = false
    loadMeta(currentId).then((r) => {
      if (!cancelled) setCurrentMeta(r.meta)
    })
    return () => {
      cancelled = true
    }
  }, [currentId, loadMeta])

  return (
    <aside
      style={{
        width: 260,
        borderLeft: '1px solid #e5e5e5',
        background: '#fafafa',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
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
          LIBRARY
        </div>
        <button type="button" onClick={onClose} style={iconBtn} title="Close">
          ›
        </button>
      </header>

      <div style={{ padding: 12, borderBottom: '1px solid #eee', display: 'flex', gap: 6 }}>
        <button type="button" onClick={onNew} style={actionBtn}>+ New</button>
        <button type="button" onClick={onSave} style={actionBtn}>Save…</button>
        <button type="button" onClick={() => onBranch()} style={actionBtn}>Branch</button>
      </div>

      <div style={{ padding: 12, overflowY: 'auto', flex: 1 }}>
        <div style={{ fontSize: 10, fontWeight: 600, color: '#999', marginBottom: 6, letterSpacing: 0.5 }}>
          CANVASES
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 16 }}>
          {list.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSwitch(c.id)}
              style={{
                ...listItem,
                background: c.id === currentId ? '#e8e8e8' : '#fff',
                fontWeight: c.id === currentId ? 600 : 400,
              }}
            >
              <div style={{ fontSize: 12 }}>{c.name}</div>
              <div style={{ fontSize: 10, color: '#888' }}>
                {c.id}
                {c.parentId && ` · from ${c.parentId}`}
              </div>
            </button>
          ))}
        </div>

        {currentMeta && currentMeta.tags.length > 0 && (
          <>
            <div style={{ fontSize: 10, fontWeight: 600, color: '#999', marginBottom: 6, letterSpacing: 0.5 }}>
              SNAPSHOTS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {currentMeta.tags
                .slice()
                .reverse()
                .map((tag) => (
                  <div
                    key={tag.snapshot}
                    style={{
                      display: 'flex',
                      gap: 4,
                      alignItems: 'center',
                      padding: '4px 6px',
                      borderRadius: 4,
                      border: '1px solid #eee',
                      background: '#fff',
                    }}
                  >
                    <div style={{ fontSize: 11, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={tag.snapshot}>
                      {tag.name}
                    </div>
                    <button type="button" onClick={() => onRestore(tag.snapshot)} style={miniBtn} title="Restore">↺</button>
                    <button type="button" onClick={() => onBranch(tag.snapshot)} style={miniBtn} title="Branch from here">⑂</button>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>
    </aside>
  )
}

const iconBtn = {
  width: 22,
  height: 22,
  border: '1px solid #ddd',
  background: '#fff',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 12,
  padding: 0,
} as const

const actionBtn = {
  flex: 1,
  padding: '6px 8px',
  border: '1px solid #ccc',
  borderRadius: 4,
  background: '#fff',
  cursor: 'pointer',
  fontSize: 12,
} as const

const listItem = {
  textAlign: 'left' as const,
  padding: '6px 8px',
  border: '1px solid #e5e5e5',
  borderRadius: 4,
  cursor: 'pointer',
  fontFamily: 'inherit',
}

const miniBtn = {
  width: 22,
  height: 22,
  border: '1px solid #ddd',
  background: '#fff',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 11,
  padding: 0,
} as const

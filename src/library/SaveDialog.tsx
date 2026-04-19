import { useState } from 'react'

interface SaveDialogProps {
  onCancel: () => void
  onSave: (tag: string) => Promise<void> | void
}

export function SaveDialog({ onCancel, onSave }: SaveDialogProps) {
  const [tag, setTag] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      await onSave(tag.trim() || new Date().toISOString())
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          padding: 20,
          borderRadius: 8,
          minWidth: 320,
          boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 12 }}>Save snapshot</div>
        <input
          autoFocus
          type="text"
          placeholder="Tag (optional)"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void submit()
            if (e.key === 'Escape') onCancel()
          }}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: 8,
            border: '1px solid #ccc',
            borderRadius: 4,
            fontSize: 13,
            marginBottom: 12,
          }}
        />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" onClick={onCancel} disabled={busy} style={btn}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={busy} style={{ ...btn, background: '#333', color: '#fff', borderColor: '#333' }}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

const btn = {
  padding: '6px 14px',
  border: '1px solid #ccc',
  borderRadius: 4,
  background: '#fff',
  cursor: 'pointer',
  fontSize: 13,
} as const

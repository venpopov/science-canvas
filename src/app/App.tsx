import { useCallback, useEffect, useState } from 'react'
import type { Editor, TLShape, TLStoreSnapshot } from 'tldraw'
import { Canvas } from './Canvas'
import { Sidebar } from '../catalog/Sidebar'
import { FullPage } from '../catalog/FullPage'
import { SelectedShapePanel } from '../shape-panel/SelectedShapePanel'
import { LibraryPanel } from '../library/LibraryPanel'
import { SaveDialog } from '../library/SaveDialog'
import { useCanvasLibrary, ApiError } from '../library/useCanvasLibrary'

type Level = 0 | 1 | 2

export function App() {
  const library = useCanvasLibrary()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [selected, setSelected] = useState<TLShape[]>([])
  const [level, setLevel] = useState<Level>(1)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)

  const [canvasData, setCanvasData] = useState<
    { id: string; document: TLStoreSnapshot | null; nonce: number } | null
  >(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    if (!library.currentId) return
    let cancelled = false
    library
      .load(library.currentId)
      .then((r) => {
        if (cancelled) return
        setCanvasData({
          id: library.currentId!,
          document: (r.document as TLStoreSnapshot | null) ?? null,
          nonce: reloadNonce,
        })
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) {
          // Stale currentId — the heal effect in useCanvasLibrary will
          // pick a valid one after the refresh.
          library.refresh().catch(() => {})
          return
        }
        console.error('load canvas failed', err)
      })
    return () => {
      cancelled = true
    }
  }, [library.currentId, reloadNonce, library])

  useEffect(() => {
    if (!editor) return
    const update = () => setSelected(editor.getSelectedShapes())
    update()
    return editor.store.listen(update, { scope: 'session' })
  }, [editor])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || level === 0) return
      e.stopPropagation()
      e.preventDefault()
      setLevel((level - 1) as Level)
    }
    window.addEventListener('keydown', handler, { capture: true })
    return () => window.removeEventListener('keydown', handler, { capture: true })
  }, [level])

  const handleShapeDropped = useCallback(() => {
    setLevel((lvl) => (lvl === 2 ? 1 : lvl))
  }, [])

  const handleAutosave = useCallback(
    (document: TLStoreSnapshot) => {
      if (!library.currentId) return
      library.autosave(library.currentId, document).catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          library.refresh().catch(() => {})
          return
        }
        console.error('autosave failed', err)
      })
    },
    [library],
  )

  const handleSave = async (tag: string) => {
    if (!library.currentId) return
    try {
      await library.save(library.currentId, tag)
      setSaveDialogOpen(false)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        window.alert('This canvas no longer exists on disk. Reloading the list…')
        await library.refresh()
        setSaveDialogOpen(false)
        return
      }
      window.alert(`Save failed: ${(err as Error).message}`)
    }
  }

  const handleNew = async () => {
    const name = window.prompt('Canvas name?', 'Untitled')
    if (name === null) return
    await library.createNew(name || 'Untitled')
  }

  const handleBranch = async (fromSnapshot?: string) => {
    if (!library.currentId) return
    const name = window.prompt('Branch name?', 'Untitled')
    if (name === null) return
    await library.branch(library.currentId, name || 'Untitled', fromSnapshot)
  }

  const handleRestore = async (snapshot: string) => {
    if (!library.currentId) return
    await library.restore(library.currentId, snapshot)
    setReloadNonce((n) => n + 1)
  }

  const solo = selected.length === 1 ? selected[0] : null

  if (library.loading || !canvasData) {
    return <div style={{ padding: 20, fontSize: 13, color: '#666' }}>Loading…</div>
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      {level >= 1 && (
        <Sidebar onCollapse={() => setLevel(0)} onExpand={() => setLevel(2)} />
      )}
      <div style={{ flex: 1, position: 'relative' }}>
        <Canvas
          key={`${canvasData.id}-${canvasData.nonce}`}
          canvasId={canvasData.id}
          initialDocument={canvasData.document}
          onAutosave={handleAutosave}
          onMount={setEditor}
          onShapeDropped={handleShapeDropped}
        />
        {editor && solo && <SelectedShapePanel editor={editor} shape={solo} />}

        {level === 0 && (
          <button
            type="button"
            onClick={() => setLevel(1)}
            title="Open catalog"
            aria-label="Open catalog"
            style={leftPillStyle}
          >
            CATALOG
          </button>
        )}

        {!libraryOpen && (
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            title="Open library"
            aria-label="Open library"
            style={rightPillStyle}
          >
            LIBRARY
          </button>
        )}
      </div>

      {libraryOpen && (
        <LibraryPanel
          list={library.list}
          currentId={library.currentId}
          onSwitch={library.setCurrentId}
          onNew={handleNew}
          onSave={() => setSaveDialogOpen(true)}
          onBranch={handleBranch}
          onRestore={handleRestore}
          loadMeta={library.load}
          onClose={() => setLibraryOpen(false)}
        />
      )}

      {level === 2 && <FullPage onCollapse={() => setLevel(1)} />}

      {saveDialogOpen && (
        <SaveDialog onCancel={() => setSaveDialogOpen(false)} onSave={handleSave} />
      )}
    </div>
  )
}

const pillBase = {
  position: 'absolute' as const,
  top: '50%',
  transform: 'translateY(-50%)',
  writingMode: 'vertical-rl' as const,
  padding: '10px 6px',
  border: '1px solid #ddd',
  background: '#fff',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 11,
  letterSpacing: 1,
  boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  zIndex: 200,
}

const leftPillStyle = { ...pillBase, left: 8 }
const rightPillStyle = { ...pillBase, right: 8 }

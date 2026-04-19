import type { DragEvent } from 'react'
import { useCallback, useRef } from 'react'
import { Tldraw, type Editor, type TLStoreSnapshot } from 'tldraw'
import { registry } from '../shapes/registry'
import { DRAG_MIME, type DragPayload } from '../catalog/dnd'

interface CanvasProps {
  canvasId: string
  initialDocument: TLStoreSnapshot | null
  onAutosave: (document: TLStoreSnapshot) => void
  onMount?: (editor: Editor) => void
  onShapeDropped?: () => void
}

const AUTOSAVE_DEBOUNCE_MS = 800

export function Canvas({
  canvasId,
  initialDocument,
  onAutosave,
  onMount,
  onShapeDropped,
}: CanvasProps) {
  const editorRef = useRef<Editor | null>(null)
  const autosaveTimer = useRef<number | null>(null)

  const handleMount = useCallback(
    (editor: Editor) => {
      editorRef.current = editor

      if (initialDocument) {
        editor.loadSnapshot({ document: initialDocument })
      }

      const unlisten = editor.store.listen(
        () => {
          if (autosaveTimer.current !== null) {
            window.clearTimeout(autosaveTimer.current)
          }
          autosaveTimer.current = window.setTimeout(() => {
            const snap = editor.getSnapshot()
            onAutosave(snap.document)
          }, AUTOSAVE_DEBOUNCE_MS)
        },
        { scope: 'document', source: 'user' },
      )

      onMount?.(editor)
      return () => {
        if (autosaveTimer.current !== null) window.clearTimeout(autosaveTimer.current)
        unlisten()
      }
    },
    [initialDocument, onAutosave, onMount],
  )

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    if (Array.from(e.dataTransfer.types).includes(DRAG_MIME)) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
    }
  }, [])

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      const raw = e.dataTransfer.getData(DRAG_MIME)
      if (!raw) return
      e.preventDefault()

      const editor = editorRef.current
      if (!editor) return

      let payload: DragPayload
      try {
        payload = JSON.parse(raw)
      } catch {
        return
      }

      const point = editor.screenToPage({ x: e.clientX, y: e.clientY })
      const w = Number(payload.defaultProps.w) || 0
      const h = Number(payload.defaultProps.h) || 0

      editor.markHistoryStoppingPoint('insert-shape')
      editor.createShape({
        type: payload.id,
        x: point.x - w / 2,
        y: point.y - h / 2,
        props: payload.defaultProps,
      } as Parameters<Editor['createShape']>[0])
      onShapeDropped?.()
    },
    [onShapeDropped],
  )

  return (
    <div
      style={{ position: 'absolute', inset: 0 }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <Tldraw
        key={`${registry.version}-${canvasId}`}
        shapeUtils={registry.utils}
        persistenceKey={`science-canvas-${canvasId}`}
        onMount={handleMount}
      />
    </div>
  )
}

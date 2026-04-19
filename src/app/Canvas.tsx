import { useCallback, useEffect, useRef } from 'react'
import { Tldraw, type Editor, type TLStoreSnapshot } from 'tldraw'
import { registry } from '../shapes/registry'
import { DRAG_MIME, type DragPayload } from '../catalog/dnd'
import { SlotBindingUtil } from '../bindings/slot'
import { isRelevantShapeType, syncTransforms } from './syncTransforms'

const BINDING_UTILS = [SlotBindingUtil] as const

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
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const onShapeDroppedRef = useRef(onShapeDropped)
  onShapeDroppedRef.current = onShapeDropped

  const handleMount = useCallback(
    (editor: Editor) => {
      editorRef.current = editor

      if (initialDocument) {
        editor.loadSnapshot({ document: initialDocument })
      }

      const unlistenAutosave = editor.store.listen(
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

      // Debounced sync: after shape/binding changes settle and pointer
      // is released, re-evaluate slot snapping + output recomputation.
      let syncTimer: number | null = null
      const scheduleSync = () => {
        if (syncTimer !== null) window.clearTimeout(syncTimer)
        syncTimer = window.setTimeout(() => {
          syncTransforms(editor)
          syncTimer = null
        }, 60)
      }

      const unlistenShape = editor.sideEffects.registerAfterChangeHandler(
        'shape',
        (_prev, next) => {
          if (isRelevantShapeType(next.type)) scheduleSync()
        },
      )
      const unlistenShapeCreate = editor.sideEffects.registerAfterCreateHandler(
        'shape',
        (shape) => {
          if (isRelevantShapeType(shape.type)) scheduleSync()
        },
      )
      const unlistenShapeDelete = editor.sideEffects.registerAfterDeleteHandler(
        'shape',
        (shape) => {
          if (isRelevantShapeType(shape.type)) scheduleSync()
        },
      )

      onMount?.(editor)
      return () => {
        if (autosaveTimer.current !== null) window.clearTimeout(autosaveTimer.current)
        if (syncTimer !== null) window.clearTimeout(syncTimer)
        unlistenAutosave()
        unlistenShape()
        unlistenShapeCreate()
        unlistenShapeDelete()
      }
    },
    [initialDocument, onAutosave, onMount],
  )

  // Native dragover/drop listeners in *capture* phase. Tldraw's own
  // dragover handler runs on child elements and doesn't recognize our
  // custom MIME, so it never calls preventDefault — without capture
  // phase the browser refuses the drop before our wrapper can react.
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return

    const ourMimeIsPresent = (e: DragEvent) => {
      const types = e.dataTransfer?.types
      if (!types) return false
      for (let i = 0; i < types.length; i++) {
        if (types[i] === DRAG_MIME) return true
      }
      return false
    }

    const onDragOver = (e: DragEvent) => {
      if (!ourMimeIsPresent(e)) return
      e.preventDefault()
      e.stopPropagation()
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
    }

    const onDragEnter = (e: DragEvent) => {
      if (!ourMimeIsPresent(e)) return
      e.preventDefault()
      e.stopPropagation()
    }

    const onDrop = (e: DragEvent) => {
      const raw = e.dataTransfer?.getData(DRAG_MIME)
      if (!raw) return
      e.preventDefault()
      e.stopPropagation()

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
      onShapeDroppedRef.current?.()
    }

    el.addEventListener('dragenter', onDragEnter, { capture: true })
    el.addEventListener('dragover', onDragOver, { capture: true })
    el.addEventListener('drop', onDrop, { capture: true })
    return () => {
      el.removeEventListener('dragenter', onDragEnter, { capture: true })
      el.removeEventListener('dragover', onDragOver, { capture: true })
      el.removeEventListener('drop', onDrop, { capture: true })
    }
  }, [])

  return (
    <div ref={wrapperRef} style={{ position: 'absolute', inset: 0 }}>
      <Tldraw
        key={`${registry.version}-${canvasId}`}
        shapeUtils={registry.utils}
        bindingUtils={BINDING_UTILS}
        persistenceKey={`science-canvas-${canvasId}`}
        onMount={handleMount}
      />
    </div>
  )
}

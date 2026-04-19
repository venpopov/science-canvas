import { useCallback, useEffect, useState } from 'react'

export interface CanvasSummary {
  id: string
  name: string
  createdAt: string
  parentId?: string
}

export interface CanvasTag {
  name: string
  snapshot: string
  at: string
}

export interface CanvasMeta extends CanvasSummary {
  parentSnapshot?: string
  tags: CanvasTag[]
}

export interface CanvasRecord {
  meta: CanvasMeta
  document: unknown
}

const CURRENT_ID_KEY = 'science-canvas:currentId'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/canvases${path}`, {
    headers: init?.body ? { 'content-type': 'application/json' } : undefined,
    ...init,
  })
  if (!res.ok) {
    let body: { error?: string } = {}
    try {
      body = await res.json()
    } catch {
      // ignore parse error
    }
    throw new ApiError(res.status, body.error ?? `${res.status} ${res.statusText}`)
  }
  return res.json()
}

export function useCanvasLibrary() {
  const [list, setList] = useState<CanvasSummary[]>([])
  const [currentId, setCurrentId] = useState<string | null>(
    () => localStorage.getItem(CURRENT_ID_KEY),
  )
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const { canvases } = await api<{ canvases: CanvasSummary[] }>('')
    setList(canvases)
    return canvases
  }, [])

  // Ensure at least one canvas exists; select one if none selected.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const canvases = await refresh()
        if (cancelled) return
        if (canvases.length === 0) {
          const meta = await api<CanvasMeta>('', {
            method: 'POST',
            body: JSON.stringify({ name: 'Untitled' }),
          })
          if (cancelled) return
          setList([{ id: meta.id, name: meta.name, createdAt: meta.createdAt }])
          setCurrentId(meta.id)
        } else if (!currentId || !canvases.some((c) => c.id === currentId)) {
          setCurrentId(canvases[0].id)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (currentId) localStorage.setItem(CURRENT_ID_KEY, currentId)
    else localStorage.removeItem(CURRENT_ID_KEY)
  }, [currentId])

  const load = useCallback(async (id: string) => {
    return api<CanvasRecord>(`/${id}`)
  }, [])

  const autosave = useCallback(async (id: string, document: unknown) => {
    await api(`/${id}/autosave`, {
      method: 'POST',
      body: JSON.stringify({ document }),
    })
  }, [])

  const save = useCallback(
    async (id: string, tag?: string) => {
      const result = await api<{ snapshot: string; meta: CanvasMeta }>(`/${id}/save`, {
        method: 'POST',
        body: JSON.stringify({ tag }),
      })
      await refresh()
      return result
    },
    [refresh],
  )

  const branch = useCallback(
    async (parentId: string, name: string, fromSnapshot?: string) => {
      const meta = await api<CanvasMeta>(`/${parentId}/branch`, {
        method: 'POST',
        body: JSON.stringify({ name, fromSnapshot }),
      })
      await refresh()
      setCurrentId(meta.id)
      return meta
    },
    [refresh],
  )

  const restore = useCallback(
    async (id: string, snapshot: string) => {
      await api(`/${id}/restore`, {
        method: 'POST',
        body: JSON.stringify({ snapshot }),
      })
      return load(id)
    },
    [load],
  )

  const createNew = useCallback(
    async (name: string) => {
      const meta = await api<CanvasMeta>('', {
        method: 'POST',
        body: JSON.stringify({ name }),
      })
      await refresh()
      setCurrentId(meta.id)
      return meta
    },
    [refresh],
  )

  const history = useCallback(async (id: string) => {
    const { history } = await api<{ history: string[] }>(`/${id}/history`)
    return history
  }, [])

  // Heal if the currently-selected canvas disappears from the list
  // (e.g. deleted on disk while the tab was open). Placed at the end of
  // the hook so adding new effects in future doesn't shift earlier hook
  // indices (avoids gratuitous HMR hook-order errors).
  useEffect(() => {
    if (loading) return
    if (currentId && !list.some((c) => c.id === currentId)) {
      setCurrentId(list[0]?.id ?? null)
    }
  }, [list, currentId, loading])

  return {
    list,
    currentId,
    setCurrentId,
    loading,
    load,
    autosave,
    save,
    branch,
    restore,
    createNew,
    history,
    refresh,
  }
}

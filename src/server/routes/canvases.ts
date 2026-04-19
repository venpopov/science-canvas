import type { IncomingMessage, ServerResponse } from 'node:http'
import { promises as fs } from 'node:fs'
import { join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { commitPaths } from '../git'

const ROOT = process.cwd()
const CANVASES_DIR = resolve(ROOT, 'canvases')

interface CanvasTag {
  name: string
  snapshot: string
  at: string
}

interface CanvasMeta {
  id: string
  name: string
  createdAt: string
  parentId?: string
  parentSnapshot?: string
  tags: CanvasTag[]
}

async function readJSON<T = unknown>(path: string): Promise<T> {
  return JSON.parse(await fs.readFile(path, 'utf8')) as T
}

async function writeJSON(path: string, data: unknown) {
  await fs.writeFile(path, JSON.stringify(data, null, 2))
}

async function ensureDir(path: string) {
  await fs.mkdir(path, { recursive: true })
}

async function readBody(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  if (chunks.length === 0) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    return {}
  }
}

function sendJSON(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(body))
}

export function canvasRoutes() {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: (err?: unknown) => void,
  ) => {
    try {
      await ensureDir(CANVASES_DIR)
      const url = new URL(req.url ?? '/', 'http://localhost')
      const parts = url.pathname.split('/').filter(Boolean)
      const method = req.method ?? 'GET'

      if (parts.length === 0) {
        if (method === 'GET') {
          return sendJSON(res, 200, { canvases: await listCanvases() })
        }
        if (method === 'POST') {
          const body = await readBody(req)
          const meta = await createCanvas(body.name ?? 'Untitled')
          return sendJSON(res, 201, meta)
        }
      }

      if (parts.length === 1) {
        const id = parts[0]
        if (method === 'GET') {
          return sendJSON(res, 200, await readCanvas(id))
        }
      }

      if (parts.length === 2) {
        const [id, action] = parts
        const body = method === 'POST' ? await readBody(req) : {}
        if (action === 'autosave' && method === 'POST') {
          await autosave(id, body.document)
          return sendJSON(res, 200, { ok: true })
        }
        if (action === 'save' && method === 'POST') {
          return sendJSON(res, 200, await namedSave(id, body.tag))
        }
        if (action === 'branch' && method === 'POST') {
          return sendJSON(res, 201, await branch(id, body.name ?? 'Untitled', body.fromSnapshot))
        }
        if (action === 'restore' && method === 'POST') {
          return sendJSON(res, 200, await restore(id, body.snapshot))
        }
        if (action === 'history' && method === 'GET') {
          return sendJSON(res, 200, { history: await listHistory(id) })
        }
      }

      return sendJSON(res, 404, { error: 'not found' })
    } catch (err) {
      const e = err as NodeJS.ErrnoException
      const status = e?.code === 'ENOENT' ? 404 : 500
      if (status === 500) console.error('[canvases]', e)
      sendJSON(res, status, { error: e?.message ?? 'server error', code: e?.code })
      void next
    }
  }
}

async function listCanvases() {
  try {
    const entries = await fs.readdir(CANVASES_DIR, { withFileTypes: true })
    const results: Array<Pick<CanvasMeta, 'id' | 'name' | 'createdAt' | 'parentId'>> = []
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      try {
        const meta = await readJSON<CanvasMeta>(join(CANVASES_DIR, entry.name, 'meta.json'))
        results.push({
          id: meta.id,
          name: meta.name,
          createdAt: meta.createdAt,
          parentId: meta.parentId,
        })
      } catch {
        // skip malformed
      }
    }
    results.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return results
  } catch {
    return []
  }
}

async function createCanvas(name: string): Promise<CanvasMeta> {
  const id = randomUUID().slice(0, 8)
  const dir = join(CANVASES_DIR, id)
  await ensureDir(join(dir, 'history'))
  const meta: CanvasMeta = {
    id,
    name,
    createdAt: new Date().toISOString(),
    tags: [],
  }
  await writeJSON(join(dir, 'meta.json'), meta)
  await writeJSON(join(dir, 'canvas.json'), null)
  await commitPaths(ROOT, [`canvases/${id}`], `canvas(${id}): init "${name}"`).catch(() => {})
  return meta
}

async function readCanvas(id: string) {
  const dir = join(CANVASES_DIR, id)
  const meta = await readJSON<CanvasMeta>(join(dir, 'meta.json'))
  let document: unknown = null
  try {
    document = await readJSON(join(dir, 'canvas.json'))
  } catch {
    document = null
  }
  return { meta, document }
}

async function autosave(id: string, document: unknown) {
  const dir = join(CANVASES_DIR, id)
  await writeJSON(join(dir, 'canvas.json'), document)
}

async function namedSave(id: string, tag?: string) {
  const dir = join(CANVASES_DIR, id)
  const metaPath = join(dir, 'meta.json')
  const canvasPath = join(dir, 'canvas.json')
  const meta = await readJSON<CanvasMeta>(metaPath)
  const iso = new Date().toISOString().replace(/[:.]/g, '-')
  const snapshotName = tag ? `${iso}-${tag}` : iso
  const snapshotPath = join(dir, 'history', `${snapshotName}.json`)
  await fs.copyFile(canvasPath, snapshotPath)
  meta.tags.push({
    name: tag ?? iso,
    snapshot: snapshotName,
    at: new Date().toISOString(),
  })
  await writeJSON(metaPath, meta)
  await commitPaths(ROOT, [`canvases/${id}`], `save(${id}): ${tag ?? iso}`).catch(() => {})
  return { snapshot: snapshotName, meta }
}

async function branch(parentId: string, name: string, fromSnapshot?: string) {
  const parentDir = join(CANVASES_DIR, parentId)
  await readJSON<CanvasMeta>(join(parentDir, 'meta.json'))
  const sourceFile = fromSnapshot
    ? join(parentDir, 'history', `${fromSnapshot}.json`)
    : join(parentDir, 'canvas.json')
  const childId = randomUUID().slice(0, 8)
  const childDir = join(CANVASES_DIR, childId)
  await ensureDir(join(childDir, 'history'))
  const childMeta: CanvasMeta = {
    id: childId,
    name,
    createdAt: new Date().toISOString(),
    parentId,
    parentSnapshot: fromSnapshot,
    tags: [],
  }
  await writeJSON(join(childDir, 'meta.json'), childMeta)
  await fs.copyFile(sourceFile, join(childDir, 'canvas.json'))
  await commitPaths(
    ROOT,
    [`canvases/${childId}`],
    `branch(${childId}): from ${parentId}${fromSnapshot ? `@${fromSnapshot}` : ''}`,
  ).catch(() => {})
  return childMeta
}

async function restore(id: string, snapshot: string) {
  const dir = join(CANVASES_DIR, id)
  const src = join(dir, 'history', `${snapshot}.json`)
  await fs.copyFile(src, join(dir, 'canvas.json'))
  await commitPaths(ROOT, [`canvases/${id}`], `restore(${id}): ${snapshot}`).catch(() => {})
  return { restored: snapshot }
}

async function listHistory(id: string) {
  const dir = join(CANVASES_DIR, id, 'history')
  try {
    const files = await fs.readdir(dir)
    return files
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/, ''))
      .sort()
      .reverse()
  } catch {
    return []
  }
}

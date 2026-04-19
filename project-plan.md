# Science Canvas — live-authored tldraw lab

## Context

`science-canvas` is currently an empty repo. The user wants a single-developer infinite-canvas app built on the tldraw SDK where Claude Code is a first-class collaborator: Claude edits the object library on disk, Vite HMR pushes those edits into the running tab without a page reload, and Claude then inserts shape instances via the tldraw MCP `exec` tool. Around that core loop the app needs (a) a live object catalog that reflects whatever is in the library, (b) a canvas library where individual canvases live as git-tracked JSON with branchable history and in-app tags, and (c) smooth UI for moving between canvas / sidebar catalog / full-page catalog (ESC cycles down one level).

The motivating use case: the user says "add a DFT matrix visualization, movable/resizable, with a selector for size N." Claude creates the shape file, it hot-loads, the catalog shows it, Claude drops one on the canvas.

## Stack

- **Build tool**: Vite + React + TypeScript — cleanest HMR story for tldraw's React components.
- **Canvas**: `tldraw` SDK (custom `ShapeUtil` classes).
- **Styling**: Tailwind (Vite plugin).
- **Backend**: Vite plugin `configureServer` exposing `/api/*` routes — single process, no separate Node server. `simple-git` for commits/tags.
- **Validation**: `zod` for shape `paramSchema` and server request bodies.

## Build phases

Each phase is independently runnable so failures surface in isolation. Do not start the next phase before the previous one is verified.

- **Phase 0 — HMR spike (throwaway).** Minimum `<Tldraw>` + one custom shape + registry via `import.meta.glob`. Validate that adding a *new* shape folder makes its type insertable (not just the catalog tile — actually call `editor.createShape({ type: newType, ... })` from the browser console). If swapping the `shapeUtils` array on a mounted editor doesn't register new types cleanly, adopt the **remount strategy** (see Live-update flow). Also confirm how the MCP `exec` tool reaches the editor — don't ship `window.__editor` until you know it's needed.
- **Phase 1 — Registry + DFT example.** Keep it minimal: `App.tsx`, `Canvas.tsx`, `shapes/registry.ts`, `shapes/dft-matrix/*`. No catalog UI yet. Verify HMR end-to-end via MCP `exec`.
- **Phase 2 — Sidebar catalog + ParamForm + drag-drop insert.** Add `catalog/Sidebar.tsx`, `catalog/ShapeCard.tsx` (icon + name only — no live previews), `catalog/ParamForm.tsx`, and wire sidebar→canvas insertion via `registerExternalContentHandler` + HTML5 DnD.
- **Phase 3 — ESC levels + full-page catalog.** Add `catalog/FullPage.tsx` and level state with local ESC handlers on the portal roots.
- **Phase 4 — Canvas library + versioning.** Add the Vite server plugin, `/api/canvases/*` routes, `LibraryPanel`, `SaveDialog`. This is the heaviest phase; don't begin until Phases 1–3 are solid.

## Project layout (final shape — build up to it over phases)

```
science-canvas/
├── canvases/                         # git-tracked canvas library (Phase 4)
│   └── <canvas-id>/
│       ├── meta.json                 # { id, name, parentId, parentSnapshot, createdAt, tags: [{name, snapshotId, commit?}] }
│       ├── canvas.json               # current TLStoreSnapshot.document (continuously autosaved)
│       └── history/<iso>-<tag?>.json # named saves only
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── App.tsx                   # top-level; owns level state (0/1/2)
│   │   └── Canvas.tsx                # wraps <Tldraw shapeUtils={registry} key={registryVersion}>
│   ├── shapes/
│   │   ├── registry.ts               # import.meta.glob('./*/index.ts', { eager: true }) → { utils, metas, version }
│   │   ├── _types.ts                 # ShapeMeta interface
│   │   └── <shape-id>/
│   │       ├── index.ts              # exports { util, meta }
│   │       ├── util.tsx              # ShapeUtil class + component + indicator
│   │       └── params.ts             # zod paramSchema
│   ├── catalog/                      # Phases 2–3
│   │   ├── Sidebar.tsx               # level-1 panel; draggable tiles
│   │   ├── FullPage.tsx              # level-2 overlay
│   │   ├── ShapeCard.tsx             # draggable tile (icon + name for Phase 2; previews later)
│   │   └── ParamForm.tsx             # zod → form controls
│   ├── library/                      # Phase 4
│   │   ├── LibraryPanel.tsx
│   │   ├── SaveDialog.tsx
│   │   └── useCanvasLibrary.ts
│   ├── shape-panel/
│   │   └── SelectedShapePanel.tsx
│   └── server/                       # Phase 4 (Vite plugin, dev-only backend)
│       ├── plugin.ts                 # configureServer({ middlewares })
│       ├── routes/canvases.ts
│       └── git.ts                    # simple-git wrappers
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## Live-update flow (the core loop)

1. **Claude edits** or creates `src/shapes/<new-shape>/util.tsx` + `index.ts`.
2. **`registry.ts`** uses `import.meta.glob('./*/index.ts', { eager: true })` and exports `{ utils, metas, version }`, where `version` increments whenever the glob's keyset changes (detected by hashing sorted module keys). Adding a folder invalidates the glob; Vite fires HMR on `registry.ts` and its importers.
3. **Canvas remounts on registry keyset change.** `<Tldraw key={registryVersion} shapeUtils={utils} persistenceKey="science-canvas">` — the `key` forces a remount when a new shape type is *added or removed*, which is the case where tldraw needs to re-bind new types. Edits to an *existing* shape's component hot-swap without remounting via React Fast Refresh (no key change). `persistenceKey` restores shapes instantly on remount; camera/selection are lost on remount, which is acceptable for the dev loop.
4. **Catalog auto-updates** — the same registry feeds `Sidebar.tsx` / `FullPage.tsx`, so tiles appear as soon as the module graph updates.
5. **Claude inserts the shape** via the tldraw MCP `exec` tool, which injects `editor` into the eval scope — e.g. `editor.createShape({ type: 'dft-matrix', x: 200, y: 200, props: { n: 8 } })`. No `window.__editor` is needed unless Phase 0 shows otherwise.
6. **Props-shape changes**: if Claude changes the props *shape* (not just component rendering), a hard refresh is acceptable in the dev loop. Persisted canvas.json is restored via `persistenceKey`. Formal tldraw migrations are out of scope for v1.

## Shape meta contract

Every shape folder exports:

```ts
// src/shapes/_types.ts
export interface ShapeMeta<Schema extends z.ZodObject<any>> {
  id: string                // matches ShapeUtil.type
  name: string
  description: string
  icon?: React.ReactNode     // rendered in catalog + sidebar tile
  defaultProps: z.infer<Schema>
  paramSchema: Schema        // drives ParamForm generation
  category?: string          // for catalog grouping
}
```

`ParamForm.tsx` maps zod types → form controls (number → `<input type=number>`, enum → `<select>`, etc.). The same component renders in the catalog drag tooltip and in `SelectedShapePanel` when the shape is selected.

## Catalog → canvas insertion (drag-and-drop)

Sidebar tiles are HTML5-draggable elements. On `dragstart` they set a custom MIME type with the shape id + default props (JSON). On the tldraw side, register an external content handler during `onMount`:

```ts
editor.registerExternalContentHandler('text', ({ point, text }) => { ... })
// or a custom type — tldraw supports user-defined content via the same API
```

Canonical pattern: the **Drag and drop tray** example on tldraw.dev. This gives drop-point placement (not origin-relative) for free and matches the SDK's content-insertion pipeline. Wrap the resulting `createShape` call in `editor.markHistoryStoppingPoint()` so each drop is a clean undo boundary.

## Canvas library + versioning

**File-backed; `meta.json` is the source of truth; git commits are the audit log.**

- **Autosave model**: the server continuously writes `canvas.json` on debounced store changes (via `editor.sideEffects` or `store.listen`). There is no "unsaved state" concept. Named saves are explicit user actions that additionally write a timestamped file into `history/` and append to `meta.json.tags`.
- `POST /api/canvases` → new canvas folder; initial `meta.json` + empty `canvas.json`; one commit.
- `POST /api/canvases/:id/save` body `{ tag?: string }` → copies `canvas.json` → `history/<iso>-<tag?>.json`, appends a tag entry to `meta.json.tags`, commits with message `save(:id): <tag or iso>`. Git tags are optional decoration and can be omitted to keep the ref namespace clean.
- `POST /api/canvases/:id/branch` body `{ fromSnapshot }` → new canvas folder with fresh id; copies the chosen snapshot into its `canvas.json`; sets `meta.parentId` + `meta.parentSnapshot`; initial commit. Parent history is *not* copied — branches start clean with a parent pointer for traceability.
- `POST /api/canvases/:id/restore` body `{ snapshot }` → server-side copies `history/<snapshot>.json` → `canvas.json` and commits; client calls `loadSnapshot(editor.store, { document })`. Because autosave is continuous, the *current* state is already persisted at the prior commit — no prompt needed.
- `GET /api/canvases` / `GET /api/canvases/:id/history` → drives `LibraryPanel`. `meta.json.tags` is the primary index; git is queried only for the audit log view.

**Data / code isolation**: `canvases/` lives in the same repo but is committed only by the server plugin, and `src/` is committed only by the user / Claude. Consider an orphan branch or nested repo for `canvases/` if the merged history becomes noisy — defer until it's actually a problem.

**tldraw pages for free**: within a single canvas, tldraw's built-in pages give you multi-page variants without extra work. The canvas-library abstraction sits *above* pages (versioned, branchable); pages are *within* a canvas.

**Session split**: `document` half of `getSnapshot(editor.store)` lives in server files; `session` (camera, selection) stays in the browser via tldraw's `persistenceKey` — per the SDK docs this is the intended split.

## Three-level UI state (ESC cycles down)

- `level: 0 | 1 | 2` in `App.tsx` (single source of truth).
- Level 0 = canvas only. Level 1 = canvas + left sidebar catalog. Level 2 = full-page catalog overlay.
- Sidebar library icon toggles 0 ↔ 1. Expand icon in the sidebar header goes 1 → 2. Collapse icon in the full page goes 2 → 1. Selecting a shape in either view decrements the level (catalog closes back to canvas / sidebar).
- **ESC handling is local, not global.** Each overlay root (sidebar container at level 1, full-page container at level 2) owns its own `onKeyDown`. At level 0 we don't intercept at all, so tldraw's built-in ESC handling runs untouched. This avoids the fragile "stop propagation on window" ordering problem.

## DFT matrix example (to prove the loop)

`src/shapes/dft-matrix/`:

- `params.ts`: `z.object({ n: z.number().int().min(2).max(64).default(8), w: z.number().default(240), h: z.number().default(240) })`
- `util.tsx`: `ShapeUtil<DftShape>` with `canResize = true`, `isAspectRatioLocked = true`. `component()` renders a `<HTMLContainer>` with an SVG grid: for each cell (k,j) color by `Re(exp(-2πi·kj/N))`. Geometry = `Rectangle2d({ width: w, height: h, isFilled: true })`.
- `index.ts`: exports `{ util: DftShapeUtil, meta: { id: 'dft-matrix', name: 'DFT Matrix', paramSchema, defaultProps: { n: 8, w: 240, h: 240 }, ... } }`.

Once this exists, the verification story is: ask Claude to scaffold it → see it in the sidebar within ~1s → Claude inserts one via MCP `exec` → resize it, change N in the SelectedShapePanel, save canvas, branch canvas.

## tldraw SDK surface to lean on

- **`ShapeUtil`, `Rectangle2d`, `HTMLContainer`** — custom shape primitives.
- **`getSnapshot` / `loadSnapshot`** — canvas serialization.
- **`persistenceKey`** — automatic IndexedDB + cross-tab sync; restores instantly on remount.
- **`registerExternalContentHandler`** — canonical drag-and-drop insertion path; gives drop-point placement for free.
- **`editor.sideEffects`** — cleaner than raw store listeners for autosave on change.
- **`markHistoryStoppingPoint`** — undo boundaries around programmatic insertions.
- **Pages** — built-in multi-page support within each canvas.
- **MCP tldraw server**: `exec` for Claude-driven insertion, `get_canvas_state` for inspection, `save_checkpoint` / `read_checkpoint` as pre-flight safety net before destructive operations.
- **`simple-git`** for commits/tags; **`zod`** for schemas.

## Open risks to validate in Phase 0

1. **Does `shapeUtils` rebind on prop change, or do we need the `key` remount?** Build the smallest possible repro: two shape folders, add a third at runtime, confirm `editor.createShape({ type: 'third' })` succeeds. If not, use the `key={registryVersion}` remount.
2. **How does MCP `exec` reach the editor?** The MCP instructions say `editor` is injected into the eval scope — confirm before adding any `window.__editor` glue. Skip the glue unless a concrete need appears.
3. **Does `registerExternalContentHandler` handle custom MIME types, or must we hijack `'text'`?** Check the Drag and drop tray example's implementation during Phase 2.

## Verification

1. `npm install && npm run dev` — app loads at localhost, empty canvas, sidebar icon visible.
2. **Live-update loop**: from a separate Claude Code conversation, ask "add a DFT matrix shape with size selector N." Confirm (a) `src/shapes/dft-matrix/` is created, (b) the browser tab shows no full reload for existing-shape edits, (c) the sidebar catalog gains the new tile within ~1s, (d) Claude's MCP `exec` insertion lands a shape on the canvas, (e) selecting it shows the N control in `SelectedShapePanel`, (f) changing N re-renders the SVG without remounting the shape.
3. **ESC levels**: open sidebar (1), expand to full page (2), press ESC → back to sidebar, ESC again → canvas only, ESC again → no-op (tldraw handles it).
4. **Canvas library**:
   - Save with tag `baseline` → `canvases/<id>/history/<iso>-baseline.json` exists; `git log` shows the commit.
   - Branch from `baseline` → new canvas folder created with `parentId` set; switching to it shows the baseline state; further edits stay in the new canvas's history only.
   - Restore an older snapshot in the current canvas → canvas reverts; a subsequent save produces a fresh commit on top.
5. **HMR sanity**: edit `dft-matrix/util.tsx` (e.g. change color map) → on-canvas shape re-renders without losing position or N.
6. **Fresh clone test**: `rm -rf node_modules && npm ci && npm run dev` — cold start works end to end.

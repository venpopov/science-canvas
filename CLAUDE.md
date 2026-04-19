# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A single-developer infinite-canvas lab built on tldraw where shapes live as code in `src/shapes/<id>/` and canvases live as JSON under `canvases/<id>/`. Claude edits the shape library on disk; Vite HMR pushes changes into the running tab; the tldraw MCP `exec` tool inserts shape instances programmatically. See `project-plan.md` for the full architecture and `§Progress` there for phase status — all four phases are scaffolded.

Dev loop: `npm install && npm run dev` (Vite + React + TS + tldraw v4). Typecheck: `npm run typecheck`. No test framework.

## Where things live

- `src/shapes/registry.ts` — `import.meta.glob('./*/index.ts', { eager: true })` → `{ utils, metas, version }`. Each shape folder exports `{ util, meta }` from its `index.ts`.
- `src/shapes/<id>/` — one folder per shape: `util.tsx` (ShapeUtil + component), `params.ts` (zod schema), `index.ts` (re-exports). `dft-matrix` is the reference example.
- `src/shapes/_types.ts` — `ShapeMeta<Schema>` interface, the contract every shape's `meta` must satisfy.
- `src/app/App.tsx` — owns level state (0/1/2), editor ref, current-canvas data, `window`-capture ESC handler, 404 healing glue.
- `src/app/Canvas.tsx` — wraps `<Tldraw>`; owns drag-drop handlers, autosave debounce, initial-snapshot loading.
- `src/catalog/` — sidebar (level 1), full-page overlay (level 2), draggable tiles, param form.
- `src/library/` — `useCanvasLibrary` hook + `LibraryPanel` + `SaveDialog`. All `/api/canvases/*` calls live here.
- `src/shape-panel/SelectedShapePanel.tsx` — zod-driven form for editing the selected shape's props.
- `src/server/` — **dev-only backend** loaded by the Vite plugin. `plugin.ts` registers `server.middlewares.use('/api/canvases', canvasRoutes())`. `routes/canvases.ts` is the request handler. `git.ts` wraps `simple-git`. Nothing in `src/server/` is imported by client code.
- `canvases/<id>/` — written **only** by server routes. `meta.json` (id, name, parentId, tags[]), `canvas.json` (continuously autosaved `TLStoreSnapshot`), `history/<iso>-<tag?>.json` (named saves).

## Load-bearing invariants — don't quietly revise these

- **Registry is the HMR seam.** `registry.version` is a hash of sorted module keys. `<Tldraw key={`${registry.version}-${canvasId}`}>` remounts when shape types are added/removed *or* the canvas switches. Editing an existing shape's `component()` hot-swaps without a key change.
- **Per-canvas `persistenceKey`** = `science-canvas-${canvasId}`. Each canvas gets its own IndexedDB slot for session state (camera, selection). Document state (shapes) is server-backed; `onMount` calls `editor.loadSnapshot({ document })` with the server's document.
- **Zod schema drives three surfaces** per shape: default props, catalog drag payload, `SelectedShapePanel` form. `ParamForm.tsx` dispatches on runtime value type — it doesn't introspect zod internals.
- **Drag-drop uses native HTML5 DnD** on a wrapper `div`, *not* `registerExternalContentHandler`. `TLExternalContent` is a closed union. MIME: `application/x-science-canvas-shape`. Always wrap `editor.createShape` in `editor.markHistoryStoppingPoint()`.
- **ESC is a `window` capture-phase handler** in `App.tsx` that no-ops at level 0. Local-on-overlay handlers fail when focus is on the canvas.
- **Autosave is continuous, named saves are explicit.** Client debounces store changes and POSTs to `/autosave` (server writes `canvas.json`, no commit). `/save` additionally copies to `history/<iso>-<tag>.json`, appends to `meta.json.tags`, and commits via `simple-git`. There is no "unsaved" state.
- **`meta.json.tags` is the source of truth** for canvas tags. Git tags are not used (optional decoration was considered and rejected).
- **MCP `exec` gets `editor` injected into the eval scope.** Don't add `window.__editor` — it isn't needed.

## Adding a new shape

1. Create `src/shapes/<kebab-id>/params.ts` — export a zod `paramSchema`.
2. Create `src/shapes/<kebab-id>/util.tsx` — declare `type MyShape = TLBaseShape<'<kebab-id>', Props>`, augment `TLGlobalShapePropsMap` via `declare module '@tldraw/tlschema'`, extend `ShapeUtil<MyShape>`, set `static override type`, `static override props` (tldraw `T.*` validators, not zod), implement `getDefaultProps`, `getGeometry`, `component`, `indicator`. Use `resizeBox` in `onResize` for box-like shapes.
3. Create `src/shapes/<kebab-id>/index.ts` — `export const util = MyShapeUtil; export const meta: ShapeMeta<typeof paramSchema> = { ... }`.
4. Save. Vite HMR invalidates the glob; the `<Tldraw key>` changes; the new type is registered.

The tldraw shape props need both the tldraw validator (`T.number`) *and* the zod schema — they serve different consumers (tldraw store validation vs. UI form rendering). Small duplication, deliberate.

## Directory ownership

- `src/` — human + Claude. Normal git workflow.
- `canvases/` — server plugin only. Don't hand-edit; the heal effect in `useCanvasLibrary` assumes server-managed lifecycle.

## Conventions learned in the repo

- **New hooks go at the *end* of a custom-hook body**, never the middle. Shifting earlier indices trips React's HMR hook-order check and forces a hard reload. Found when inserting a heal effect into `useCanvasLibrary`.
- **Server routes return 404 for `ENOENT`**, 500 + `console.error` for anything else. Client `ApiError` carries `status`; `App.tsx` catches `404` from `load`/`autosave`/`save` and triggers `library.refresh()` so the heal effect can re-select.

## Open risks still to validate

- **Live HMR test**: add a new shape folder while the dev server is running; confirm `editor.createShape({ type: newType })` works after the `key`-driven remount. The defensive remount is in place, but a real-browser walkthrough is still outstanding.
- **Git noise**: every named save/branch/restore becomes a commit in the main repo. If it starts to dominate `git log`, the plan's escape hatch is an orphan `canvases` branch or nested repo. Not urgent.

## Reference

- `project-plan.md` — full architecture, verification checklist, and progress log.
- tldraw SDK docs: tldraw.dev. The tldraw MCP server's `search` tool queries the Editor API spec directly — prefer it over web fetches when looking up method signatures.

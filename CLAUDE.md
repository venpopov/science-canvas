# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repo status

Phases 0–4 scaffolded and partially verified in the browser. Stack (Vite + React + TS + tldraw v4), shape registry + DFT matrix, sidebar + full-page catalog, drag-drop insertion, selected-shape param editor, and the Vite-plugin canvas library (autosave + named saves + branch + restore via `simple-git`) are all wired and work end-to-end via curl + initial UI testing. First live round surfaced and fixed: stale-`currentId` handling (server 404 + client heal effect) and an HMR hook-order pitfall. See `project-plan.md` §Progress for the current phase table and what's still pending (the big one is the live HMR-add-a-new-shape test).

Dev loop: `npm install && npm run dev`. Typecheck: `npm run typecheck`. No test framework.

## Phased build — do not leap ahead

The plan is explicitly staged. Each phase must be runnable and verified before the next starts.

- **Phase 0** — throwaway HMR spike to answer the open risks below.
- **Phase 1** — `registry.ts` + `dft-matrix` shape + `<Tldraw>`. No catalog UI, no server.
- **Phase 2** — Sidebar catalog, `ParamForm`, drag-drop insertion via `registerExternalContentHandler`.
- **Phase 3** — ESC levels + full-page catalog overlay.
- **Phase 4** — Vite-plugin backend (`/api/canvases/*`), `LibraryPanel`, save/branch/restore.

If asked to build "the app," start at Phase 0 and stop at each phase boundary for verification.

## Load-bearing architectural invariants

These are the decisions that hold the design together. Don't quietly revise them — if one turns out wrong, flag it.

- **Shape registry is the HMR seam.** `src/shapes/registry.ts` uses `import.meta.glob('./*/index.ts', { eager: true })` and exports `{ utils, metas, version }`. `version` increments when the module keyset changes.
- **Remount on shape-set change.** `<Tldraw key={registryVersion} shapeUtils={utils} persistenceKey="science-canvas">`. Adding/removing a shape type forces a remount; editing an existing shape's `component()` hot-swaps without a key change. `persistenceKey` restores shapes on remount — camera/selection loss on remount is acceptable.
- **MCP `exec` is the insertion path.** The tldraw MCP server injects `editor` into the eval scope. Do not add `window.__editor` unless Phase 0 proves it's needed.
- **Zod schema drives three surfaces.** One `paramSchema` per shape feeds (a) default props, (b) the catalog drag tooltip, (c) `SelectedShapePanel`. `ParamForm.tsx` is the single renderer.
- **Catalog → canvas insertion uses native HTML5 DnD on a wrapper `div`**, *not* `registerExternalContentHandler` — `TLExternalContent` is a closed union with no custom-type slot. Custom MIME: `application/x-science-canvas-shape`. Wrap `createShape` in `editor.markHistoryStoppingPoint()` for clean undo.
- **`meta.json` is the source of truth for canvas tags; git tags are optional decoration.** Don't dual-write with git tags as primary — they drift.
- **Autosave is continuous; named saves are explicit.** Server debounces store changes to `canvas.json`; `save` endpoint additionally copies to `history/<iso>-<tag>.json` and appends to `meta.json.tags`. There is no "unsaved state" concept.
- **ESC uses a `window` capture-phase handler** in `App.tsx` that no-ops at level 0. An earlier draft had local-on-overlay handlers; we switched because focus state is unreliable (user clicks the canvas, then ESC — sidebar has no focus).
- **Document / session split.** `document` half of `getSnapshot(editor.store)` → server files. `session` (camera, selection) → browser via `persistenceKey`.

## Directory ownership (Phase 4+)

- `src/` — edited by the user or Claude directly. Commits come from normal git workflow.
- `canvases/` — written **only** by the server plugin's `/api/canvases/*` handlers. Never hand-edit. If merged history between code and canvas data becomes noisy, the plan allows moving `canvases/` to an orphan branch or nested repo.

## Phase 0 risks — status

1. **`shapeUtils` rebind behavior** — handled defensively with `key={registry.version}` on `<Tldraw>`. Live test (add a new shape folder while dev server runs, call `editor.createShape({ type: newType })`) is **still outstanding**. If you're touching the registry, run that test.
2. **MCP `exec` editor access** — resolved. The tldraw MCP server injects `editor` into the eval scope. No `window.__editor` glue shipped.
3. **Custom MIME types via `registerExternalContentHandler`** — resolved: `TLExternalContent` is a closed union. We use native HTML5 DnD on a wrapper `div` instead.

## Conventions worth remembering

- **Add new hooks at the *end* of a custom-hook body**, not the middle. Changing earlier indices breaks HMR's hook-order check; the user has to hard-reload to recover. Learned the hard way when inserting a heal effect into `useCanvasLibrary`.
- **Server routes return 404 for `ENOENT`**, 500 + console.error for anything else. Client `ApiError` carries the status so callers can branch.

## Reference

- Full architecture, file layout, verification steps: `project-plan.md`.
- tldraw SDK docs: tldraw.dev. The MCP tldraw server's `search` tool queries the Editor API spec directly — prefer it over web fetches when looking up method signatures.

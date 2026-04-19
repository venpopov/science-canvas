import { simpleGit, type SimpleGit } from 'simple-git'

let cached: SimpleGit | null = null

function git(cwd: string): SimpleGit {
  if (!cached) cached = simpleGit({ baseDir: cwd })
  return cached
}

export async function commitPaths(
  cwd: string,
  paths: string[],
  message: string,
): Promise<void> {
  const g = git(cwd)
  await g.add(paths)
  try {
    await g.commit(message, paths)
  } catch (err) {
    // Swallow "nothing to commit" errors silently; anything else rethrow.
    const msg = (err as Error)?.message ?? ''
    if (!/nothing to commit|no changes added/i.test(msg)) throw err
  }
}

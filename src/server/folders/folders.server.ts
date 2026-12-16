import { mkdir, readdir, realpath, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { inspectPiResources } from '../pi/pi.server'
import { database } from '../db/db.server'

function folder(path: string) {
  return { path, name: basename(path) || path }
}

async function directoryPath(path: string) {
  if (!isAbsolute(path) || path.includes('\0')) throw new Error('Expected an absolute folder path.')
  const canonical = await realpath(path)
  if (!(await stat(canonical)).isDirectory()) throw new Error('Expected a folder.')
  return canonical
}

export function listFolders() {
  return database().prepare('SELECT path FROM folders ORDER BY path').all()
    .map(({ path }) => folder(String(path)))
}

export async function registerFolder(path: string) {
  const canonical = await directoryPath(path)
  database().prepare('INSERT OR IGNORE INTO folders (path) VALUES (?)').run(canonical)
  return folder(canonical)
}

export async function browseFolder(path = homedir()) {
  const canonical = await directoryPath(path)
  const entries = await readdir(canonical, { withFileTypes: true })
  return {
    path: canonical,
    parentPath: dirname(canonical) === canonical ? null : dirname(canonical),
    entries: entries.filter((entry) => entry.isDirectory())
      .map((entry) => folder(join(canonical, entry.name)))
      .sort((left, right) => left.name.localeCompare(right.name)),
  }
}

export async function createFolder(parentPath: string, name: string) {
  if (!name.trim() || name === '.' || name === '..' || /[\\/\\\\\0]/.test(name)) {
    throw new Error('Enter a single folder name.')
  }
  const parent = await directoryPath(parentPath)
  const path = join(parent, name)
  await mkdir(path)
  return folder(path)
}

export async function requireRegisteredFolder(path: string) {
  if (!database().prepare('SELECT 1 FROM folders WHERE path = ?').get(path)) {
    throw new Error('Select a registered folder.')
  }
  const canonical = await directoryPath(path)
  if (canonical !== path) throw new Error('The registered folder now points somewhere else.')
  return canonical
}


export async function inspectAgentSettings(folderPath?: string) {
  return inspectPiResources(folderPath === undefined ? undefined : await requireRegisteredFolder(folderPath))
}

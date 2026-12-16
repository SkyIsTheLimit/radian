import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import createFolders from './migrations/001-create-folders.sql?raw'

let db: DatabaseSync | undefined
const migrations = [createFolders]

export function database() {
  if (db) return db
  const directory = join(homedir(), '.radian')
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const connection = new DatabaseSync(join(directory, 'db.sqlite'))

  try {
    connection.exec('BEGIN IMMEDIATE')
    const version = Number(connection.prepare('PRAGMA user_version').get()?.user_version)
    if (version > migrations.length) throw new Error('This Radian database needs a newer version of Radian.')
    for (const migration of migrations.slice(version)) connection.exec(migration)
    connection.exec(`PRAGMA user_version = ${migrations.length}`)
    connection.exec('COMMIT')
  } catch (error) {
    connection.close()
    throw error
  }

  db = connection
  return connection
}

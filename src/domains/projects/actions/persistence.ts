import { emptyStore } from "../model/types"
import type {
  InstructionFile,
  InstructionName,
  Project,
  ProjectTrustDefault,
  QuietStartup,
  Settings,
  SteeringMode,
  Store,
  TrustMap,
} from "../model/types"

export const STORAGE_KEY = "radian.projects.v1"

export const UNREADABLE_STORE = "Could not read the saved working context. Radian has not overwritten it."

export const UNSAVED_STORE =
  "Could not save the working context in this browser. Your change is still on screen, but a reload will lose it."

export type KeyValueStore = {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function loadStore(storage: KeyValueStore): { ok: true; store: Store } | { ok: false; error: string } {
  let raw: string | null
  try {
    raw = storage.getItem(STORAGE_KEY)
  } catch {
    return { ok: false, error: UNREADABLE_STORE }
  }
  if (raw === null || raw === "") return { ok: true, store: emptyStore() }
  try {
    const store = parseStore(JSON.parse(raw))
    if (!store) return { ok: false, error: UNREADABLE_STORE }
    return { ok: true, store }
  } catch {
    return { ok: false, error: UNREADABLE_STORE }
  }
}

export function saveStore(storage: KeyValueStore, store: Store): string | null {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, store }))
    return null
  } catch {
    return UNSAVED_STORE
  }
}

export function mergeStore(base: Store, stored: Store, next: Store): Store {
  const projects = mergeById(base.projects, stored.projects, next.projects, sameProject)
  const ids = new Set(projects.map((project) => project.id))
  return {
    projects,
    selectedProjectId: mergeSelected(base.selectedProjectId, stored.selectedProjectId, next.selectedProjectId, ids),
    globalSettings: mergeSettings(base.globalSettings, stored.globalSettings, next.globalSettings),
    projectSettings: mergeProjectSettings(base.projectSettings, stored.projectSettings, next.projectSettings, ids),
    instructions: mergeById(base.instructions, stored.instructions, next.instructions, sameInstruction).filter(
      (file) => file.scope === "user" || (file.projectId !== undefined && ids.has(file.projectId)),
    ),
    trust: mergeTrust(base.trust, stored.trust, next.trust),
  }
}

function parseStore(value: unknown): Store | null {
  if (!isRecord(value) || value.version !== 1) return null
  const store = value.store
  if (!isRecord(store)) return null
  const projects = parseProjects(store.projects)
  const instructions = parseInstructions(store.instructions)
  const globalSettings = parseSettings(store.globalSettings)
  const projectSettings = parseProjectSettings(store.projectSettings)
  const trust = parseTrust(store.trust)
  if (!projects || !instructions || !globalSettings || !projectSettings || !trust) return null
  if (typeof store.selectedProjectId !== "string" && store.selectedProjectId !== null) return null
  const selected = projects.some((project) => project.id === store.selectedProjectId)
    ? store.selectedProjectId
    : null
  return {
    projects,
    selectedProjectId: selected,
    globalSettings,
    projectSettings,
    instructions,
    trust,
  }
}

function parseProjects(value: unknown): Project[] | null {
  if (!Array.isArray(value)) return null
  const projects: Project[] = []
  for (const item of value) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.name !== "string") return null
    if (typeof item.directory !== "string") return null
    projects.push({ id: item.id, name: item.name, directory: item.directory })
  }
  return projects
}

function parseInstructions(value: unknown): InstructionFile[] | null {
  if (!Array.isArray(value)) return null
  const files: InstructionFile[] = []
  for (const item of value) {
    const file = parseInstruction(item)
    if (!file) return null
    files.push(file)
  }
  return files
}

function parseInstruction(value: unknown): InstructionFile | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== "string" || typeof value.directory !== "string" || typeof value.content !== "string") {
    return null
  }
  if (value.scope !== "user" && value.scope !== "project") return null
  if (!isInstructionName(value.name)) return null
  if (value.projectId !== undefined && typeof value.projectId !== "string") return null
  return {
    id: value.id,
    scope: value.scope,
    projectId: value.projectId,
    directory: value.directory,
    name: value.name,
    content: value.content,
  }
}

function parseProjectSettings(value: unknown): Record<string, Settings> | null {
  if (!isRecord(value)) return null
  const settings: Record<string, Settings> = {}
  for (const [key, entry] of Object.entries(value)) {
    const parsed = parseSettings(entry)
    if (!parsed) return null
    settings[key] = parsed
  }
  return settings
}

function parseSettings(value: unknown): Settings | null {
  if (!isRecord(value)) return null
  const settings: Settings = {}
  if (!takeText(value, "theme", settings)) return null
  if (!takeText(value, "shellPath", settings)) return null
  if (!takeQuiet(value.quietStartup, settings)) return null
  if (!takeMode(value.steeringMode, "steeringMode", settings)) return null
  if (!takeMode(value.followUpMode, "followUpMode", settings)) return null
  if (!takeBool(value.enableSkillCommands, "enableSkillCommands", settings)) return null
  if (!takeTrust(value.defaultProjectTrust, settings)) return null
  if (!takeCompaction(value.compaction, settings)) return null
  if (!takeRetry(value.retry, settings)) return null
  if (!takeList(value, "packages", settings)) return null
  if (!takeList(value, "extensions", settings)) return null
  if (!takeList(value, "skills", settings)) return null
  if (!takeList(value, "prompts", settings)) return null
  if (!takeList(value, "themes", settings)) return null
  return settings
}

function parseTrust(value: unknown): TrustMap | null {
  if (!isRecord(value)) return null
  const trust: TrustMap = {}
  for (const [key, entry] of Object.entries(value)) {
    if (entry !== true && entry !== false && entry !== null) return null
    trust[key] = entry
  }
  return trust
}

function takeText(source: Record<string, unknown>, key: "theme" | "shellPath", settings: Settings): boolean {
  const value = source[key]
  if (value === undefined) return true
  if (typeof value !== "string") return false
  settings[key] = value
  return true
}

function takeQuiet(value: unknown, settings: Settings): boolean {
  if (value === undefined) return true
  if (value !== true && value !== false && value !== "header") return false
  settings.quietStartup = value as QuietStartup
  return true
}

function takeMode(value: unknown, key: "steeringMode" | "followUpMode", settings: Settings): boolean {
  if (value === undefined) return true
  if (value !== "all" && value !== "one-at-a-time") return false
  settings[key] = value as SteeringMode
  return true
}

function takeBool(value: unknown, key: "enableSkillCommands", settings: Settings): boolean {
  if (value === undefined) return true
  if (typeof value !== "boolean") return false
  settings[key] = value
  return true
}

function takeTrust(value: unknown, settings: Settings): boolean {
  if (value === undefined) return true
  if (value !== "ask" && value !== "always" && value !== "never") return false
  settings.defaultProjectTrust = value as ProjectTrustDefault
  return true
}

function takeCompaction(value: unknown, settings: Settings): boolean {
  if (value === undefined) return true
  if (!isRecord(value)) return false
  const compaction: NonNullable<Settings["compaction"]> = {}
  if (!takeNestedBool(value.enabled, (enabled) => (compaction.enabled = enabled))) return false
  if (!takeNestedNumber(value.reserveTokens, (reserve) => (compaction.reserveTokens = reserve))) return false
  if (!takeNestedNumber(value.keepRecentTokens, (recent) => (compaction.keepRecentTokens = recent))) return false
  settings.compaction = compaction
  return true
}

function takeRetry(value: unknown, settings: Settings): boolean {
  if (value === undefined) return true
  if (!isRecord(value)) return false
  const retry: NonNullable<Settings["retry"]> = {}
  if (!takeNestedBool(value.enabled, (enabled) => (retry.enabled = enabled))) return false
  if (!takeNestedNumber(value.maxRetries, (retries) => (retry.maxRetries = retries))) return false
  settings.retry = retry
  return true
}

function takeList(
  source: Record<string, unknown>,
  key: "packages" | "extensions" | "skills" | "prompts" | "themes",
  settings: Settings,
): boolean {
  const value = source[key]
  if (value === undefined) return true
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) return false
  settings[key] = value
  return true
}

function takeNestedBool(value: unknown, write: (value: boolean) => void): boolean {
  if (value === undefined) return true
  if (typeof value !== "boolean") return false
  write(value)
  return true
}

function takeNestedNumber(value: unknown, write: (value: number) => void): boolean {
  if (value === undefined) return true
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) return false
  write(value)
  return true
}

function isInstructionName(value: unknown): value is InstructionName {
  return (
    value === "AGENTS.override.md" ||
    value === "AGENTS.md" ||
    value === "CLAUDE.md" ||
    value === "SYSTEM.md" ||
    value === "APPEND_SYSTEM.md"
  )
}

function mergeById<T extends { id: string }>(
  base: T[],
  stored: T[],
  next: T[],
  same: (left: T, right: T) => boolean,
): T[] {
  const baseById = new Map(base.map((item) => [item.id, item]))
  const nextById = new Map(next.map((item) => [item.id, item]))
  const seen = new Set<string>()
  const result: T[] = []
  for (const item of stored) {
    const previous = baseById.get(item.id)
    const written = nextById.get(item.id)
    if (previous && !written) continue
    seen.add(item.id)
    result.push(previous && written && !same(previous, written) ? written : item)
  }
  for (const item of next) {
    if (seen.has(item.id)) continue
    const previous = baseById.get(item.id)
    if (!previous || !same(previous, item)) result.push(item)
  }
  return result
}

function mergeSelected(
  base: string | null,
  stored: string | null,
  next: string | null,
  ids: Set<string>,
): string | null {
  const chosen = next !== base ? next : stored
  if (chosen && ids.has(chosen)) return chosen
  if (stored && ids.has(stored)) return stored
  return next && ids.has(next) ? next : null
}

function mergeProjectSettings(
  base: Record<string, Settings>,
  stored: Record<string, Settings>,
  next: Record<string, Settings>,
  ids: Set<string>,
): Record<string, Settings> {
  const settings: Record<string, Settings> = {}
  for (const id of new Set([...Object.keys(base), ...Object.keys(stored), ...Object.keys(next)])) {
    if (!ids.has(id) || (id in base && !(id in next))) continue
    const merged = mergeSettings(base[id] ?? {}, stored[id] ?? {}, next[id] ?? {})
    if (Object.keys(merged).length > 0) settings[id] = merged
  }
  return settings
}

function mergeSettings(base: Settings, stored: Settings, next: Settings): Settings {
  const settings: Settings = {}
  assignScalar(settings, "theme", base.theme, stored.theme, next.theme)
  assignScalar(settings, "quietStartup", base.quietStartup, stored.quietStartup, next.quietStartup)
  assignScalar(settings, "steeringMode", base.steeringMode, stored.steeringMode, next.steeringMode)
  assignScalar(settings, "followUpMode", base.followUpMode, stored.followUpMode, next.followUpMode)
  assignScalar(settings, "shellPath", base.shellPath, stored.shellPath, next.shellPath)
  assignScalar(settings, "defaultProjectTrust", base.defaultProjectTrust, stored.defaultProjectTrust, next.defaultProjectTrust)
  assignScalar(settings, "enableSkillCommands", base.enableSkillCommands, stored.enableSkillCommands, next.enableSkillCommands)
  assignList(settings, "packages", base.packages, stored.packages, next.packages)
  assignList(settings, "extensions", base.extensions, stored.extensions, next.extensions)
  assignList(settings, "skills", base.skills, stored.skills, next.skills)
  assignList(settings, "prompts", base.prompts, stored.prompts, next.prompts)
  assignList(settings, "themes", base.themes, stored.themes, next.themes)
  const compaction = mergeCompaction(base.compaction, stored.compaction, next.compaction)
  if (compaction) settings.compaction = compaction
  const retry = mergeRetry(base.retry, stored.retry, next.retry)
  if (retry) settings.retry = retry
  return settings
}

function assignScalar<K extends "theme" | "quietStartup" | "steeringMode" | "followUpMode" | "shellPath" | "defaultProjectTrust" | "enableSkillCommands">(
  settings: Settings,
  key: K,
  base: Settings[K],
  stored: Settings[K],
  next: Settings[K],
): void {
  const value = sameValue(next, base) ? stored : next
  if (value !== undefined) settings[key] = value
}

function assignList(
  settings: Settings,
  key: "packages" | "extensions" | "skills" | "prompts" | "themes",
  base: string[] | undefined,
  stored: string[] | undefined,
  next: string[] | undefined,
): void {
  const lines = mergeList(base ?? [], stored ?? [], next ?? [])
  if (lines.length > 0) settings[key] = lines
}

function mergeList(base: string[], stored: string[], next: string[]): string[] {
  const baseLines = linesOf(base)
  const storedLines = linesOf(stored)
  const nextLines = linesOf(next)
  const baseSet = new Set(baseLines)
  const nextSet = new Set(nextLines)
  const kept = storedLines.filter((item) => !(baseSet.has(item) && !nextSet.has(item)))
  const seen = new Set(kept)
  for (const item of nextLines) {
    if (baseSet.has(item) || seen.has(item)) continue
    kept.push(item)
    seen.add(item)
  }
  const writerTouched = !sameLines(nextLines, baseLines) || endsBlank(next) !== endsBlank(base)
  return (writerTouched ? endsBlank(next) : endsBlank(stored)) ? [...kept, ""] : kept
}

function linesOf(items: string[]): string[] {
  return items.filter((item) => item !== "")
}

function endsBlank(items: string[]): boolean {
  return items.at(-1) === ""
}

function sameLines(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index])
}

function mergeCompaction(
  base: Settings["compaction"],
  stored: Settings["compaction"],
  next: Settings["compaction"],
): Settings["compaction"] | undefined {
  const enabled = sameValue(next?.enabled, base?.enabled) ? stored?.enabled : next?.enabled
  const reserveTokens = sameValue(next?.reserveTokens, base?.reserveTokens) ? stored?.reserveTokens : next?.reserveTokens
  const keepRecentTokens = sameValue(next?.keepRecentTokens, base?.keepRecentTokens)
    ? stored?.keepRecentTokens
    : next?.keepRecentTokens
  if (enabled === undefined && reserveTokens === undefined && keepRecentTokens === undefined) return undefined
  return { enabled, reserveTokens, keepRecentTokens }
}

function mergeRetry(
  base: Settings["retry"],
  stored: Settings["retry"],
  next: Settings["retry"],
): Settings["retry"] | undefined {
  const enabled = sameValue(next?.enabled, base?.enabled) ? stored?.enabled : next?.enabled
  const maxRetries = sameValue(next?.maxRetries, base?.maxRetries) ? stored?.maxRetries : next?.maxRetries
  if (enabled === undefined && maxRetries === undefined) return undefined
  return { enabled, maxRetries }
}

function mergeTrust(base: TrustMap, stored: TrustMap, next: TrustMap): TrustMap {
  const trust: TrustMap = {}
  for (const key of new Set([...Object.keys(base), ...Object.keys(stored), ...Object.keys(next)])) {
    if (next[key] !== base[key]) {
      if (next[key] !== undefined) trust[key] = next[key]
    } else if (stored[key] !== undefined) {
      trust[key] = stored[key]
    }
  }
  return trust
}

function sameProject(left: Project, right: Project): boolean {
  return left.name === right.name && left.directory === right.directory
}

function sameInstruction(left: InstructionFile, right: InstructionFile): boolean {
  return (
    left.scope === right.scope &&
    left.projectId === right.projectId &&
    left.directory === right.directory &&
    left.name === right.name &&
    left.content === right.content
  )
}

function sameValue(left: unknown, right: unknown): boolean {
  return Object.is(left, right)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

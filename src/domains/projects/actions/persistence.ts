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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

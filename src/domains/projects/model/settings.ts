import type { ListKey, ProjectTrustDefault, QuietStartup, Settings, SteeringMode } from "./types"

const LIST_KEYS: ListKey[] = ["packages", "extensions", "skills", "prompts", "themes"]

const STEERING: SteeringMode[] = ["all", "one-at-a-time"]

const TRUST_DEFAULTS: ProjectTrustDefault[] = ["ask", "always", "never"]

export type PrecedenceSource = "default" | "global" | "project" | "combined"

export type PrecedenceRow = {
  id: string
  label: string
  globalDisplay: string
  projectDisplay: string
  effectiveDisplay: string
  source: PrecedenceSource
  blocked: boolean
}

type ScalarSpec = {
  id: string
  label: string
  read: (settings: Settings) => string | undefined
  fallback: string
  globalOnly?: boolean
}

const SCALAR_SPECS: ScalarSpec[] = [
  { id: "theme", label: "Theme", read: (settings) => settings.theme, fallback: "system" },
  {
    id: "quietStartup",
    label: "Startup listing",
    read: (settings) => displayQuiet(settings.quietStartup),
    fallback: "Show startup",
  },
  {
    id: "steeringMode",
    label: "Steering",
    read: (settings) => settings.steeringMode,
    fallback: "one-at-a-time",
  },
  {
    id: "followUpMode",
    label: "Follow-up",
    read: (settings) => settings.followUpMode,
    fallback: "one-at-a-time",
  },
  {
    id: "compaction.enabled",
    label: "Compaction",
    read: (settings) => displayBool(settings.compaction?.enabled),
    fallback: "On",
  },
  {
    id: "compaction.reserveTokens",
    label: "Compaction reserve",
    read: (settings) => displayNumber(settings.compaction?.reserveTokens),
    fallback: "16384",
  },
  {
    id: "compaction.keepRecentTokens",
    label: "Tokens kept recent",
    read: (settings) => displayNumber(settings.compaction?.keepRecentTokens),
    fallback: "20000",
  },
  {
    id: "retry.enabled",
    label: "Retry",
    read: (settings) => displayBool(settings.retry?.enabled),
    fallback: "On",
  },
  {
    id: "retry.maxRetries",
    label: "Max retries",
    read: (settings) => displayNumber(settings.retry?.maxRetries),
    fallback: "3",
  },
  {
    id: "shellPath",
    label: "Shell",
    read: (settings) => settings.shellPath,
    fallback: "Platform default",
  },
  {
    id: "enableSkillCommands",
    label: "Skill commands",
    read: (settings) => displayBool(settings.enableSkillCommands),
    fallback: "On",
  },
  {
    id: "defaultProjectTrust",
    label: "Trust fallback",
    read: (settings) => settings.defaultProjectTrust,
    fallback: "ask",
    globalOnly: true,
  },
]

const LIST_LABELS: Record<ListKey, string> = {
  packages: "Packages",
  extensions: "Extensions",
  skills: "Skills",
  prompts: "Prompts",
  themes: "Themes",
}

export function globalTrustDefault(settings: Settings): ProjectTrustDefault {
  return settings.defaultProjectTrust ?? "ask"
}

export function sanitizeSettings(
  input: Settings,
  scope: "global" | "project",
): { ok: true; settings: Settings } | { ok: false; error: string } {
  if (scope === "project" && input.defaultProjectTrust !== undefined) {
    return { ok: false, error: "defaultProjectTrust can only be set in user settings." }
  }
  const settings: Settings = {}
  const theme = cleanText(input.theme)
  if (theme) settings.theme = theme
  const quiet = input.quietStartup
  if (quiet !== undefined) settings.quietStartup = quiet
  const steering = input.steeringMode
  if (steering) settings.steeringMode = steering
  const followUp = input.followUpMode
  if (followUp) settings.followUpMode = followUp
  const shell = cleanText(input.shellPath)
  if (shell) settings.shellPath = shell
  if (input.enableSkillCommands !== undefined) settings.enableSkillCommands = input.enableSkillCommands
  if (scope === "global" && input.defaultProjectTrust) settings.defaultProjectTrust = input.defaultProjectTrust
  const compaction = cleanCompaction(input.compaction)
  if (compaction) settings.compaction = compaction
  const retry = cleanRetry(input.retry)
  if (retry) settings.retry = retry
  for (const key of LIST_KEYS) {
    const list = cleanList(input[key])
    if (list) settings[key] = list
  }
  const invalid = invalidChoice(settings)
  if (invalid) return { ok: false, error: invalid }
  return { ok: true, settings }
}

export function precedenceRows(
  global: Settings,
  project: Settings | undefined,
  applyProject: boolean,
  hasProject: boolean,
): PrecedenceRow[] {
  const scalars = SCALAR_SPECS.map((spec) => scalarRow(spec, global, project, applyProject, hasProject))
  const lists = LIST_KEYS.map((key) => listRow(key, global, project, applyProject, hasProject))
  return [...scalars, ...lists]
}

export function readList(settings: Settings, key: ListKey): string[] {
  return settings[key] ?? []
}

export function combinedList(
  global: Settings,
  project: Settings | undefined,
  applyProject: boolean,
  key: ListKey,
): string[] {
  const base = readList(global, key)
  if (!applyProject || !project) return base
  const extra = readList(project, key).filter((item) => !base.includes(item))
  return [...base, ...extra]
}

function scalarRow(
  spec: ScalarSpec,
  global: Settings,
  project: Settings | undefined,
  applyProject: boolean,
  hasProject: boolean,
): PrecedenceRow {
  const globalValue = spec.read(global)
  const projectValue = spec.globalOnly || !project ? undefined : spec.read(project)
  const projectWins = !spec.globalOnly && applyProject && projectValue !== undefined
  const blocked = Boolean(hasProject && !spec.globalOnly && !applyProject && projectValue !== undefined)
  return {
    id: spec.id,
    label: spec.label,
    globalDisplay: globalValue ?? "Not set",
    projectDisplay: projectCell(spec, hasProject, projectValue),
    effectiveDisplay: projectWins ? projectValue : (globalValue ?? spec.fallback),
    source: projectWins ? "project" : globalValue !== undefined ? "global" : "default",
    blocked,
  }
}

function listRow(
  key: ListKey,
  global: Settings,
  project: Settings | undefined,
  applyProject: boolean,
  hasProject: boolean,
): PrecedenceRow {
  const globalList = readList(global, key)
  const projectList = project ? readList(project, key) : []
  const effective = combinedList(global, project, applyProject, key)
  const projectContributes = applyProject && projectList.length > 0
  const blocked = hasProject && !applyProject && projectList.length > 0
  return {
    id: key,
    label: LIST_LABELS[key],
    globalDisplay: displayList(globalList),
    projectDisplay: hasProject ? displayList(projectList) : "No project",
    effectiveDisplay: displayList(effective),
    source: listSource(globalList, projectContributes),
    blocked,
  }
}

function listSource(globalList: string[], projectContributes: boolean): PrecedenceSource {
  if (projectContributes && globalList.length > 0) return "combined"
  if (projectContributes) return "project"
  if (globalList.length > 0) return "global"
  return "default"
}

function projectCell(spec: ScalarSpec, hasProject: boolean, projectValue: string | undefined): string {
  if (spec.globalOnly) return "User setting only"
  if (!hasProject) return "No project"
  return projectValue ?? "Not set"
}

function displayQuiet(value: QuietStartup | undefined): string | undefined {
  if (value === undefined) return undefined
  if (value === true) return "Quiet"
  if (value === "header") return "Header only"
  return "Show startup"
}

function displayBool(value: boolean | undefined): string | undefined {
  if (value === undefined) return undefined
  return value ? "On" : "Off"
}

function displayNumber(value: number | undefined): string | undefined {
  if (value === undefined) return undefined
  return String(value)
}

function displayList(values: string[]): string {
  if (values.length === 0) return "None"
  return values.join(", ")
}

function cleanText(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function cleanList(value: string[] | undefined): string[] | undefined {
  if (!value || value.length === 0) return undefined
  return value
}

function cleanCompaction(value: Settings["compaction"]): Settings["compaction"] | undefined {
  if (!value) return undefined
  const next: NonNullable<Settings["compaction"]> = {}
  if (value.enabled !== undefined) next.enabled = value.enabled
  if (value.reserveTokens !== undefined) next.reserveTokens = value.reserveTokens
  if (value.keepRecentTokens !== undefined) next.keepRecentTokens = value.keepRecentTokens
  return Object.keys(next).length > 0 ? next : undefined
}

function cleanRetry(value: Settings["retry"]): Settings["retry"] | undefined {
  if (!value) return undefined
  const next: NonNullable<Settings["retry"]> = {}
  if (value.enabled !== undefined) next.enabled = value.enabled
  if (value.maxRetries !== undefined) next.maxRetries = value.maxRetries
  return Object.keys(next).length > 0 ? next : undefined
}

function invalidChoice(settings: Settings): string | null {
  if (settings.steeringMode && !STEERING.includes(settings.steeringMode)) return "Steering mode is not a Pi value."
  if (settings.followUpMode && !STEERING.includes(settings.followUpMode)) return "Follow-up mode is not a Pi value."
  if (settings.defaultProjectTrust && !TRUST_DEFAULTS.includes(settings.defaultProjectTrust)) {
    return "Trust fallback must be ask, always, or never."
  }
  return invalidNumber(settings)
}

function invalidNumber(settings: Settings): string | null {
  const values = [
    ["Compaction reserve", settings.compaction?.reserveTokens],
    ["Tokens kept recent", settings.compaction?.keepRecentTokens],
    ["Max retries", settings.retry?.maxRetries],
  ] as const
  for (const [label, value] of values) {
    if (value !== undefined && !isWhole(value)) return `${label} must be a whole number that is zero or greater.`
  }
  return null
}

function isWhole(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0
}

import type { ProjectTrustDefault, QuietStartup, Settings, SteeringMode } from "./types"

export type Choice = "inherit" | "true" | "false"

export type SettingsForm = {
  theme: string
  quietStartup: "inherit" | "false" | "header" | "true"
  steeringMode: "inherit" | SteeringMode
  followUpMode: "inherit" | SteeringMode
  compactionEnabled: Choice
  reserveTokens: string
  keepRecentTokens: string
  retryEnabled: Choice
  maxRetries: string
  shellPath: string
  enableSkillCommands: Choice
  defaultProjectTrust: "inherit" | ProjectTrustDefault
  packages: string
  extensions: string
  skills: string
  prompts: string
  themes: string
}

export function settingsToForm(settings: Settings): SettingsForm {
  return {
    theme: settings.theme ?? "",
    quietStartup: quietToForm(settings.quietStartup),
    steeringMode: settings.steeringMode ?? "inherit",
    followUpMode: settings.followUpMode ?? "inherit",
    compactionEnabled: boolToForm(settings.compaction?.enabled),
    reserveTokens: numberToForm(settings.compaction?.reserveTokens),
    keepRecentTokens: numberToForm(settings.compaction?.keepRecentTokens),
    retryEnabled: boolToForm(settings.retry?.enabled),
    maxRetries: numberToForm(settings.retry?.maxRetries),
    shellPath: settings.shellPath ?? "",
    enableSkillCommands: boolToForm(settings.enableSkillCommands),
    defaultProjectTrust: settings.defaultProjectTrust ?? "inherit",
    packages: listToForm(settings.packages),
    extensions: listToForm(settings.extensions),
    skills: listToForm(settings.skills),
    prompts: listToForm(settings.prompts),
    themes: listToForm(settings.themes),
  }
}

export function formToSettings(form: SettingsForm): { ok: true; settings: Settings } | { ok: false; error: string } {
  const reserve = readNumber(form.reserveTokens, "Compaction reserve")
  if (!reserve.ok) return reserve
  const recent = readNumber(form.keepRecentTokens, "Tokens kept recent")
  if (!recent.ok) return recent
  const retries = readNumber(form.maxRetries, "Max retries")
  if (!retries.ok) return retries
  const settings: Settings = {}
  assignText(settings, "theme", form.theme)
  assignText(settings, "shellPath", form.shellPath)
  const quiet = readQuiet(form.quietStartup)
  if (quiet !== undefined) settings.quietStartup = quiet
  if (form.steeringMode !== "inherit") settings.steeringMode = form.steeringMode
  if (form.followUpMode !== "inherit") settings.followUpMode = form.followUpMode
  const compaction = compactionFrom(readBool(form.compactionEnabled), reserve.value, recent.value)
  if (compaction) settings.compaction = compaction
  const retry = retryFrom(readBool(form.retryEnabled), retries.value)
  if (retry) settings.retry = retry
  const skills = readBool(form.enableSkillCommands)
  if (skills !== undefined) settings.enableSkillCommands = skills
  if (form.defaultProjectTrust !== "inherit") settings.defaultProjectTrust = form.defaultProjectTrust
  assignLines(settings, "packages", form.packages)
  assignLines(settings, "extensions", form.extensions)
  assignLines(settings, "skills", form.skills)
  assignLines(settings, "prompts", form.prompts)
  assignLines(settings, "themes", form.themes)
  return { ok: true, settings }
}

function quietToForm(value: QuietStartup | undefined): SettingsForm["quietStartup"] {
  if (value === true) return "true"
  if (value === false) return "false"
  if (value === "header") return "header"
  return "inherit"
}

function boolToForm(value: boolean | undefined): Choice {
  if (value === true) return "true"
  if (value === false) return "false"
  return "inherit"
}

function numberToForm(value: number | undefined): string {
  return value === undefined ? "" : String(value)
}

function listToForm(value: string[] | undefined): string {
  const lines = value?.filter((line) => line !== "") ?? []
  if (lines.length === 0) return ""
  return value?.at(-1) === "" ? `${lines.join("\n")}\n` : lines.join("\n")
}

function readNumber(value: string, label: string): { ok: true; value?: number } | { ok: false; error: string } {
  const trimmed = value.trim()
  if (trimmed === "") return { ok: true }
  if (!/^\d+$/.test(trimmed)) return { ok: false, error: `${label} must be a whole number that is zero or greater.` }
  const parsed = Number(trimmed)
  if (!Number.isSafeInteger(parsed)) return { ok: false, error: `${label} is too large.` }
  return { ok: true, value: parsed }
}

function readQuiet(value: SettingsForm["quietStartup"]): QuietStartup | undefined {
  if (value === "true") return true
  if (value === "false") return false
  if (value === "header") return "header"
  return undefined
}

function readBool(value: Choice): boolean | undefined {
  if (value === "true") return true
  if (value === "false") return false
  return undefined
}

function assignText(settings: Settings, key: "theme" | "shellPath", value: string): void {
  const trimmed = value.trim()
  if (trimmed) settings[key] = trimmed
}

function assignLines(
  settings: Settings,
  key: "packages" | "extensions" | "skills" | "prompts" | "themes",
  value: string,
): void {
  const lines = value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
  if (lines.length === 0) return
  settings[key] = value.endsWith("\n") ? [...lines, ""] : lines
}

function compactionFrom(
  enabled: boolean | undefined,
  reserveTokens: number | undefined,
  keepRecentTokens: number | undefined,
): Settings["compaction"] | undefined {
  if (enabled === undefined && reserveTokens === undefined && keepRecentTokens === undefined) return undefined
  return { enabled, reserveTokens, keepRecentTokens }
}

function retryFrom(enabled: boolean | undefined, maxRetries: number | undefined): Settings["retry"] | undefined {
  if (enabled === undefined && maxRetries === undefined) return undefined
  return { enabled, maxRetries }
}

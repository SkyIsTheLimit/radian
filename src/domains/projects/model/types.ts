export const AGENT_DIRECTORY = "~/.pi/agent"

export const CONTEXT_FILENAMES = ["AGENTS.override.md", "AGENTS.md", "CLAUDE.md"] as const

export const SYSTEM_FILENAMES = ["SYSTEM.md", "APPEND_SYSTEM.md"] as const

export const INSTRUCTION_NAMES = [...CONTEXT_FILENAMES, ...SYSTEM_FILENAMES] as const

export type ContextFilename = (typeof CONTEXT_FILENAMES)[number]

export type InstructionName = (typeof INSTRUCTION_NAMES)[number]

export type SteeringMode = "all" | "one-at-a-time"

export type QuietStartup = boolean | "header"

export type ProjectTrustDefault = "ask" | "always" | "never"

export type ListKey = "packages" | "extensions" | "skills" | "prompts" | "themes"

export type Settings = {
  theme?: string
  quietStartup?: QuietStartup
  steeringMode?: SteeringMode
  followUpMode?: SteeringMode
  compaction?: {
    enabled?: boolean
    reserveTokens?: number
    keepRecentTokens?: number
  }
  retry?: {
    enabled?: boolean
    maxRetries?: number
  }
  shellPath?: string
  defaultProjectTrust?: ProjectTrustDefault
  enableSkillCommands?: boolean
  packages?: string[]
  extensions?: string[]
  skills?: string[]
  prompts?: string[]
  themes?: string[]
}

export type Project = {
  id: string
  name: string
  directory: string
}

export type InstructionScope = "user" | "project"

export type InstructionFile = {
  id: string
  scope: InstructionScope
  projectId?: string
  directory: string
  name: InstructionName
  content: string
}

export type InstructionInput = {
  id?: string
  scope: InstructionScope
  projectId?: string
  directory: string
  name: InstructionName
  content: string
}

export type TrustMap = Record<string, boolean | null>

export type Store = {
  projects: Project[]
  selectedProjectId: string | null
  globalSettings: Settings
  projectSettings: Record<string, Settings>
  instructions: InstructionFile[]
  trust: TrustMap
}

export type MutationResult = {
  store: Store
  error: string | null
}

export function emptyStore(): Store {
  return {
    projects: [],
    selectedProjectId: null,
    globalSettings: {},
    projectSettings: {},
    instructions: [],
    trust: {},
  }
}

import { AGENT_DIRECTORY, CONTEXT_FILENAMES, SYSTEM_FILENAMES } from "./types"
import { ancestorsInclusive, isAncestorOrSelf, projectPiDirectory } from "./paths"
import type { ContextFilename, InstructionFile, InstructionInput, InstructionName, Project, Store } from "./types"

export type InstructionHit = {
  file: InstructionFile
  status: "loaded" | "replaced" | "skipped"
  reason: string
}

export function validateInstruction(
  store: Store,
  input: InstructionInput,
): { ok: true } | { ok: false; error: string } {
  if (!isInstructionName(input.name)) return { ok: false, error: "Choose an instruction file Pi actually loads." }
  const directoryError = directoryErrorFor(store, input)
  if (directoryError) return { ok: false, error: directoryError }
  const duplicate = store.instructions.find(
    (file) => file.id !== input.id && file.directory === input.directory && file.name === input.name,
  )
  if (duplicate) return { ok: false, error: "That file already exists in this directory." }
  if (input.id && !store.instructions.some((file) => file.id === input.id)) {
    return { ok: false, error: "That instruction file is no longer there." }
  }
  return { ok: true }
}

export function resolveInstructions(
  instructions: InstructionFile[],
  project: Project,
  trusted: boolean,
): InstructionHit[] {
  const context = contextHits(instructions, project)
  const system = systemHits(instructions, project, trusted, "SYSTEM.md", "system prompt")
  const append = systemHits(instructions, project, trusted, "APPEND_SYSTEM.md", "appended system prompt")
  return [...context, ...system, ...append]
}

function directoryErrorFor(store: Store, input: InstructionInput): string | null {
  if (input.scope === "user") return userDirectoryError(input)
  return projectDirectoryError(store, input)
}

function userDirectoryError(input: InstructionInput): string | null {
  if (input.directory !== AGENT_DIRECTORY) {
    return "User instruction files live in ~/.pi/agent."
  }
  return null
}

function projectDirectoryError(store: Store, input: InstructionInput): string | null {
  const project = store.projects.find((item) => item.id === input.projectId)
  if (!project) return "Select a project before saving a project instruction file."
  if (isSystemName(input.name)) {
    const expected = projectPiDirectory(project.directory)
    if (input.directory !== expected) return `System files for this project live in ${expected}.`
    return null
  }
  if (!isAncestorOrSelf(input.directory, project.directory)) {
    return "Project context files must live in the project directory or a parent."
  }
  return null
}

function contextHits(instructions: InstructionFile[], project: Project): InstructionHit[] {
  const directories = [
    AGENT_DIRECTORY,
    ...ancestorsInclusive(project.directory).filter((item) => item !== AGENT_DIRECTORY),
  ]
  return directories.flatMap((directory) => hitsForDirectory(instructions, directory))
}

function hitsForDirectory(instructions: InstructionFile[], directory: string): InstructionHit[] {
  const files = instructions.filter(
    (file) => file.directory === directory && isContextName(file.name),
  )
  const winner = CONTEXT_FILENAMES.map((name) => files.find((file) => file.name === name)).find(Boolean)
  if (!winner) return []
  return files.map((file) => contextHit(file, winner))
}

function contextHit(file: InstructionFile, winner: InstructionFile): InstructionHit {
  if (file.id === winner.id) {
    return { file, status: "loaded", reason: "First matching context file in this directory." }
  }
  return {
    file,
    status: "replaced",
    reason: `${winner.name} replaces ${file.name} in the same directory only.`,
  }
}

function systemHits(
  instructions: InstructionFile[],
  project: Project,
  trusted: boolean,
  name: "SYSTEM.md" | "APPEND_SYSTEM.md",
  label: string,
): InstructionHit[] {
  const user = instructions.find((file) => file.directory === AGENT_DIRECTORY && file.name === name)
  const projectDirectory = projectPiDirectory(project.directory)
  const projectFile = instructions.find((file) => file.directory === projectDirectory && file.name === name)
  return [userHit(user, projectFile, trusted, label), projectHit(projectFile, trusted, label)].filter(
    (hit): hit is InstructionHit => hit !== null,
  )
}

function userHit(
  file: InstructionFile | undefined,
  projectFile: InstructionFile | undefined,
  trusted: boolean,
  label: string,
): InstructionHit | null {
  if (!file) return null
  if (trusted && projectFile) {
    return { file, status: "replaced", reason: `The trusted project ${label} replaces the user file.` }
  }
  return { file, status: "loaded", reason: `User ${label}.` }
}

function projectHit(
  file: InstructionFile | undefined,
  trusted: boolean,
  label: string,
): InstructionHit | null {
  if (!file) return null
  if (!trusted) {
    return { file, status: "skipped", reason: `Pi skips the project ${label} until the folder is trusted.` }
  }
  return { file, status: "loaded", reason: `Trusted project ${label} replaces the user file.` }
}

function isInstructionName(name: string): name is InstructionName {
  return CONTEXT_FILENAMES.includes(name as ContextFilename) || SYSTEM_FILENAMES.includes(name as "SYSTEM.md")
}

function isContextName(name: InstructionName): name is ContextFilename {
  return CONTEXT_FILENAMES.includes(name as ContextFilename)
}

function isSystemName(name: InstructionName): boolean {
  return SYSTEM_FILENAMES.includes(name as "SYSTEM.md")
}

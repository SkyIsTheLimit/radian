import { validateInstruction } from "./instructions"
import { basename, normalizeDirectory, parentDirectory, withoutKey } from "./paths"
import { sanitizeSettings } from "./settings"
import { emptyStore } from "./types"
import type { InstructionInput, MutationResult, Project, Settings, Store } from "./types"

export function addProject(
  store: Store,
  input: { name: string; directory: string },
  id?: string,
): MutationResult {
  const directory = normalizeDirectory(input.directory)
  if (!directory) {
    return { store, error: "Enter an absolute directory, like /home/ada/radian or ~/src/radian." }
  }
  if (store.projects.some((project) => project.directory === directory)) {
    return { store, error: "That working directory is already a project." }
  }
  const name = input.name.trim() || basename(directory)
  const project: Project = { id: id ?? createId(), name, directory }
  return {
    store: { ...store, projects: [...store.projects, project], selectedProjectId: project.id },
    error: null,
  }
}

export function selectProject(store: Store, id: string): MutationResult {
  if (!store.projects.some((project) => project.id === id)) {
    return { store, error: "That project is no longer in the list." }
  }
  return { store: { ...store, selectedProjectId: id }, error: null }
}

export function removeProject(store: Store, id: string): MutationResult {
  if (!store.projects.some((project) => project.id === id)) {
    return { store, error: "That project is no longer in the list." }
  }
  const projects = store.projects.filter((project) => project.id !== id)
  const selectedProjectId = store.selectedProjectId === id ? null : store.selectedProjectId
  return {
    store: {
      ...store,
      projects,
      selectedProjectId,
      projectSettings: withoutKey(store.projectSettings, id),
      instructions: store.instructions.filter((file) => file.projectId !== id),
    },
    error: null,
  }
}

export function saveGlobalSettings(store: Store, input: Settings): MutationResult {
  const parsed = sanitizeSettings(input, "global")
  if (!parsed.ok) return { store, error: parsed.error }
  return { store: { ...store, globalSettings: parsed.settings }, error: null }
}

export function saveProjectSettings(store: Store, projectId: string, input: Settings): MutationResult {
  if (!store.projects.some((project) => project.id === projectId)) {
    return { store, error: "Select a project before saving project settings." }
  }
  const parsed = sanitizeSettings(input, "project")
  if (!parsed.ok) return { store, error: parsed.error }
  return {
    store: { ...store, projectSettings: { ...store.projectSettings, [projectId]: parsed.settings } },
    error: null,
  }
}

export function clearProjectSettings(store: Store, projectId: string): MutationResult {
  if (!store.projects.some((project) => project.id === projectId)) {
    return { store, error: "Select a project before clearing project settings." }
  }
  return { store: { ...store, projectSettings: withoutKey(store.projectSettings, projectId) }, error: null }
}

export function saveInstruction(store: Store, input: InstructionInput, id?: string): MutationResult {
  const directory = normalizeDirectory(input.directory)
  if (!directory) return { store, error: "Enter an absolute directory for the instruction file." }
  const nextInput = { ...input, directory }
  const valid = validateInstruction(store, nextInput)
  if (!valid.ok) return { store, error: valid.error }
  const file = {
    id: input.id ?? id ?? createId(),
    scope: input.scope,
    projectId: input.scope === "project" ? input.projectId : undefined,
    directory,
    name: input.name,
    content: input.content,
  }
  const instructions = input.id
    ? store.instructions.map((item) => (item.id === input.id ? file : item))
    : [...store.instructions, file]
  return { store: { ...store, instructions }, error: null }
}

export function removeInstruction(store: Store, id: string): MutationResult {
  if (!store.instructions.some((file) => file.id === id)) {
    return { store, error: "That instruction file is no longer there." }
  }
  return { store: { ...store, instructions: store.instructions.filter((file) => file.id !== id) }, error: null }
}

export function setTrust(store: Store, directory: string, trusted: boolean): MutationResult {
  const normalized = normalizeDirectory(directory)
  if (!normalized) return { store, error: "Enter an absolute directory." }
  return { store: { ...store, trust: { ...store.trust, [normalized]: trusted } }, error: null }
}

export function trustParent(store: Store, directory: string): MutationResult {
  const normalized = normalizeDirectory(directory)
  if (!normalized) return { store, error: "Enter an absolute directory." }
  const parent = parentDirectory(normalized)
  if (!parent) return { store, error: "This directory has no parent to trust." }
  const withParent = { ...store.trust, [parent]: true }
  return { store: { ...store, trust: withoutKey(withParent, normalized) }, error: null }
}

export function forgetTrust(store: Store, directory: string): MutationResult {
  const normalized = normalizeDirectory(directory)
  if (!normalized) return { store, error: "Enter an absolute directory." }
  if (!Object.prototype.hasOwnProperty.call(store.trust, normalized)) {
    return { store, error: "There is no saved decision for that directory." }
  }
  return { store: { ...store, trust: withoutKey(store.trust, normalized) }, error: null }
}

export function freshStore(): Store {
  return emptyStore()
}

function createId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()

  // getRandomValues also works over plain HTTP on the LAN.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6]! & 0x0f) | 0x40
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

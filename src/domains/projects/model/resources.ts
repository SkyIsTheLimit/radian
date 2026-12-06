import { AGENT_DIRECTORY } from "./types"
import { projectPiDirectory } from "./paths"
import { resolveInstructions } from "./instructions"
import { globalTrustDefault, readList } from "./settings"
import { resolveTrust } from "./trust"
import type { InstructionFile, InstructionName, ListKey, Project, Store } from "./types"

export type ResourceStatus = "loaded" | "replaced" | "skipped"

export type LoadedResource = {
  id: string
  kind: "context" | "system" | "append-system" | "skill" | "extension" | "prompt" | "theme" | "package"
  scope: "user" | "project"
  path: string
  status: ResourceStatus
  reason: string
}

const LIST_KIND: Record<ListKey, LoadedResource["kind"]> = {
  packages: "package",
  extensions: "extension",
  skills: "skill",
  prompts: "prompt",
  themes: "theme",
}

export function loadedResources(store: Store, project: Project): LoadedResource[] {
  const resolution = resolveTrust(project.directory, store.trust, globalTrustDefault(store.globalSettings))
  const hits = resolveInstructions(store.instructions, project, resolution.trusted)
  const fromFiles = hits.map((hit) => fileResource(hit.file, hit.status, hit.reason))
  const fromLists = (Object.keys(LIST_KIND) as ListKey[]).flatMap((key) =>
    listResources(store, project, resolution.trusted, key),
  )
  return [...fromFiles, ...fromLists]
}

function fileResource(file: InstructionFile, status: ResourceStatus, reason: string): LoadedResource {
  return {
    id: `${status}:${file.id}`,
    kind: kindFor(file.name),
    scope: file.directory === AGENT_DIRECTORY ? "user" : "project",
    path: `${file.directory}/${file.name}`,
    status,
    reason,
  }
}

function listResources(store: Store, project: Project, trusted: boolean, key: ListKey): LoadedResource[] {
  const user = resourcePaths(readList(store.globalSettings, key)).map((entry) =>
    listResource(entry, "user", project, "loaded", "User resources load for every project.", key),
  )
  const projectSettings = store.projectSettings[project.id]
  const projectEntries = resourcePaths(readList(projectSettings ?? {}, key))
  const status: ResourceStatus = trusted ? "loaded" : "skipped"
  const reason = trusted
    ? "Project resources load because this folder is trusted."
    : "Pi skips project resources until this folder is trusted."
  const projectRows = projectEntries.map((entry) => listResource(entry, "project", project, status, reason, key))
  return [...user, ...projectRows]
}

function listResource(
  entry: string,
  scope: "user" | "project",
  project: Project,
  status: ResourceStatus,
  reason: string,
  key: ListKey,
): LoadedResource {
  const path = resolveEntry(entry, scope, project)
  return {
    id: `${scope}:${key}:${path}`,
    kind: LIST_KIND[key],
    scope,
    path,
    status,
    reason,
  }
}

function resourcePaths(entries: string[]): string[] {
  return entries.flatMap((entry) => {
    if (entry === "" || entry.startsWith("!") || entry.startsWith("-")) return []
    const path = entry.startsWith("+") ? entry.slice(1) : entry
    return path === "" ? [] : [path]
  })
}

function resolveEntry(entry: string, scope: "user" | "project", project: Project): string {
  if (entry.startsWith("/") || entry.startsWith("~")) return entry
  const base = scope === "user" ? AGENT_DIRECTORY : projectPiDirectory(project.directory)
  return `${base}/${entry}`
}

function kindFor(name: InstructionName): LoadedResource["kind"] {
  if (name === "SYSTEM.md") return "system"
  if (name === "APPEND_SYSTEM.md") return "append-system"
  return "context"
}

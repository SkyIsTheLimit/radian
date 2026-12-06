import { useState, useSyncExternalStore, type ReactNode } from "react"
import { loadStore, mergeStore, saveStore, STORAGE_KEY, UNREADABLE_STORE } from "@/domains/projects/actions/persistence"
import {
  addProject,
  clearProjectSettings,
  forgetTrust,
  removeInstruction,
  removeProject,
  saveGlobalSettings,
  saveInstruction,
  saveProjectSettings,
  selectProject,
  setTrust,
  trustParent,
} from "@/domains/projects/model/mutate"
import { globalTrustDefault } from "@/domains/projects/model/settings"
import { AGENT_DIRECTORY, emptyStore, type Store } from "@/domains/projects/model/types"
import { resolveTrust } from "@/domains/projects/model/trust"
import { ProjectsContext, type ProjectsActions, type ProjectsContextValue, type Snapshot } from "./projects-context"

const PAUSED = "Saving is paused until you start fresh. The unreadable copy is still in this browser."
const STORE_EVENT = "radian-projects"
const UNREADABLE_RAW = "\u0000"

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribeStore, readRaw, () => null)
  const [held, setHeld] = useState<Store | null>(null)
  const [error, setError] = useState<string | null>(null)
  const loaded = interpret(raw)
  const snapshot: Snapshot = {
    store: held ?? loaded.store,
    error: loaded.blocked ? loaded.error : error,
    blocked: loaded.blocked,
  }
  return <ProjectsContext value={createValue(snapshot, setHeld, setError)}>{children}</ProjectsContext>
}

function subscribeStore(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(STORE_EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(STORE_EVENT, onChange)
  }
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return UNREADABLE_RAW
  }
}

function interpret(raw: string | null): Snapshot {
  if (raw === UNREADABLE_RAW) return { store: emptyStore(), error: UNREADABLE_STORE, blocked: true }
  const loaded = loadStore({ getItem: () => raw, setItem() {} })
  if (!loaded.ok) return { store: emptyStore(), error: loaded.error, blocked: true }
  return { store: loaded.store, error: null, blocked: false }
}

function createValue(
  snapshot: Snapshot,
  setHeld: (store: Store | null) => void,
  setError: (error: string | null) => void,
): ProjectsContextValue {
  const selectedProject =
    snapshot.store.projects.find((project) => project.id === snapshot.store.selectedProjectId) ?? null
  const trust = selectedProject
    ? resolveTrust(selectedProject.directory, snapshot.store.trust, globalTrustDefault(snapshot.store.globalSettings))
    : null
  return {
    state: snapshot,
    actions: buildActions(snapshot, setHeld, setError),
    meta: { agentDirectory: AGENT_DIRECTORY, selectedProject, trust },
  }
}

function buildActions(
  snapshot: Snapshot,
  setHeld: (store: Store | null) => void,
  setError: (error: string | null) => void,
): ProjectsActions {
  const run = (result: { store: Store; error: string | null }) => {
    if (result.error) return result.error
    return commit(snapshot, setHeld, setError, result.store)
  }
  return {
    addProject: (input) => (snapshot.blocked ? PAUSED : run(addProject(snapshot.store, input))),
    selectProject: (id) => (snapshot.blocked ? PAUSED : run(selectProject(snapshot.store, id))),
    removeProject: (id) => (snapshot.blocked ? PAUSED : run(removeProject(snapshot.store, id))),
    saveGlobalSettings: (settings) => (snapshot.blocked ? PAUSED : run(saveGlobalSettings(snapshot.store, settings))),
    saveProjectSettings: (projectId, settings) =>
      snapshot.blocked ? PAUSED : run(saveProjectSettings(snapshot.store, projectId, settings)),
    clearProjectSettings: (projectId) =>
      snapshot.blocked ? PAUSED : run(clearProjectSettings(snapshot.store, projectId)),
    saveInstruction: (input) => (snapshot.blocked ? PAUSED : run(saveInstruction(snapshot.store, input))),
    removeInstruction: (id) => (snapshot.blocked ? PAUSED : run(removeInstruction(snapshot.store, id))),
    setTrust: (directory, trusted) => (snapshot.blocked ? PAUSED : run(setTrust(snapshot.store, directory, trusted))),
    trustParent: (directory) => (snapshot.blocked ? PAUSED : run(trustParent(snapshot.store, directory))),
    forgetTrust: (directory) => (snapshot.blocked ? PAUSED : run(forgetTrust(snapshot.store, directory))),
    startFresh: () => startFresh(setHeld, setError),
    dismissError: () => setError(null),
  }
}

function commit(
  snapshot: Snapshot,
  setHeld: (store: Store | null) => void,
  setError: (error: string | null) => void,
  next: Store,
): string | null {
  if (snapshot.blocked) return PAUSED
  const loaded = loadStore(localStorage)
  if (!loaded.ok) {
    setError(loaded.error)
    return loaded.error
  }
  const merged = mergeStore(snapshot.store, loaded.store, next)
  const error = saveStore(localStorage, merged)
  if (error) {
    setHeld(next)
    setError(error)
    return error
  }
  setHeld(null)
  setError(null)
  window.dispatchEvent(new Event(STORE_EVENT))
  return null
}

function startFresh(setHeld: (store: Store | null) => void, setError: (error: string | null) => void): string | null {
  const error = saveStore(localStorage, emptyStore())
  if (error) {
    setError(error)
    return error
  }
  setHeld(null)
  setError(null)
  window.dispatchEvent(new Event(STORE_EVENT))
  return null
}

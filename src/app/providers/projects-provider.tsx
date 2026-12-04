import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import { saveStore } from "@/domains/projects/actions/persistence"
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
import { AGENT_DIRECTORY, emptyStore } from "@/domains/projects/model/types"
import { resolveTrust } from "@/domains/projects/model/trust"
import { ProjectsContext, type ProjectsActions, type ProjectsContextValue, type Snapshot } from "./projects-context"

const PAUSED = "Saving is paused until you start fresh. The unreadable copy is still in this browser."

export function ProjectsProvider({
  initial,
  children,
}: {
  initial: Snapshot
  children: ReactNode
}) {
  const [snapshot, setSnapshot] = useState(initial)
  const value = createValue(snapshot, setSnapshot)
  return <ProjectsContext value={value}>{children}</ProjectsContext>
}

function createValue(
  snapshot: Snapshot,
  setSnapshot: Dispatch<SetStateAction<Snapshot>>,
): ProjectsContextValue {
  const selectedProject =
    snapshot.store.projects.find((project) => project.id === snapshot.store.selectedProjectId) ?? null
  const trust = selectedProject
    ? resolveTrust(selectedProject.directory, snapshot.store.trust, globalTrustDefault(snapshot.store.globalSettings))
    : null
  return {
    state: snapshot,
    actions: buildActions(snapshot, setSnapshot),
    meta: { agentDirectory: AGENT_DIRECTORY, selectedProject, trust },
  }
}

function buildActions(snapshot: Snapshot, setSnapshot: Dispatch<SetStateAction<Snapshot>>): ProjectsActions {
  const run = (result: { store: Snapshot["store"]; error: string | null }) => {
    if (result.error) return result.error
    return commit(snapshot, setSnapshot, result.store)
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
    startFresh: () => startFresh(snapshot, setSnapshot),
    dismissError: () => setSnapshot({ ...snapshot, error: null }),
  }
}

function commit(
  snapshot: Snapshot,
  setSnapshot: Dispatch<SetStateAction<Snapshot>>,
  store: Snapshot["store"],
): string | null {
  if (snapshot.blocked) return PAUSED
  const error = saveStore(localStorage, store)
  setSnapshot({ store, error, blocked: false })
  return error
}

function startFresh(snapshot: Snapshot, setSnapshot: Dispatch<SetStateAction<Snapshot>>): string | null {
  const store = emptyStore()
  const error = saveStore(localStorage, store)
  if (error) {
    setSnapshot({ ...snapshot, error })
    return error
  }
  setSnapshot({ store, error: null, blocked: false })
  return null
}

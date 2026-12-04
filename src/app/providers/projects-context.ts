import { createContext } from "react"
import type { InstructionInput, Project, Settings, Store } from "@/domains/projects/model/types"
import type { TrustResolution } from "@/domains/projects/model/trust"

export type Snapshot = {
  store: Store
  error: string | null
  blocked: boolean
}

export type ProjectsActions = {
  addProject: (input: { name: string; directory: string }) => string | null
  selectProject: (id: string) => string | null
  removeProject: (id: string) => string | null
  saveGlobalSettings: (settings: Settings) => string | null
  saveProjectSettings: (projectId: string, settings: Settings) => string | null
  clearProjectSettings: (projectId: string) => string | null
  saveInstruction: (input: InstructionInput) => string | null
  removeInstruction: (id: string) => string | null
  setTrust: (directory: string, trusted: boolean) => string | null
  trustParent: (directory: string) => string | null
  forgetTrust: (directory: string) => string | null
  startFresh: () => string | null
  dismissError: () => void
}

export type ProjectsContextValue = {
  state: Snapshot
  actions: ProjectsActions
  meta: {
    agentDirectory: string
    selectedProject: Project | null
    trust: TrustResolution | null
  }
}

export const ProjectsContext = createContext<ProjectsContextValue | null>(null)

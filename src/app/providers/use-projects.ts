import { use } from "react"
import { ProjectsContext } from "./projects-context"

export function useProjects() {
  const value = use(ProjectsContext)
  if (!value) throw new Error("useProjects must be used within ProjectsProvider")
  return value
}

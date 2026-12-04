import { initialSnapshot } from "@/app/providers/client-snapshot"
import { ProjectsProvider } from "@/app/providers/projects-provider"
import { AppShell } from "./app-shell"

export function ProjectsRoot() {
  return (
    <ProjectsProvider initial={initialSnapshot}>
      <AppShell />
    </ProjectsProvider>
  )
}

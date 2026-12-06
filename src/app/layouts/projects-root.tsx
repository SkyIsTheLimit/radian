import { Outlet } from "@tanstack/react-router"
import { ProjectsProvider } from "@/app/providers/projects-provider"
import { PersistenceBanner } from "./persistence-banner"
import { WorkingDirectory } from "./working-directory"

export function WorkingContext() {
  return (
    <ProjectsProvider>
      <WorkingDirectory />
      <PersistenceBanner />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 md:px-8">
        <Outlet />
      </main>
    </ProjectsProvider>
  )
}

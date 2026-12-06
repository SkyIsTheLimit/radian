import { Outlet, useRouterState } from "@tanstack/react-router"
import { ProjectsProvider } from "@/app/providers/projects-provider"
import { PersistenceBanner } from "./persistence-banner"
import { WorkingDirectory } from "./working-directory"

export function WorkingContext() {
  const conversation = useRouterState({ select: (state) => state.location.pathname === "/chat" })
  return (
    <ProjectsProvider>
      {conversation ? null : <WorkingDirectory />}
      {conversation ? null : <PersistenceBanner />}
      <main
        className={
          conversation
            ? "relative min-h-0 flex-1 overflow-hidden"
            : "mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 md:px-8"
        }
      >
        <Outlet />
      </main>
    </ProjectsProvider>
  )
}

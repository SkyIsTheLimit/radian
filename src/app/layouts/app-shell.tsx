import { ClientOnly, useRouterState } from "@tanstack/react-router"
import { AppHeader } from "./app-header"
import { AppNav } from "./app-nav"
import { WorkingContext } from "./projects-root"

export function AppShell() {
  const conversation = useRouterState({ select: (state) => state.location.pathname === "/chat" })
  return (
    <div
      className={
        conversation
          ? "flex h-svh overflow-hidden bg-background text-foreground"
          : "flex min-h-svh bg-background text-foreground"
      }
    >
      <aside className="hidden w-56 shrink-0 flex-col border-r md:flex">
        <p className="px-6 pt-6 pb-4 text-base font-medium tracking-tight">Radian</p>
        <AppNav />
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AppHeader />
        <ClientOnly
          fallback={
            <main
              className={conversation ? "min-h-0 flex-1" : "mx-auto w-full max-w-5xl flex-1 px-4 py-8 md:px-8"}
            />
          }
        >
          <WorkingContext />
        </ClientOnly>
      </div>
    </div>
  )
}

import { ClientOnly } from "@tanstack/react-router"
import { AppHeader } from "./app-header"
import { AppNav } from "./app-nav"
import { WorkingContext } from "./projects-root"

export function AppShell() {
  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <aside className="hidden w-56 shrink-0 flex-col border-r md:flex">
        <p className="px-6 pt-6 pb-4 text-base font-medium tracking-tight">Radian</p>
        <AppNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <ClientOnly fallback={<main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 md:px-8" />}>
          <WorkingContext />
        </ClientOnly>
      </div>
    </div>
  )
}

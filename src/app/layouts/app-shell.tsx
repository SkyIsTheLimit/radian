import { Outlet } from "@tanstack/react-router"
import { AppHeader } from "./app-header"
import { AppNav } from "./app-nav"
import { PersistenceBanner } from "./persistence-banner"
import { WorkingDirectory } from "./working-directory"

export function AppShell() {
  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <aside className="hidden w-56 shrink-0 flex-col border-r md:flex">
        <p className="px-6 pt-6 pb-4 text-base font-medium tracking-tight">Radian</p>
        <AppNav />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />
        <WorkingDirectory />
        <PersistenceBanner />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

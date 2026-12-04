import { createRootRoute } from "@tanstack/react-router"
import { AppShell } from "@/app/layouts/app-shell"
import { NotFound } from "@/app/layouts/not-found"

export const rootRoute = createRootRoute({
  component: AppShell,
  notFoundComponent: NotFound,
})

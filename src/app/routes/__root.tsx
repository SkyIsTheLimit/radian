import { createRootRoute } from "@tanstack/react-router"
import { AppShell } from "@/app/layouts/app-shell"
import { DocumentShell } from "@/app/layouts/document-shell"
import { NotFound } from "@/app/layouts/not-found"
import "@/index.css"

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale-1" },
      { title: "Radian" },
    ],
  }),
  shellComponent: DocumentShell,
  component: AppShell,
  notFoundComponent: NotFound,
})

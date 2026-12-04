import { createRootRoute } from "@tanstack/react-router"
import { DocumentShell } from "@/app/layouts/document-shell"
import { NotFound } from "@/app/layouts/not-found"
import { ProjectsRoot } from "@/app/layouts/projects-root"
import "@/index.css"

export const Route = createRootRoute({
  ssr: false,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale-1" },
      { title: "Radian" },
    ],
  }),
  shellComponent: DocumentShell,
  component: ProjectsRoot,
  notFoundComponent: NotFound,
})

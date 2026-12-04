import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "@tanstack/react-router"
import { ProjectsProvider } from "@/app/providers/projects-provider"
import { readSnapshot } from "@/app/providers/read-snapshot"
import { router } from "@/app/routes/router"
import "./index.css"

const initial = readSnapshot()
const root = document.getElementById("root")

if (root) {
  createRoot(root).render(
    <StrictMode>
      <ProjectsProvider initial={initial}>
        <RouterProvider router={router} />
      </ProjectsProvider>
    </StrictMode>,
  )
}

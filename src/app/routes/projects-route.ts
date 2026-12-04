import { createRoute } from "@tanstack/react-router"
import { ProjectSelection } from "@/domains/projects/features/project-selection"
import { rootRoute } from "./root-route"

export const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/projects",
  component: ProjectSelection,
})

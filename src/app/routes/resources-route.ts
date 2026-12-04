import { createRoute } from "@tanstack/react-router"
import { LoadedResources } from "@/domains/projects/features/project-selection"
import { rootRoute } from "./root-route"

export const resourcesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/resources",
  component: LoadedResources,
})

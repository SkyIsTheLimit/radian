import { createRouter } from "@tanstack/react-router"
import { indexRoute } from "./index-route"
import { instructionsRoute } from "./instructions-route"
import { projectsRoute } from "./projects-route"
import { resourcesRoute } from "./resources-route"
import { rootRoute } from "./root-route"
import { settingsRoute } from "./settings-route"
import { trustRoute } from "./trust-route"

const routeTree = rootRoute.addChildren([
  indexRoute,
  projectsRoute,
  settingsRoute,
  instructionsRoute,
  resourcesRoute,
  trustRoute,
])

export const router = createRouter({ routeTree })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

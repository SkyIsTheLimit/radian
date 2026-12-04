import { createRoute } from "@tanstack/react-router"
import { InstructionsScreen } from "@/domains/projects/features/project-settings"
import { rootRoute } from "./root-route"

export const instructionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/instructions",
  component: InstructionsScreen,
})

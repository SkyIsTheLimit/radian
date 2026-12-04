import { createRoute } from "@tanstack/react-router"
import { TrustDecisions } from "@/domains/projects/features/project-selection"
import { rootRoute } from "./root-route"

export const trustRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/trust",
  component: TrustDecisions,
})

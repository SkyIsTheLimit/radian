import { createRoute } from "@tanstack/react-router"
import { SettingsScreen } from "@/domains/projects/features/project-settings"
import { rootRoute } from "./root-route"

export const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsScreen,
})

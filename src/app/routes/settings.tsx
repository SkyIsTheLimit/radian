import { createFileRoute } from "@tanstack/react-router"
import { SettingsScreen } from "@/domains/projects/features/project-settings"

export const Route = createFileRoute("/settings")({
  ssr: false,
  component: SettingsScreen,
})

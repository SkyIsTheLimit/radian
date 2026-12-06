import { createFileRoute } from "@tanstack/react-router"
import { InstructionsScreen } from "@/domains/projects/features/project-settings"

export const Route = createFileRoute("/instructions")({
  ssr: false,
  component: InstructionsScreen,
})

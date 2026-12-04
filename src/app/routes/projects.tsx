import { createFileRoute } from "@tanstack/react-router"
import { ProjectSelection } from "@/domains/projects/features/project-selection"

export const Route = createFileRoute("/projects")({
  component: ProjectSelection,
})

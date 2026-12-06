import { createFileRoute } from "@tanstack/react-router"
import { LoadedResources } from "@/domains/projects/features/project-selection"

export const Route = createFileRoute("/resources")({
  ssr: false,
  component: LoadedResources,
})

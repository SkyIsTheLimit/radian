import { createFileRoute } from "@tanstack/react-router"
import { TrustDecisions } from "@/domains/projects/features/project-selection"

export const Route = createFileRoute("/trust")({
  ssr: false,
  component: TrustDecisions,
})

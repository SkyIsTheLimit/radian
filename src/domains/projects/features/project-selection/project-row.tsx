import { useProjects } from "@/app/providers/use-projects"
import { Badge } from "@/shared/ui/badge"
import { Button } from "@/shared/ui/button"
import { globalTrustDefault } from "@/domains/projects/model/settings"
import { resolveTrust } from "@/domains/projects/model/trust"
import type { Project } from "@/domains/projects/model/types"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog"

export function ProjectRow({ project }: { project: Project }) {
  const { state, actions, meta } = useProjects()
  const selected = meta.selectedProject?.id === project.id
  const resolution = resolveTrust(project.directory, state.store.trust, globalTrustDefault(state.store.globalSettings))
  return (
    <div className="flex flex-col gap-3 border-b py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">{project.name}</p>
          <Badge variant={badgeVariant(resolution.status)}>{labelFor(resolution.status)}</Badge>
        </div>
        <p className="break-all text-sm text-muted-foreground">{project.directory}</p>
      </div>
      <div className="flex gap-2">
        <Button type="button" variant={selected ? "secondary" : "outline"} aria-pressed={selected} onClick={() => actions.selectProject(project.id)}>
          {selected ? "Selected" : "Select"}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline">
              Remove
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {project.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Project settings and instruction files for {project.directory} go with it. The trust decision for that
                path stays in Pi’s trust list.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep</AlertDialogCancel>
              <AlertDialogAction onClick={() => actions.removeProject(project.id)}>Remove</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}

function badgeVariant(status: "trusted" | "declined" | "undecided") {
  if (status === "trusted") return "default" as const
  if (status === "declined") return "destructive" as const
  return "outline" as const
}

function labelFor(status: "trusted" | "declined" | "undecided") {
  if (status === "trusted") return "Trusted"
  if (status === "declined") return "Declined"
  return "Undecided"
}

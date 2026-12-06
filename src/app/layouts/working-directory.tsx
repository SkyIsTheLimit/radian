import { useProjects } from "@/app/providers/use-projects"
import { describeTrust } from "@/domains/projects/model/trust"

export function WorkingDirectory() {
  const { meta } = useProjects()
  const directory = meta.selectedProject?.directory
  return (
    <div className="border-b px-4 py-3 md:px-8">
      <p key={directory ?? "none"} className="settle break-all text-sm">
        <span className="text-muted-foreground">Working directory </span>
        <span className="font-medium">{directory ?? "None selected"}</span>
      </p>
      {meta.selectedProject && meta.trust ? (
        <p className="mt-1 text-sm text-muted-foreground">{describeTrust(meta.trust, meta.selectedProject.directory)}</p>
      ) : null}
    </div>
  )
}

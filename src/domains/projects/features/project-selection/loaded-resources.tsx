import { Link } from "@tanstack/react-router"
import { useProjects } from "@/app/providers/use-projects"
import { loadedResources } from "@/domains/projects/model/resources"
import { buttonVariants } from "@/shared/ui/button"
import { Badge } from "@/shared/ui/badge"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"

export function LoadedResources() {
  const { state, meta } = useProjects()
  const project = meta.selectedProject
  if (!project) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-medium tracking-tight text-balance">Loaded for this project</h1>
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No project selected</EmptyTitle>
            <EmptyDescription>Select a project to see the instructions and resources Pi would load.</EmptyDescription>
          </EmptyHeader>
          <Link to="/projects" className={buttonVariants()}>
            Choose a project
          </Link>
        </Empty>
      </div>
    )
  }
  const resources = loadedResources(state.store, project)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight text-balance">Loaded for this project</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Context files load even when the folder is not trusted. Project settings, .pi system files, and project
          resource paths load only after trust.
        </p>
      </div>
      {resources.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Nothing loaded yet</EmptyTitle>
            <EmptyDescription>Add instruction files or resource paths and they will show up here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
        <div className="flex flex-col gap-4 md:hidden">
          {resources.map((resource) => (
            <article key={resource.id} className="flex flex-col gap-1 border-b pb-4">
              <p className="font-medium break-all">{resource.path}</p>
              <p className="text-sm text-muted-foreground">
                {resource.kind} · {resource.scope}
              </p>
              <Badge variant={statusVariant(resource.status)}>{resource.status}</Badge>
              <p className="text-sm">{resource.reason}</p>
            </article>
          ))}
        </div>
        <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kind</TableHead>
              <TableHead>Scope</TableHead>
              <TableHead>Path</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Why</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resources.map((resource) => (
              <TableRow key={resource.id}>
                <TableCell>{resource.kind}</TableCell>
                <TableCell>{resource.scope}</TableCell>
                <TableCell className="break-all">{resource.path}</TableCell>
                <TableCell>
                  <Badge variant={statusVariant(resource.status)}>{resource.status}</Badge>
                </TableCell>
                <TableCell className="max-w-sm whitespace-normal">{resource.reason}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
        </>
      )}
    </div>
  )
}

function statusVariant(status: "loaded" | "replaced" | "skipped") {
  if (status === "loaded") return "default" as const
  if (status === "skipped") return "destructive" as const
  return "outline" as const
}

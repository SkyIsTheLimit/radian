import { Link } from "@tanstack/react-router"
import { useProjects } from "@/app/providers/use-projects"
import { buttonVariants } from "@/shared/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/ui/empty"
import { ProjectSettingsForm } from "./project-settings-form"

export function ProjectSettingsPanel() {
  const { meta } = useProjects()
  if (!meta.selectedProject) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No project selected</EmptyTitle>
          <EmptyDescription>Select a project to edit the values that can override user settings.</EmptyDescription>
        </EmptyHeader>
        <Link to="/projects" className={buttonVariants()}>
          Choose a project
        </Link>
      </Empty>
    )
  }
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">Project settings</h2>
        <p className="max-w-2xl break-all text-sm text-muted-foreground">
          Stored as {meta.selectedProject.directory}/.pi/settings.json. A set value replaces the user value. Lists are
          added to the user list.
        </p>
      </div>
      <ProjectSettingsForm key={meta.selectedProject.id} projectId={meta.selectedProject.id} />
    </section>
  )
}

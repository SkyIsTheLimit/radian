import { AddProjectForm } from "./add-project-form"
import { ProjectList } from "./project-list"

export function ProjectSelection() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight text-balance">Projects</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          A project is a working directory Pi can start in. Selecting one sets the directory used for settings,
          instructions, and trust.
        </p>
      </div>
      <AddProjectForm />
      <ProjectList />
    </div>
  )
}

import { useProjects } from "@/app/providers/use-projects"
import { EmptyProjects } from "./empty-projects"
import { ProjectRow } from "./project-row"

export function ProjectList() {
  const { state } = useProjects()
  if (state.store.projects.length === 0) return <EmptyProjects />
  return (
    <div>
      {state.store.projects.map((project) => (
        <ProjectRow key={project.id} project={project} />
      ))}
    </div>
  )
}

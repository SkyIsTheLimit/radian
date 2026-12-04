import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { useProjects } from "@/app/providers/use-projects"
import { projectPiDirectory } from "@/domains/projects/model/paths"
import { buttonVariants } from "@/shared/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/shared/ui/field"
import { Input } from "@/shared/ui/input"
import { InstructionDraft } from "./instruction-draft"
import { InstructionEditor } from "./instruction-editor"

export function ProjectInstructions() {
  const { state, actions, meta } = useProjects()
  const project = meta.selectedProject
  const [directory, setDirectory] = useState(project?.directory ?? "")
  if (!project) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No project selected</EmptyTitle>
          <EmptyDescription>Select a project to add files beside that directory or inside its .pi folder.</EmptyDescription>
        </EmptyHeader>
        <Link to="/projects" className={buttonVariants()}>
          Choose a project
        </Link>
      </Empty>
    )
  }
  const files = state.store.instructions.filter((file) => file.scope === "project" && file.projectId === project.id)
  const piDirectory = projectPiDirectory(project.directory)
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">Project files</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Context files belong in {project.directory} or a parent. SYSTEM.md and APPEND_SYSTEM.md belong in {piDirectory}.
          Context files load without trust. System files load only after the folder is trusted.
        </p>
      </div>
      <InstructionDraft
        onCreate={({ name, content }) =>
          actions.saveInstruction({ scope: "project", projectId: project.id, directory, name, content })
        }
      >
        <Field>
          <FieldLabel htmlFor="instruction-directory">Directory</FieldLabel>
          <Input id="instruction-directory" value={directory} onChange={(event) => setDirectory(event.target.value)} />
          <FieldDescription>Edits save in this browser.</FieldDescription>
        </Field>
      </InstructionDraft>
      {files.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No project instruction files</EmptyTitle>
            <EmptyDescription>Add a context file or a system file for this project.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div>
          {files.map((file) => (
            <InstructionEditor key={file.id} file={file} />
          ))}
        </div>
      )}
    </section>
  )
}

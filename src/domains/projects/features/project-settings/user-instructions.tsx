import { useProjects } from "@/app/providers/use-projects"
import { AGENT_DIRECTORY } from "@/domains/projects/model/types"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/ui/empty"
import { InstructionDraft } from "./instruction-draft"
import { InstructionEditor } from "./instruction-editor"

export function UserInstructions() {
  const { state, actions } = useProjects()
  const files = state.store.instructions.filter((file) => file.scope === "user")
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">User files</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          These live in {AGENT_DIRECTORY}. Context files load for every project. SYSTEM.md and APPEND_SYSTEM.md load
          unless a trusted project replaces them.
        </p>
      </div>
      <InstructionDraft
        onCreate={({ name, content }) => actions.saveInstruction({ scope: "user", directory: AGENT_DIRECTORY, name, content })}
      />
      {files.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No user instruction files</EmptyTitle>
            <EmptyDescription>Add AGENTS.md, CLAUDE.md, SYSTEM.md, or APPEND_SYSTEM.md for the user scope.</EmptyDescription>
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

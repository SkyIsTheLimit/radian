import { useProjects } from "@/app/providers/use-projects"
import { ProjectInstructions } from "./project-instructions"
import { UserInstructions } from "./user-instructions"

export function InstructionsScreen() {
  const { meta } = useProjects()
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight text-balance">Instructions</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Pi reads AGENTS.override.md before AGENTS.md before CLAUDE.md in each directory. A file replaces only the
          other context files in that same directory.
        </p>
      </div>
      <UserInstructions />
      <ProjectInstructions key={meta.selectedProject?.id ?? "none"} />
    </div>
  )
}

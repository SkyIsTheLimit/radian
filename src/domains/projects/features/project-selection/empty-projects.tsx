import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/ui/empty"

export function EmptyProjects() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>No projects yet</EmptyTitle>
        <EmptyDescription>Add a working directory Pi should treat as a project.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

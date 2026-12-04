import { useProjects } from "@/app/providers/use-projects"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/ui/empty"
import { ProjectTrustPanel } from "./project-trust-panel"
import { TrustForm } from "./trust-form"
import { TrustRow } from "./trust-row"

export function TrustDecisions() {
  const { state } = useProjects()
  const entries = Object.entries(state.store.trust).sort(([left], [right]) => left.localeCompare(right))
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight text-balance">Trust</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          These are the decisions Pi keeps in ~/.pi/agent/trust.json. The nearest saved decision on the folder or a
          parent applies. Otherwise Radian follows the user fallback.
        </p>
      </div>
      <ProjectTrustPanel />
      <TrustForm />
      {entries.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No saved decisions</EmptyTitle>
            <EmptyDescription>Trust or decline a directory to record what Pi should do next time.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div>
          {entries.map(([directory, trusted]) => (
            <TrustRow key={directory} directory={directory} trusted={trusted} />
          ))}
        </div>
      )}
    </div>
  )
}

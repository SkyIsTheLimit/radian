import { useState } from "react"
import { useProjects } from "@/app/providers/use-projects"
import { describeTrust } from "@/domains/projects/model/trust"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"

export function ProjectTrustPanel() {
  const { meta, actions } = useProjects()
  const [error, setError] = useState<string | null>(null)
  const project = meta.selectedProject
  const trust = meta.trust
  if (!project || !trust) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">Selected project</h2>
      <p className="text-sm text-muted-foreground">{describeTrust(trust, project.directory)}</p>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not update trust</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => setError(actions.setTrust(project.directory, true))}>
          Trust this folder
        </Button>
        <Button type="button" variant="outline" onClick={() => setError(actions.trustParent(project.directory))}>
          Trust parent folder
        </Button>
        <Button type="button" variant="outline" onClick={() => setError(actions.setTrust(project.directory, false))}>
          Do not trust
        </Button>
        <Button type="button" variant="outline" onClick={() => setError(actions.forgetTrust(project.directory))}>
          Forget this folder
        </Button>
      </div>
    </section>
  )
}

import { useState } from "react"
import { useProjects } from "@/app/providers/use-projects"
import { formToSettings, settingsToForm, type SettingsForm } from "@/domains/projects/model/settings-form"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { SettingsFields } from "./settings-fields"

export function ProjectSettingsForm({ projectId }: { projectId: string }) {
  const { state, actions, meta } = useProjects()
  const [error, setError] = useState<string | null>(null)
  const form = settingsToForm(state.store.projectSettings[projectId] ?? {})

  function commit(next: SettingsForm) {
    const parsed = formToSettings(next)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    const settings = { ...parsed.settings }
    delete settings.defaultProjectTrust
    setError(actions.saveProjectSettings(projectId, settings))
  }

  return (
    <div className="flex flex-col gap-4">
      {meta.trust && !meta.trust.trusted ? (
        <Alert>
          <AlertTitle>Project settings are stored, not loaded</AlertTitle>
          <AlertDescription>
            Pi skips this layer until the folder is trusted, or until the user fallback is always.
          </AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save project settings</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <SettingsFields idPrefix="project" form={form} onCommit={commit} onInvalid={setError} />
      <Button type="button" variant="outline" className="self-start" onClick={() => setError(actions.clearProjectSettings(projectId))}>
        Clear project settings
      </Button>
    </div>
  )
}

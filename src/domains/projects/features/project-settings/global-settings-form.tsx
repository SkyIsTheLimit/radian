import { useState } from "react"
import { useProjects } from "@/app/providers/use-projects"
import { formToSettings, settingsToForm, type SettingsForm } from "@/domains/projects/model/settings-form"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { ChoiceField, patchForm } from "./choice-field"
import { SettingsFields } from "./settings-fields"

const TRUST = [
  { value: "inherit", label: "Not set" },
  { value: "ask", label: "Ask" },
  { value: "always", label: "Always" },
  { value: "never", label: "Never" },
] as const

export function GlobalSettingsForm() {
  const { state, actions } = useProjects()
  const [error, setError] = useState<string | null>(null)
  const form = settingsToForm(state.store.globalSettings)

  function commit(next: SettingsForm) {
    const parsed = formToSettings(next)
    if (!parsed.ok) {
      setError(parsed.error)
      return
    }
    setError(actions.saveGlobalSettings(parsed.settings))
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">User settings</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Saved in this browser for the user layer. Not set means Pi’s built-in default. Trust fallback can only be set here.
        </p>
      </div>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save user settings</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <SettingsFields idPrefix="user" form={form} onCommit={commit} onInvalid={setError} />
      <ChoiceField
        id="trust-fallback"
        label="Trust fallback"
        value={form.defaultProjectTrust}
        options={TRUST}
        onChange={(value) => commit(patchForm(form, "defaultProjectTrust", value as SettingsForm["defaultProjectTrust"]))}
      />
    </section>
  )
}

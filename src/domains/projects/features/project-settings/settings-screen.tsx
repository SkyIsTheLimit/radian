import { GlobalSettingsForm } from "./global-settings-form"
import { PrecedenceTable } from "./precedence-table"
import { ProjectSettingsPanel } from "./project-settings-panel"

export function SettingsScreen() {
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight text-balance">Settings</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Compare the user layer and the project layer. Project scalars replace user scalars. Resource lists from both
          layers are kept.
        </p>
      </div>
      <GlobalSettingsForm />
      <ProjectSettingsPanel />
      <PrecedenceTable />
    </div>
  )
}

import type { SettingsForm } from "@/domains/projects/model/settings-form"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/shared/ui/field"
import { Input } from "@/shared/ui/input"
import { Textarea } from "@/shared/ui/textarea"
import { ChoiceField, ON_OFF, QUIET, STEERING, patchForm } from "./choice-field"

export function SettingsFields({
  idPrefix,
  form,
  onCommit,
  onInvalid,
}: {
  idPrefix: string
  form: SettingsForm
  onCommit: (form: SettingsForm) => void
  onInvalid: (message: string) => void
}) {
  function changeNumber(key: "reserveTokens" | "keepRecentTokens" | "maxRetries", label: string, value: string) {
    if (value !== "" && !/^\d+$/.test(value)) {
      onInvalid(`${label} must be a whole number that is zero or greater.`)
      return
    }
    onCommit(patchForm(form, key, value))
  }

  return (
    <FieldGroup>
      <Field orientation="responsive">
        <FieldLabel htmlFor={`${idPrefix}-theme`}>Theme</FieldLabel>
        <Input id={`${idPrefix}-theme`} value={form.theme} onChange={(event) => onCommit(patchForm(form, "theme", event.target.value))} />
      </Field>
      <ChoiceField id={`${idPrefix}-quiet`} label="Startup listing" value={form.quietStartup} options={QUIET} onChange={(value) => onCommit(patchForm(form, "quietStartup", value as SettingsForm["quietStartup"]))} />
      <ChoiceField id={`${idPrefix}-steering`} label="Steering" value={form.steeringMode} options={STEERING} onChange={(value) => onCommit(patchForm(form, "steeringMode", value as SettingsForm["steeringMode"]))} />
      <ChoiceField id={`${idPrefix}-follow-up`} label="Follow-up" value={form.followUpMode} options={STEERING} onChange={(value) => onCommit(patchForm(form, "followUpMode", value as SettingsForm["followUpMode"]))} />
      <ChoiceField id={`${idPrefix}-compaction`} label="Compaction" value={form.compactionEnabled} options={ON_OFF} onChange={(value) => onCommit(patchForm(form, "compactionEnabled", value as SettingsForm["compactionEnabled"]))} />
      <Field orientation="responsive">
        <FieldLabel htmlFor={`${idPrefix}-reserve`}>Compaction reserve</FieldLabel>
        <Input id={`${idPrefix}-reserve`} inputMode="numeric" value={form.reserveTokens} onChange={(event) => changeNumber("reserveTokens", "Compaction reserve", event.target.value)} />
      </Field>
      <Field orientation="responsive">
        <FieldLabel htmlFor={`${idPrefix}-recent`}>Tokens kept recent</FieldLabel>
        <Input id={`${idPrefix}-recent`} inputMode="numeric" value={form.keepRecentTokens} onChange={(event) => changeNumber("keepRecentTokens", "Tokens kept recent", event.target.value)} />
      </Field>
      <ChoiceField id={`${idPrefix}-retry`} label="Retry" value={form.retryEnabled} options={ON_OFF} onChange={(value) => onCommit(patchForm(form, "retryEnabled", value as SettingsForm["retryEnabled"]))} />
      <Field orientation="responsive">
        <FieldLabel htmlFor={`${idPrefix}-retries`}>Max retries</FieldLabel>
        <Input id={`${idPrefix}-retries`} inputMode="numeric" value={form.maxRetries} onChange={(event) => changeNumber("maxRetries", "Max retries", event.target.value)} />
      </Field>
      <Field orientation="responsive">
        <FieldLabel htmlFor={`${idPrefix}-shell`}>Shell</FieldLabel>
        <Input id={`${idPrefix}-shell`} value={form.shellPath} onChange={(event) => onCommit(patchForm(form, "shellPath", event.target.value))} />
      </Field>
      <ChoiceField id={`${idPrefix}-skills-commands`} label="Skill commands" value={form.enableSkillCommands} options={ON_OFF} onChange={(value) => onCommit(patchForm(form, "enableSkillCommands", value as SettingsForm["enableSkillCommands"]))} />
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-skills`}>Skills</FieldLabel>
        <Textarea id={`${idPrefix}-skills`} value={form.skills} onChange={(event) => onCommit(patchForm(form, "skills", event.target.value))} />
        <FieldDescription>One path per line. User and project lists are combined.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-extensions`}>Extensions</FieldLabel>
        <Textarea id={`${idPrefix}-extensions`} value={form.extensions} onChange={(event) => onCommit(patchForm(form, "extensions", event.target.value))} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-prompts`}>Prompts</FieldLabel>
        <Textarea id={`${idPrefix}-prompts`} value={form.prompts} onChange={(event) => onCommit(patchForm(form, "prompts", event.target.value))} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-themes`}>Themes</FieldLabel>
        <Textarea id={`${idPrefix}-themes`} value={form.themes} onChange={(event) => onCommit(patchForm(form, "themes", event.target.value))} />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-packages`}>Packages</FieldLabel>
        <Textarea id={`${idPrefix}-packages`} value={form.packages} onChange={(event) => onCommit(patchForm(form, "packages", event.target.value))} />
      </Field>
    </FieldGroup>
  )
}

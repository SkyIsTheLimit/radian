import type { SettingsForm } from "@/domains/projects/model/settings-form"
import { Field, FieldLabel } from "@/shared/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group"

export function ChoiceField({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: readonly { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Field orientation="responsive">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ToggleGroup
        id={id}
        variant="outline"
        spacing={0}
        value={[value]}
        onValueChange={(next) => {
          const picked = next.find((item) => item !== value)
          if (picked) onChange(picked)
        }}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}>
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  )
}

export const INHERIT = [{ value: "inherit", label: "Not set" }] as const

export const ON_OFF = [
  ...INHERIT,
  { value: "true", label: "On" },
  { value: "false", label: "Off" },
] as const

export const QUIET = [
  ...INHERIT,
  { value: "false", label: "Show" },
  { value: "header", label: "Header only" },
  { value: "true", label: "Quiet" },
] as const

export const STEERING = [
  ...INHERIT,
  { value: "all", label: "All" },
  { value: "one-at-a-time", label: "One at a time" },
] as const

export function patchForm<K extends keyof SettingsForm>(form: SettingsForm, key: K, value: SettingsForm[K]): SettingsForm {
  return { ...form, [key]: value }
}

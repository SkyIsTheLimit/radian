import { useId, useState, type FormEvent, type ReactNode } from "react"
import { INSTRUCTION_NAMES, type InstructionName } from "@/domains/projects/model/types"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select"
import { Textarea } from "@/shared/ui/textarea"

export function InstructionDraft({
  children,
  onCreate,
}: {
  children?: ReactNode
  onCreate: (input: { name: InstructionName; content: string }) => string | null
}) {
  const contentId = useId()
  const [name, setName] = useState<InstructionName>("AGENTS.md")
  const [content, setContent] = useState("")
  const [error, setError] = useState<string | null>(null)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = onCreate({ name, content })
    setError(message)
    if (!message) setContent("")
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not add that file</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <FieldGroup>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel>File</FieldLabel>
          <Select
            items={INSTRUCTION_NAMES.map((option) => ({ value: option, label: option }))}
            value={name}
            onValueChange={(value) => {
              if (typeof value === "string") setName(asName(value))
            }}
          >
            <SelectTrigger className="w-full" aria-invalid={error ? true : undefined}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {INSTRUCTION_NAMES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          {error ? <FieldError>{error}</FieldError> : null}
        </Field>
        {children}
        <Field>
          <FieldLabel htmlFor={contentId}>Contents</FieldLabel>
          <Textarea id={contentId} value={content} onChange={(event) => setContent(event.target.value)} />
        </Field>
      </FieldGroup>
      <Button type="submit" className="self-start">
        Add file
      </Button>
    </form>
  )
}

function asName(value: string): InstructionName {
  const match = INSTRUCTION_NAMES.find((name) => name === value)
  return match ?? "AGENTS.md"
}

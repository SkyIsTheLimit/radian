import { useState, type FormEvent } from "react"
import { useProjects } from "@/app/providers/use-projects"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field"
import { Input } from "@/shared/ui/input"

export function TrustForm() {
  const { actions } = useProjects()
  const [directory, setDirectory] = useState("")
  const [error, setError] = useState<string | null>(null)

  function save(trusted: boolean) {
    const message = actions.setTrust(directory, trusted)
    setError(message)
    if (!message) setDirectory("")
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        save(true)
      }}
    >
      <h2 className="text-lg font-medium">Save a decision</h2>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save that decision</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <FieldGroup>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="trust-directory">Directory</FieldLabel>
          <Input
            id="trust-directory"
            value={directory}
            aria-invalid={error ? true : undefined}
            onChange={(event) => setDirectory(event.target.value)}
            placeholder="/home/ada/radian"
            required
          />
          {error ? <FieldError>{error}</FieldError> : null}
        </Field>
      </FieldGroup>
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Trust</Button>
        <Button type="button" variant="outline" onClick={() => save(false)}>
          Do not trust
        </Button>
      </div>
    </form>
  )
}

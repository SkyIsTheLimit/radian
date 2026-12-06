import { useState, type FormEvent } from "react"
import { PlusIcon } from "lucide-react"
import { useProjects } from "@/app/providers/use-projects"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field"
import { Input } from "@/shared/ui/input"

export function AddProjectForm() {
  const { actions } = useProjects()
  const [name, setName] = useState("")
  const [directory, setDirectory] = useState("")
  const [error, setError] = useState<string | null>(null)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = actions.addProject({ name, directory })
    setError(message)
    if (!message) {
      setName("")
      setDirectory("")
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit}>
      <h2 className="text-lg font-medium">Add a project</h2>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not add that project</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="project-name">Name</FieldLabel>
          <Input id="project-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Folder name" />
          <FieldDescription>Leave this blank to use the folder name.</FieldDescription>
        </Field>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="project-directory">Working directory</FieldLabel>
          <Input
            id="project-directory"
            value={directory}
            aria-invalid={error ? true : undefined}
            onChange={(event) => setDirectory(event.target.value)}
            placeholder="/home/ada/radian"
            required
          />
          <FieldDescription>Absolute path, or a home path starting with ~/.</FieldDescription>
          {error ? <FieldError>{error}</FieldError> : null}
        </Field>
      </FieldGroup>
      <Button type="submit" className="self-start">
        <PlusIcon data-icon="inline-start" />
        Add project
      </Button>
    </form>
  )
}

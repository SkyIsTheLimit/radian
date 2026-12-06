import { useState } from "react"
import { useProjects } from "@/app/providers/use-projects"
import type { InstructionFile } from "@/domains/projects/model/types"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import { Button } from "@/shared/ui/button"
import { Textarea } from "@/shared/ui/textarea"

export function InstructionEditor({ file }: { file: InstructionFile }) {
  const { actions } = useProjects()
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-3 border-b py-4">
      <div className="min-w-0">
        <p className="font-medium">{file.name}</p>
        <p className="break-all text-sm text-muted-foreground">{file.directory}</p>
      </div>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not update that file</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <Textarea
        aria-label={`${file.name} contents`}
        value={file.content}
        onChange={(event) =>
          setError(actions.saveInstruction({ ...file, content: event.target.value }))
        }
      />
      <Button type="button" variant="outline" className="self-start" onClick={() => setError(actions.removeInstruction(file.id))}>
        Delete
      </Button>
    </div>
  )
}

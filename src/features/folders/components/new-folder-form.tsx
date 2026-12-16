import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { DialogDescription, DialogTitle } from '#/components/ui/dialog'
import { Field, FieldGroup } from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import { RadianIcon } from '#/components/RadianIcon'
import { useCreateFolder } from '../mutations'
import type { Folder } from '../queries'

export function NewFolderForm({
  parentPath, onCreated, onCancel,
}: {
  parentPath: string
  onCreated: (folder: Folder) => void
  onCancel: () => void
}) {
  const [folderName, setFolderName] = useState('')
  const create = useCreateFolder()

  return (
    <form className="flex min-h-0 flex-1 flex-col gap-4" onSubmit={(event) => {
      event.preventDefault()
      create.mutate({ parentPath, name: folderName.trim() }, { onSuccess: onCreated })
    }}>
      <DialogTitle>New Folder</DialogTitle>
      <DialogDescription className="truncate">{parentPath}</DialogDescription>
      <FieldGroup>
        <Field>
          <Input aria-label="Folder name" placeholder="Folder name" value={folderName} onChange={(event) => setFolderName(event.target.value)} />
        </Field>
      </FieldGroup>
      {create.error && <p role="alert" className="text-sm text-destructive">{create.error.message}</p>}
      <div className="mt-auto flex flex-col gap-2 pt-4 md:flex-row-reverse">
        <Button type="submit" disabled={!folderName.trim() || create.isPending}>
          <RadianIcon name="plus-primary" /> Create Folder
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}

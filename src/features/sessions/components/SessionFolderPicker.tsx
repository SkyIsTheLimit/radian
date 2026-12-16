import { useNavigate } from '@tanstack/react-router'
import { AddFolder } from '#/features/folders/components/add-folder'
import { FolderSwitcher } from '#/features/folders/components/folder-switcher'
import { useCreateSession } from '../mutations'

export function SessionFolderPicker({ activePath, model, onSessionCreated }: {
  activePath?: string
  model?: { provider: string; modelId: string }
  onSessionCreated?: (id: string) => (() => void) | void
}) {
  const create = useCreateSession(model)
  const navigate = useNavigate()

  function select(path: string) {
    if (path === activePath || create.isPending) return
    create.mutate(path, {
      onSuccess: (snapshot) => {
        const clearHandoff = onSessionCreated?.(snapshot.id)
        void navigate({
          to: '/sessions/$sessionId', params: { sessionId: snapshot.id },
        }).catch(() => clearHandoff?.())
      },
    })
  }
  return (
    <>
      <AddFolder
        renderTrigger={(open) => <FolderSwitcher activePath={activePath} onSelect={select} onAddFolder={open} />}
        onFolderAdded={(folder) => select(folder.path)}
      />
      {create.error && <p role="alert" className="text-sm text-destructive">{create.error.message}</p>}
    </>
  )
}

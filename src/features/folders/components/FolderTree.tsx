import { useState } from 'react'
import type { Folder } from '../queries'
import { FolderTreeRow } from './FolderTreeRow'

export function FolderTree({
  entries, selectedPath, onSelect, onExpand, registeredPaths, onNewFolder,
}: {
  entries: Folder[]
  selectedPath: string | null
  onSelect: (path: string) => void
  onExpand?: (path: string) => void
  registeredPaths: ReadonlySet<string>
  onNewFolder: () => void
}) {
  const [expandedPaths, setExpandedPaths] = useState(() => new Set(entries.map(({ path }) => path)))

  function toggle(path: string) {
    setExpandedPaths((current) => {
      const next = new Set(current)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
    onExpand?.(path)
  }

  return (
    <ul aria-label="Folders on this computer" className="flex min-w-0 flex-col gap-1">
      {entries.map((folder) => (
        <FolderTreeRow
          key={folder.path} root folder={folder} selectedPath={selectedPath}
          expandedPaths={expandedPaths} registeredPaths={registeredPaths}
          onSelect={onSelect} onExpand={toggle} newFolder={onNewFolder}
        />
      ))}
    </ul>
  )
}

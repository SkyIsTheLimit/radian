import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Folder } from '../queries'
import { FolderTreeRow } from './FolderTreeRow'

export type FolderTreeEntry = Folder & {
  suffix?: ReactNode
  selectedAction?: ReactNode
  children: (folders: Folder[]) => FolderTreeEntry[]
}

export function FolderTree({
  entries, selectedPath, onSelect, onExpand,
}: {
  entries: FolderTreeEntry[]
  selectedPath: string | null
  onSelect: (path: string) => void
  onExpand: (path: string) => void
}) {
  const [expandedPaths, setExpandedPaths] = useState(() => new Set(entries.map(({ path }) => path)))

  function toggle(path: string) {
    const next = new Set(expandedPaths)
    if (next.has(path)) next.delete(path)
    else {
      next.add(path)
      onExpand(path)
    }
    setExpandedPaths(next)
  }

  return (
    <ul aria-label="Folders on this computer" className="flex min-w-0 flex-col gap-1">
      {entries.map((folder) => (
        <FolderTreeRow
          key={folder.path} folder={folder} selectedPath={selectedPath}
          expandedPaths={expandedPaths} onSelect={onSelect} onExpand={toggle}
        />
      ))}
    </ul>
  )
}

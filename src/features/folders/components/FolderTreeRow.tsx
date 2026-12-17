import { useQuery } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { ChevronRight, Folder } from 'lucide-react'
import { directoryQuery } from '../queries'
import type { FolderTreeEntry } from './folder-tree'

export function FolderTreeRow({
  folder, selectedPath, expandedPaths, onSelect, onExpand, depth = 0,
}: {
  folder: FolderTreeEntry
  selectedPath: string | null
  expandedPaths: ReadonlySet<string>
  onSelect: (path: string) => void
  onExpand: (path: string) => void
  depth?: number
}) {
  const expanded = expandedPaths.has(folder.path)
  const selected = selectedPath === folder.path
  const { data, error } = useQuery({ ...directoryQuery(folder.path), enabled: expanded })
  return (
    <li className="min-w-0">
      <div className="flex min-w-0 items-center gap-1 pr-1" style={{ paddingInlineStart: depth * 20 }}>
        <Button
          type="button" size="icon-sm" variant="ghost"
          aria-label={`${expanded ? 'Collapse' : 'Expand'} ${folder.name}`}
          aria-expanded={expanded}
          onClick={() => onExpand(folder.path)}
        >
          <ChevronRight aria-hidden="true" className={expanded ? 'size-[13px] rotate-90' : 'size-[13px]'} />
        </Button>
        <Button
          type="button" size="sm" variant={selected ? 'secondary' : 'ghost'}
          aria-pressed={selected} title={folder.name} className="min-w-0 shrink"
          onClick={() => onSelect(folder.path)}
        >
          <Folder aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 max-w-28 truncate md:max-w-60">{folder.name}</span>
        </Button>
        {selected && folder.selectedAction}
        {folder.suffix}
      </div>
      {expanded && error && <p role="alert" className="ml-9 text-xs text-destructive">Can’t open this directory.</p>}
      {expanded && data && (
        <ul className="flex min-w-0 flex-col gap-1">
          {folder.children(data.entries).map((entry) => (
            <FolderTreeRow
              key={entry.path} folder={entry} depth={depth + 1} selectedPath={selectedPath}
              expandedPaths={expandedPaths} onSelect={onSelect} onExpand={onExpand}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

import { useQuery } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { RadianIcon } from '#/components/RadianIcon'
import { directoryQuery } from '../queries'
import type { Folder } from '../queries'

export function FolderTreeRow({
  folder, root, selectedPath, expandedPaths, registeredPaths, onSelect, onExpand, depth = 0, newFolder,
}: {
  folder: Folder
  root?: boolean
  selectedPath: string | null
  expandedPaths: ReadonlySet<string>
  registeredPaths: ReadonlySet<string>
  onSelect: (path: string) => void
  onExpand: (path: string) => void
  depth?: number
  newFolder?: () => void
}) {
  const expanded = expandedPaths.has(folder.path)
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
          <RadianIcon name="chevron-tree" className={expanded ? 'rotate-90' : undefined} />
        </Button>
        <Button type="button" size="sm" variant={selectedPath === folder.path ? 'secondary' : 'ghost'} onClick={() => onSelect(folder.path)}>
          <RadianIcon name="folder-tree" />
          <span className="max-w-28 truncate md:max-w-60">{folder.name}</span>
        </Button>
        {selectedPath === folder.path && newFolder && (
          <Button type="button" size="xs" variant="outline" onClick={newFolder} className="rounded-full md:hidden">
            <RadianIcon name="plus" /> New
          </Button>
        )}
        {root && <span className="ml-auto shrink-0 rounded-full border border-border px-2 py-1 text-[10px] text-muted-foreground">WORKSPACE ROOT</span>}
        {!root && registeredPaths.has(folder.path) && (
          <span className="ml-auto flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
            <RadianIcon name="check" /> ADDED
          </span>
        )}
      </div>
      {expanded && error && <p role="alert" className="ml-9 text-xs text-destructive">Can’t open this directory.</p>}
      {expanded && data && (
        <ul className="flex min-w-0 flex-col gap-1">
          {data.entries.map((entry) => (
            <FolderTreeRow
              key={entry.path} folder={entry} depth={depth + 1} selectedPath={selectedPath}
              expandedPaths={expandedPaths} registeredPaths={registeredPaths}
              onSelect={onSelect} onExpand={onExpand} newFolder={newFolder}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

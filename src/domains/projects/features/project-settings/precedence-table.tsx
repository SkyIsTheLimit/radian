import { useProjects } from "@/app/providers/use-projects"
import { precedenceRows, type PrecedenceSource } from "@/domains/projects/model/settings"
import { Badge } from "@/shared/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/ui/table"

export function PrecedenceTable() {
  const { state, meta } = useProjects()
  const project = meta.selectedProject
  const rows = precedenceRows(
    state.store.globalSettings,
    project ? state.store.projectSettings[project.id] : undefined,
    Boolean(meta.trust?.trusted),
    Boolean(project),
  )
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">What wins</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">
          The effective column is the value Pi would use. A blocked project value is saved, but it does not win.
        </p>
      </div>
      <div className="flex flex-col gap-4 md:hidden">
        {rows.map((row) => (
          <article key={row.id} className="flex flex-col gap-1 border-b pb-4">
            <p className="font-medium">{row.label}</p>
            <p className="text-sm">
              User <span className="tabular-nums">{row.globalDisplay}</span>
            </p>
            <p className="text-sm">
              Project <span className="tabular-nums">{row.projectDisplay}</span>
            </p>
            <p className="text-sm font-medium">
              Effective <span className="tabular-nums">{row.effectiveDisplay}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant={sourceVariant(row.source)}>{row.source}</Badge>
              {row.blocked ? <Badge variant="destructive">Not loaded</Badge> : null}
            </div>
          </article>
        ))}
      </div>
      <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Setting</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Project</TableHead>
            <TableHead>Effective</TableHead>
            <TableHead>Source</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.label}</TableCell>
              <TableCell className="tabular-nums">{row.globalDisplay}</TableCell>
              <TableCell className="tabular-nums">{row.projectDisplay}</TableCell>
              <TableCell className="tabular-nums font-medium">{row.effectiveDisplay}</TableCell>
              <TableCell>
                <Badge variant={sourceVariant(row.source)}>{row.source}</Badge>
                {row.blocked ? <Badge variant="destructive">Not loaded</Badge> : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
    </section>
  )
}

function sourceVariant(source: PrecedenceSource) {
  if (source === "project" || source === "combined") return "default" as const
  if (source === "global") return "secondary" as const
  return "outline" as const
}

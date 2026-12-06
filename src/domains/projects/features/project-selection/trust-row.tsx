import { useProjects } from "@/app/providers/use-projects"
import { Badge } from "@/shared/ui/badge"
import { Button } from "@/shared/ui/button"

export function TrustRow({ directory, trusted }: { directory: string; trusted: boolean | null }) {
  const { actions } = useProjects()
  const label = trusted === true ? "Trusted" : trusted === false ? "Declined" : "Cleared"
  const variant = trusted === true ? "default" : trusted === false ? "destructive" : "outline"
  return (
    <div className="flex flex-col gap-3 border-b py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="break-all font-medium">{directory}</p>
        <Badge variant={variant}>{label}</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => actions.setTrust(directory, true)}>
          Trust
        </Button>
        <Button type="button" variant="outline" onClick={() => actions.setTrust(directory, false)}>
          Do not trust
        </Button>
        <Button type="button" variant="outline" onClick={() => actions.forgetTrust(directory)}>
          Forget
        </Button>
      </div>
    </div>
  )
}

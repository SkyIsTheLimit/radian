import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'

export function RunFailed() {
  return (
    <Alert className="gap-1.5 rounded-lg border-border bg-card px-4 py-3">
      <AlertTitle>Run failed</AlertTitle>
      <AlertDescription>Pi couldn’t finish this run. You can try again from this session.</AlertDescription>
    </Alert>
  )
}

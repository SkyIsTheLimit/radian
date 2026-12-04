import { useState } from "react"
import { useProjects } from "@/app/providers/use-projects"
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog"
import { Button } from "@/shared/ui/button"

export function PersistenceBanner() {
  const { state, actions } = useProjects()
  const [freshError, setFreshError] = useState<string | null>(null)
  if (!state.error && !state.blocked) return null
  return (
    <div className="px-4 pt-4 md:px-8">
      <Alert variant="destructive">
        <AlertTitle>{state.blocked ? "Saved context could not be read" : "Working context was not saved"}</AlertTitle>
        <AlertDescription>{freshError ?? state.error}</AlertDescription>
        <div className="mt-3 flex flex-wrap gap-2">
          {state.blocked ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                  Start fresh
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Replace the saved working context?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This discards the unreadable copy in this browser and starts with no projects.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      setFreshError(actions.startFresh())
                    }}
                  >
                    Start fresh
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={actions.dismissError}>
              Dismiss
            </Button>
          )}
        </div>
      </Alert>
    </div>
  )
}

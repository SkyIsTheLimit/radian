import { Empty, EmptyDescription, EmptyHeader } from "@/shared/ui/empty"

export function EmptyThread() {
  return (
    <Empty className="min-h-[40vh] border-0">
      <EmptyHeader>
        <EmptyDescription>
          Replies stream from a local stand-in in this browser. No tailnet agent is connected.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

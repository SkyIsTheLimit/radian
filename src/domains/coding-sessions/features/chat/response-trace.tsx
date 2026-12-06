import { useState } from "react"
import { CircleCheckIcon, LoaderCircleIcon } from "lucide-react"
import type { AssistantMessage } from "@/domains/coding-sessions/model/session"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/shared/ui/trace"

export function ResponseTrace({ message }: { message: AssistantMessage }) {
  const [open, setOpen] = useState(true)
  const running = message.status === "streaming" && message.text.length === 0
  const status = running ? "running" : undefined
  const steps = message.steps
  return (
    <Trace>
      <TraceCollapsible open={open} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger className="max-md:min-h-11">
          <TraceLine status={status}>
            <TraceIcon>
              {status === "running" ? <LoaderCircleIcon className="animate-spin" /> : <CircleCheckIcon />}
            </TraceIcon>
            <TraceTitle>{summary(steps.length, running, message.status === "stopped")}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent keepMounted>
          <Trace>
            {steps.map((step) => (
              <TraceLine key={step.id} status={step.status === "running" ? "running" : undefined}>
                <TraceIcon>
                  {step.status === "running" ? <LoaderCircleIcon className="animate-spin" /> : <CircleCheckIcon />}
                </TraceIcon>
                <TraceTitle>{step.title}</TraceTitle>
              </TraceLine>
            ))}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  )
}

function summary(count: number, running: boolean, stopped: boolean) {
  const noun = count === 1 ? "step" : "steps"
  if (running) return "Working"
  if (stopped) return `Stopped after ${count} ${noun}`
  return `Worked in ${count} ${noun}`
}

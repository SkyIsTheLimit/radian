import { RadianIcon } from '#/components/RadianIcon'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '#/components/ui/collapsible'
import type { ActivityStep } from '../conversation-activity'

export function ConversationActivity({ steps, running }: { steps: ActivityStep[]; running: boolean }) {
  const active = running && steps.some((step) => step.pending)
  const label = `Worked in ${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`
  return (
    <Collapsible defaultOpen className="flex w-full max-w-[432px] flex-col gap-2 text-muted-foreground">
      <CollapsibleTrigger className="group/trace flex w-fit items-center gap-2 rounded-sm text-left text-sm leading-5 focus-visible:ring-2 focus-visible:ring-ring">
        <RadianIcon name={active ? 'spinner' : 'activity-done'} className={active ? 'motion-safe:animate-spin' : undefined} />
        {active ? 'Working…' : label}
        <RadianIcon name="activity-chevron" className="rotate-180 group-data-[panel-open]/trace:rotate-0" />
      </CollapsibleTrigger>
      <CollapsibleContent className="flex w-full max-w-[354px] flex-col gap-[7px] pl-6">
        <ol className="flex flex-col gap-[7px]">
          {steps.map((step, index) => (
            <li key={index} className="flex min-w-0 flex-col gap-1">
              {step.detail ? (
                <details>
                  <summary className="flex min-w-0 cursor-pointer list-none items-start gap-2 text-sm leading-5">
                    <RadianIcon name={step.icon} className="mt-0.5 shrink-0" />
                    {step.label}
                  </summary>
                  <p className="max-h-32 overflow-auto whitespace-pre-wrap wrap-break-word pl-6 text-[13px] leading-[18px]">{step.detail}</p>
                </details>
              ) : (
                <span className="flex min-w-0 items-start gap-2 text-sm leading-5">
                  <RadianIcon name={step.icon} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 wrap-break-word">
                    {step.label}{step.failed && ' · Failed'}
                  </span>
                </span>
              )}
              {step.output && (step.icon === 'activity-terminal' || step.failed ? (
                <pre className="ml-6 max-h-48 overflow-auto whitespace-pre-wrap wrap-break-word rounded-md border border-border bg-card px-2.5 py-2 text-xs text-foreground">{step.output}</pre>
              ) : (
                <details className="pl-6 text-xs">
                  <summary className="cursor-pointer">Output</summary>
                  <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap wrap-break-word rounded-md border border-border bg-card px-2.5 py-2 text-foreground">{step.output}</pre>
                </details>
              ))}
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  )
}

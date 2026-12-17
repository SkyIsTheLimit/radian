import { ArrowUpFromDot, ChevronUp, CornerRightUp } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import type { PromptDelivery } from '#/server/sessions/sessions.functions'

const actions = {
  followUp: { Icon: CornerRightUp, label: 'Follow up' },
  steer: { Icon: ArrowUpFromDot, label: 'Steer' },
} as const

export function DraftDeliveryButton({ delivery, onDeliveryChange }: {
  delivery: PromptDelivery
  onDeliveryChange: (delivery: PromptDelivery) => void
}) {
  const { Icon } = actions[delivery]
  return (
    <div role="group" aria-label="Send during reply" className="inline-flex items-center">
      <Button type="submit" size="icon" aria-label={delivery === 'followUp' ? 'Send follow up' : 'Steer'}
        className="rounded-l-full rounded-r-none">
        <Icon />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" size="icon" aria-label="Choose how to send"
          className="w-7 rounded-l-none rounded-r-full border-l-primary-foreground/20" />}>
          <ChevronUp />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" sideOffset={6} className="min-w-36">
          <DropdownMenuRadioGroup value={delivery} onValueChange={(value) => {
            if (value === 'followUp' || value === 'steer') onDeliveryChange(value)
          }}>
            <DropdownMenuRadioItem closeOnClick className="whitespace-nowrap" value="followUp"><CornerRightUp />{actions.followUp.label}</DropdownMenuRadioItem>
            <DropdownMenuRadioItem closeOnClick className="whitespace-nowrap" value="steer"><ArrowUpFromDot />{actions.steer.label}</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

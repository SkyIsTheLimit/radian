import { CheckIcon, ChevronDownIcon } from "lucide-react"
import { MODEL_CATALOG } from "@/domains/coding-sessions/model/session"
import { Button } from "@/shared/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu"

export function ModelMenu({
  label,
  providerId,
  modelId,
  onSelect,
}: {
  label: string
  providerId: string
  modelId: string
  onSelect: (providerId: string, modelId: string) => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="ghost" size="sm" className="max-w-[46vw] min-w-0 md:max-w-56" />}
      >
        <span className="truncate">{label}</span>
        <ChevronDownIcon data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-48">
        {MODEL_CATALOG.map((provider) => (
          <DropdownMenuSub key={provider.id}>
            <DropdownMenuSubTrigger className="max-md:min-h-11">{provider.label}</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuGroup>
                {provider.models.map((model) => (
                  <DropdownMenuItem
                    key={model.id}
                    className="max-md:min-h-11"
                    onPointerDown={() => onSelect(provider.id, model.id)}
                    onClick={() => onSelect(provider.id, model.id)}
                  >
                    {provider.id === providerId && model.id === modelId ? <CheckIcon /> : null}
                    {model.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

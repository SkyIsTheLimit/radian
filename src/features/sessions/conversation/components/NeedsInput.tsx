import { useState } from 'react'
import type { RpcExtensionUIRequest, RpcExtensionUIResponse } from '@earendil-works/pi-coding-agent'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'

type InputRequest = Extract<RpcExtensionUIRequest, { method: 'select' | 'confirm' | 'input' | 'editor' }>

const methodLabel = {
  select: 'Single choice',
  confirm: 'Confirmation',
  input: 'Text input',
  editor: 'Editor',
}

export function NeedsInput({ request, onAnswer, disabled, error }: {
  request: InputRequest
  onAnswer: (answer: RpcExtensionUIResponse) => void
  disabled?: boolean
  error?: string
}) {
  const [value, setValue] = useState(request.method === 'editor' ? request.prefill ?? '' : '')
  return (
    <Alert className="gap-2 rounded-lg border-border bg-card px-4 py-3" role="status">
      <p className="text-xs text-muted-foreground">Needs input · {methodLabel[request.method]}</p>
      <AlertTitle>{request.title}</AlertTitle>
      {request.method === 'confirm' && <AlertDescription>{request.message}</AlertDescription>}
      <form className="flex flex-col gap-2" onSubmit={(event) => {
        event.preventDefault()
        if (request.method === 'input' || request.method === 'editor') {
          onAnswer({ type: 'extension_ui_response', id: request.id, value })
        }
      }}>
        {request.method === 'input' && (
          <Input aria-label={request.title} placeholder={request.placeholder} value={value} onChange={(event) => setValue(event.target.value)} />
        )}
        {request.method === 'editor' && (
          <Textarea aria-label={request.title} value={value} onChange={(event) => setValue(event.target.value)} />
        )}
        <div className="flex flex-wrap gap-2">
          {request.method === 'select' && request.options.map((option, index) => (
            <Button type="button" size="sm" key={index} disabled={disabled}
              onClick={() => onAnswer({ type: 'extension_ui_response', id: request.id, value: option })}>
              {option}
            </Button>
          ))}
          {request.method === 'confirm' && (
            <>
              <Button type="button" size="sm" disabled={disabled}
                onClick={() => onAnswer({ type: 'extension_ui_response', id: request.id, confirmed: true })}>
                Confirm
              </Button>
              <Button type="button" size="sm" variant="outline" disabled={disabled}
                onClick={() => onAnswer({ type: 'extension_ui_response', id: request.id, confirmed: false })}>
                Cancel
              </Button>
            </>
          )}
          {(request.method === 'input' || request.method === 'editor') && (
            <>
              <Button type="submit" size="sm" disabled={disabled}>Submit</Button>
              <Button type="button" size="sm" variant="outline" disabled={disabled}
                onClick={() => onAnswer({ type: 'extension_ui_response', id: request.id, cancelled: true })}>
                Cancel
              </Button>
            </>
          )}
        </div>
      </form>
      {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    </Alert>
  )
}

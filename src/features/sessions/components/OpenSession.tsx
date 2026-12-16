import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AgentSettings } from '#/features/settings/components/AgentSettings'
import { SessionModelSelector } from './SessionModelSelector'
import { sessionQuery } from '../queries'
import { useSendPrompt, useStopRun } from '../mutations'
import { useRunEvents } from '../conversation/hooks/use-run-events'
import { Composer } from '../conversation/components/Composer'
import { ConversationTranscript } from '../conversation/components/ConversationTranscript'
import type { DisplayMessage } from '../conversation/components/ConversationMessage'
import { MobileSessionHeader } from './MobileSessionHeader'
import { SessionFolderPicker } from './SessionFolderPicker'

export function OpenSession({ id }: { id: string }) {
  const query = useQuery(sessionQuery(id))
  const send = useSendPrompt(id)
  const stop = useStopRun(id)
  const [draft, setDraft] = useState('')
  const snapshot = query.data
  const live = useRunEvents(id, snapshot?.runId)
  if (query.isPending) return <p className="p-6 text-sm text-muted-foreground">Opening session…</p>
  if (!snapshot) return <p role="alert" className="p-6 text-sm text-destructive">{query.error?.message}</p>

  const messages: DisplayMessage[] = JSON.parse(snapshot.messagesJson)
  for (const message of live) {
    const existing = messages.findIndex((saved) => saved.role === message.role && saved.timestamp === message.timestamp)
    const rendered = message as DisplayMessage
    if (existing < 0) messages.push(rendered)
    else messages[existing] = rendered
  }
  const folder = <SessionFolderPicker activePath={snapshot.folderPath} />
  return (
    <>
      <MobileSessionHeader id={id} folderPath={snapshot.folderPath} />
      {messages.length || snapshot.isStreaming
        ? <ConversationTranscript messages={messages} running={snapshot.isStreaming} failed={snapshot.runFailed} />
        : (
          <div className="flex flex-1 items-center justify-center px-6 pb-4 md:pt-8">
            <div className="text-center">
              <h1 className="text-xl font-semibold md:text-[28px]">New session</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">What would you like to work on?</p>
            </div>
          </div>
        )}
      <Composer
        draft={draft} onDraftChange={setDraft} running={snapshot.isStreaming} disabled={send.isPending || stop.isPending}
        onSend={() => {
          const text = draft
          send.mutate(text, {
            onSuccess: () => setDraft((current) => current === text ? '' : current),
          })
        }}
        onStop={() => stop.mutate(undefined, {
          onSuccess: ({ pending }) => setDraft((current) => [...pending, current].filter(Boolean).join('\n\n')),
        })}
        error={send.error?.message ?? stop.error?.message}
        folder={folder}
        tools={<><SessionModelSelector key={id} id={id} /><AgentSettings folderPath={snapshot.folderPath} /></>}
      />
    </>
  )
}

import { useEffect, useState } from 'react'
import { AgentSettings } from '#/features/settings/components/AgentSettings'
import { AttachmentDraftList } from '../conversation/components/AttachmentDraftList'
import { AttachmentPicker } from '../conversation/components/AttachmentPicker'
import { useAttachmentHandoff } from '../conversation/attachment-handoff'
import { SessionModelSelector } from './SessionModelSelector'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { sessionQuery } from '../queries'
import { useAnswerInput, useSendPrompt, useStopRun } from '../mutations'
import { useRunEvents } from '../conversation/hooks/use-run-events'
import { NeedsInput } from '../conversation/components/NeedsInput'
import { Composer } from '../conversation/components/Composer'
import { ConversationTranscript } from '../conversation/components/ConversationTranscript'
import type { DisplayMessage } from '../conversation/components/ConversationMessage'
import { MobileSessionHeader } from './MobileSessionHeader'
import { BranchControls } from '../branches/BranchControls'
import { BranchFileTree } from '../branches/BranchFileTree'
import { BranchPreviewBar } from '../branches/BranchPreviewBar'
import { BranchSidebar } from '../branches/BranchSidebar'
import { branchDraftKey } from '../branches/branch-queries'
import { findBranchDestinations, getMessageEntryIds } from '../branches/branch-model'
import type { BranchDraft } from '../branches/branch-model'
import { useSessionBranches } from '../branches/use-session-branches'
import { SessionFolderPicker } from './SessionFolderPicker'

export function OpenSession({ id }: { id: string }) {
  const query = useQuery(sessionQuery(id))
  const send = useSendPrompt(id)
  const answer = useAnswerInput(id)
  const stop = useStopRun(id)
  const client = useQueryClient()
  const [draft, setDraft] = useState(() => client.getQueryData<BranchDraft>(branchDraftKey(id))?.text ?? '')
  const [draftMarker, setDraftMarker] = useState(() => client.getQueryData<BranchDraft>(branchDraftKey(id))?.kind)
  const branchState = useSessionBranches(id, text => {
    setDraftMarker('branch')
    if (text) setDraft(current => current && current !== text ? `${text}\n\n${current}` : text)
  })
  const { pending, clear } = useAttachmentHandoff()
  const [images, setImages] = useState(() => pending?.id === id ? pending.images : [])
  useEffect(() => clear(id), [clear, id])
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
  const { branches, preview, entryId, change } = branchState
  const destinations = branches.data ? findBranchDestinations(branches.data) : []
  const tree = <BranchFileTree destinations={destinations} pending={branches.isPending}
    error={branches.error?.message} previewId={entryId} busy={snapshot.isStreaming}
    onSelect={target => { if (!snapshot.isStreaming) branchState.startPreview(target) }} />
  const folder = (
    <div className="flex items-center justify-between gap-3">
      <SessionFolderPicker activePath={snapshot.folderPath} />
      <BranchControls hasBranches={destinations.length > 0 || draftMarker === 'branch'}
        desktopOpen={branchState.desktopOpen} mobileOpen={branchState.mobileOpen}
        onDesktopToggle={branchState.toggleDesktop} onMobileToggle={branchState.setMobileOpen}>
        {tree}
      </BranchControls>
    </div>
  )
  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileSessionHeader id={id} folderPath={snapshot.folderPath} title={draftMarker === 'fork' ? 'New session' : undefined} />
        {entryId && <BranchPreviewBar pending={preview.isPending} applying={change.isPending}
          error={preview.error?.message ?? change.error?.message}
          onContinue={preview.data && !snapshot.isStreaming ? () => change.mutate({ action: 'branch', entryId }) : undefined}
          onDismiss={branchState.dismissPreview} />}
        {entryId
          ? <ConversationTranscript key="preview" messages={preview.data ? JSON.parse(preview.data.messagesJson) : []} running={false} />
          : messages.length || snapshot.isStreaming || snapshot.runFailed || draftMarker
          ? <ConversationTranscript messages={messages} running={snapshot.isStreaming} failed={snapshot.runFailed && !draftMarker} draftMarker={draftMarker}
              input={snapshot.pendingInput.length ? snapshot.pendingInput.map(request => (
                <NeedsInput key={request.id} request={request} onAnswer={answer.mutate}
                  disabled={answer.isPending || stop.isPending}
                  error={answer.variables?.id === request.id ? answer.error?.message : undefined}
                />
              )) : undefined}
              actions={{
                entryIds: getMessageEntryIds(messages, branches.data),
                disabled: change.isPending,
                branchDisabled: snapshot.isStreaming,
                forkDisabled: snapshot.pendingInput.length > 0,
                onBranch: entryId => { if (!snapshot.isStreaming) change.mutate({ action: 'branch', entryId }) },
                onFork: entryId => change.mutate({ action: 'fork', entryId }),
              }}
            />
          : (
            <div className="flex flex-1 items-center justify-center px-6 pb-4 md:pt-8">
              <div className="text-center">
                <h1 className="text-xl font-semibold md:text-[28px]">New session</h1>
                <p className="mt-1.5 text-sm text-muted-foreground">What would you like to work on?</p>
              </div>
            </div>
          )}
        {!entryId && change.error && <div className="mx-auto mb-2 w-full max-w-[808px] px-6">
          <Alert variant="destructive"><AlertDescription>{change.error.message}</AlertDescription></Alert>
        </div>}
        <Composer
          draft={draft} onDraftChange={text => {
            setDraft(text)
            if (draftMarker === 'fork') client.setQueryData<BranchDraft>(branchDraftKey(id), { kind: 'fork', text })
          }} running={snapshot.isStreaming && !entryId}
          readOnly={Boolean(entryId)} disabled={send.isPending || stop.isPending || change.isPending || (snapshot.pendingInput.length > 0 && !snapshot.canFollowUp)}
          onSend={(delivery) => {
            if (snapshot.isStreaming && images.length) return
            const text = draft
            send.mutate({ prompt: text, images, delivery }, {
              onSuccess: () => {
                setDraft((current) => current === text ? '' : current)
                setImages(current => current.filter(image => !images.some(sent => sent.id === image.id)))
                setDraftMarker(undefined)
                client.removeQueries({ queryKey: branchDraftKey(id) })
              },
            })
          }}
          onStop={() => stop.mutate(undefined, {
            onSuccess: ({ pending }) => setDraft((current) => [...pending, current].filter(Boolean).join('\n\n')),
          })}
          error={send.error?.message ?? stop.error?.message}
          folder={folder}
          hasAttachments={images.length > 0}
          attachments={<AttachmentDraftList images={images} onRemove={imageId => {
            if (!entryId) setImages(current => current.filter(image => image.id !== imageId))
          }} />}
          tools={<>
            <AttachmentPicker images={images} disabled={send.isPending || Boolean(entryId)}
              onAdd={added => setImages(current => [...current, ...added])} />
            <SessionModelSelector key={id} id={id} />
            <AgentSettings folderPath={snapshot.folderPath} />
          </>}
        />
      </div>
      {branchState.desktopOpen && <BranchSidebar>{tree}</BranchSidebar>}
    </div>
  )
}

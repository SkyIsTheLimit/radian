import { Composer } from '../conversation/components/Composer'
import { MobileSessionHeader } from './MobileSessionHeader'
import { SessionFolderPicker } from './SessionFolderPicker'

export function NewSession() {
  return (
    <>
      <MobileSessionHeader />
      <div className="flex flex-1 items-center justify-center px-6 pb-4 md:pt-8">
        <div className="text-center">
          <h1 className="text-xl font-semibold md:text-[28px]">New session</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Select a folder below to start a session.</p>
        </div>
      </div>
      <Composer
        draft="" onDraftChange={() => {}} onSend={() => {}}
        readOnly folder={<SessionFolderPicker />}
      />
    </>
  )
}

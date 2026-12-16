import { AttachmentHandoff } from '#/features/sessions/conversation/components/AttachmentHandoff'
import { Outlet } from '@tanstack/react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { SessionSidebar } from '#/features/sessions/components/SessionSidebar'
import { createQueryClient } from '#/lib/query-client'

export function RadianShell() {
  const [client] = useState(createQueryClient)
  return (
    <QueryClientProvider client={client}>
      <div className="flex h-dvh w-full overflow-hidden">
        <SessionSidebar />
        <main className="relative flex min-w-0 flex-1 flex-col">
          <AttachmentHandoff><Outlet /></AttachmentHandoff>
        </main>
      </div>
    </QueryClientProvider>
  )
}

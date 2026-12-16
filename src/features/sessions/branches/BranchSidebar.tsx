import type { ReactNode } from 'react'

export function BranchSidebar({ children }: { children: ReactNode }) {
  return (
    <aside id="session-branches" aria-label="Branches" className="hidden w-88 shrink-0 flex-col gap-4 overflow-y-auto border-l bg-card p-6 lg:flex">
      <h2 className="font-medium">Branches</h2>
      {children}
    </aside>
  )
}

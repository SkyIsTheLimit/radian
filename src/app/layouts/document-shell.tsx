import type { ReactNode } from "react"
import { HeadContent, Scripts } from "@tanstack/react-router"

export function DocumentShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark scheme-dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

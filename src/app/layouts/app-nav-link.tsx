import { Link } from "@tanstack/react-router"

const linkClass =
  "rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground max-md:flex max-md:min-h-11 max-md:items-center"

export function AppNavLink({
  to,
  label,
}: {
  to: "/chat" | "/projects" | "/settings" | "/instructions" | "/resources" | "/trust"
  label: string
}) {
  return (
    <Link
      to={to}
      className={linkClass}
      activeProps={{ className: `${linkClass} bg-accent font-medium text-accent-foreground` }}
      activeOptions={{ exact: true }}
    >
      {label}
    </Link>
  )
}

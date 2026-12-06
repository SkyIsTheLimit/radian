import { AppNavLink } from "./app-nav-link"

const LINKS = [
  { to: "/chat", label: "Session" },
  { to: "/projects", label: "Projects" },
  { to: "/settings", label: "Settings" },
  { to: "/instructions", label: "Instructions" },
  { to: "/resources", label: "Loaded" },
  { to: "/trust", label: "Trust" },
] as const

export function AppNav() {
  return (
    <nav className="flex flex-col gap-1 px-3 pb-4">
      {LINKS.map((link) => (
        <AppNavLink key={link.to} to={link.to} label={link.label} />
      ))}
    </nav>
  )
}

import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@/shared/ui/button"

export function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-medium tracking-tight text-balance">That page is not in Radian</h1>
      <p className="max-w-xl text-sm text-muted-foreground">
        Projects, settings, instruction files, loaded resources, and trust decisions are the pages in this app.
      </p>
      <Link to="/projects" className={buttonVariants()}>
        Back to projects
      </Link>
    </div>
  )
}

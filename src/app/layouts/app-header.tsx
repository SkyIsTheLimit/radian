import { useRouterState } from "@tanstack/react-router"
import { MenuIcon } from "lucide-react"
import { Button } from "@/shared/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/shared/ui/sheet"
import { AppNav } from "./app-nav"

export function AppHeader() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  return (
    <header className="flex items-center gap-3 border-b px-4 py-3 md:hidden">
      <Sheet key={pathname}>
        <SheetTrigger asChild>
          <Button type="button" variant="outline" className="md:hidden">
            <MenuIcon data-icon="inline-start" />
            Menu
          </Button>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>Radian</SheetTitle>
            <SheetDescription>Working context for Pi</SheetDescription>
          </SheetHeader>
          <AppNav />
        </SheetContent>
      </Sheet>
      <p className="text-base font-medium tracking-tight">Radian</p>
    </header>
  )
}

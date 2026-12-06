export function SessionHeader({ title }: { title: string }) {
  return (
    <header className="pointer-events-none fixed top-[4.25rem] right-0 left-0 z-20 md:top-0 md:left-56">
      <div className="pointer-events-auto bg-background/80 px-4 py-3 backdrop-blur-md">
        <h1 className="mx-auto max-w-3xl truncate text-base font-medium tracking-tight">{title}</h1>
      </div>
    </header>
  )
}

import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: Home,
})

export function Home() {
  return (
    <main className="p-6">
      <h1>Hello world</h1>
    </main>
  )
}

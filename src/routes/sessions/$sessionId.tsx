import { createFileRoute } from '@tanstack/react-router'
import { OpenSession } from '#/features/sessions/components/OpenSession'

export const Route = createFileRoute('/sessions/$sessionId')({ component: SessionPage })

function SessionPage() {
  const { sessionId } = Route.useParams()
  return <OpenSession key={sessionId} id={sessionId} />
}

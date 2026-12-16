import { createFileRoute } from '@tanstack/react-router'
import { NewSession } from '#/features/sessions/components/NewSession'

export const Route = createFileRoute('/sessions/new')({ component: NewSession })

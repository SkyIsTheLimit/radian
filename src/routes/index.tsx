import { createFileRoute } from '@tanstack/react-router'
import { Overview } from '#/features/sessions/components/Overview'

export const Route = createFileRoute('/')({ component: Overview })

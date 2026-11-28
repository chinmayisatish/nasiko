import { createFileRoute } from '@tanstack/react-router'
import { SwitchSafeIntelligencePage } from '@nasiko/features/switchsafe/IntelligencePage'

export const Route = createFileRoute('/_app/switchsafe/intelligence')({
  component: SwitchSafeIntelligencePage,
})

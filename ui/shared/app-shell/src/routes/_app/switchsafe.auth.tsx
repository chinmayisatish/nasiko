import { createFileRoute } from '@tanstack/react-router'
import { SwitchSafeAuthPage } from '@nasiko/features/switchsafe/AuthPage'

export const Route = createFileRoute('/_app/switchsafe/auth')({
  component: SwitchSafeAuthPage,
})

import { createFileRoute } from '@tanstack/react-router'
import { SwitchSafeSettingsPage } from '@nasiko/features/switchsafe/SettingsPage'

export const Route = createFileRoute('/_app/switchsafe/settings')({
  component: SwitchSafeSettingsPage,
})

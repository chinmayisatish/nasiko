import { createFileRoute } from '@tanstack/react-router'
import { SwitchSafeDashboardPage } from '@nasiko/features/switchsafe/DashboardPage'

export const Route = createFileRoute('/_app/switchsafe/')({
  component: SwitchSafeDashboardPage,
})

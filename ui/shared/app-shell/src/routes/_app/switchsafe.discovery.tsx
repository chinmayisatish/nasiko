import { createFileRoute } from '@tanstack/react-router'
import { SwitchSafeDiscoveryPage } from '@nasiko/features/switchsafe/DiscoveryPage'

export const Route = createFileRoute('/_app/switchsafe/discovery')({
  component: SwitchSafeDiscoveryPage,
})

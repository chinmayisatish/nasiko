import { createFileRoute } from '@tanstack/react-router'
import { SwitchSafeComparePage } from '@nasiko/features/switchsafe/ComparePage'

export const Route = createFileRoute('/_app/switchsafe/compare')({
  component: SwitchSafeComparePage,
})

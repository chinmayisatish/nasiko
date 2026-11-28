import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiData } from '@nasiko/data-access/client'
import type {
  AccountProfile,
  AutopilotDecision,
  AutopilotPolicy,
  BattleRecord,
  CatalogEntry,
  ConnectorStatus,
  CustomBenchmark,
  LeaderboardRow,
  PrivacyScanResult,
  ProjectMemory,
  RecommendationRequest,
  RecommendationResponse,
  SessionInfo,
  SwitchSafeSettings,
  SwitchSafetyRequest,
  SwitchSafetyResult,
  VisionAnalyzeResponse,
  VoiceConfigResponse,
} from './types'

export const switchSafeKeys = {
  all: ['switchsafe'] as const,
  catalog: ['switchsafe', 'catalog'] as const,
  battles: ['switchsafe', 'battles'] as const,
  benchmarks: ['switchsafe', 'benchmarks'] as const,
  settings: ['switchsafe', 'settings'] as const,
  autopilot: ['switchsafe', 'autopilot'] as const,
  projects: ['switchsafe', 'projects'] as const,
  authMe: ['switchsafe', 'auth', 'me'] as const,
  authSessions: ['switchsafe', 'auth', 'sessions'] as const,
  voiceConfig: ['switchsafe', 'voice', 'config'] as const,
  connectors: ['switchsafe', 'connectors'] as const,
  leaderboard: ['switchsafe', 'leaderboard'] as const,
}

const jsonReq = (method: 'POST' | 'PUT', body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export function useSwitchSafeCatalog() {
  return useQuery({
    queryKey: switchSafeKeys.catalog,
    queryFn: ({ signal }) => apiData<CatalogEntry[]>('/api/switchsafe/catalog', { signal }),
  })
}

export function useSwitchSafeBattles() {
  return useQuery({
    queryKey: switchSafeKeys.battles,
    queryFn: ({ signal }) => apiData<BattleRecord[]>('/api/switchsafe/battles', { signal }),
  })
}

export function useSwitchSafeBenchmarks() {
  return useQuery({
    queryKey: switchSafeKeys.benchmarks,
    queryFn: ({ signal }) =>
      apiData<CustomBenchmark[]>('/api/switchsafe/benchmarks', { signal }),
  })
}

export function useSwitchSafeSettings() {
  return useQuery({
    queryKey: switchSafeKeys.settings,
    queryFn: ({ signal }) => apiData<SwitchSafeSettings>('/api/switchsafe/settings', { signal }),
  })
}

export function useUpdateSwitchSafeSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (s: SwitchSafeSettings) =>
      apiData<SwitchSafeSettings>('/api/switchsafe/settings', jsonReq('PUT', s)),
    onSuccess: (d) => qc.setQueryData(switchSafeKeys.settings, d),
  })
}

export function useEvaluateSwitchSafety() {
  return useMutation({
    mutationFn: (req: SwitchSafetyRequest) =>
      apiData<SwitchSafetyResult>('/api/switchsafe/switch-safety', jsonReq('POST', req)),
  })
}

export function useRecommendModels() {
  return useMutation({
    mutationFn: (req: RecommendationRequest) =>
      apiData<RecommendationResponse>('/api/switchsafe/recommend', jsonReq('POST', req)),
  })
}

export function useCreateBattle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: {
      title: string
      task_prompt: string
      language: string
      task_category: string
      models: string[]
    }) => apiData<{ id: string }>('/api/switchsafe/battles', jsonReq('POST', req)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.battles }),
  })
}

export function useCreateBenchmark() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: {
      name: string
      description: string
      language: string
      task_category: string
      tasks: { id: string; title: string; language: string }[]
    }) => apiData<{ id: string }>('/api/switchsafe/benchmarks', jsonReq('POST', req)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.benchmarks }),
  })
}

export function useAutopilotPolicy() {
  return useQuery({
    queryKey: switchSafeKeys.autopilot,
    queryFn: ({ signal }) => apiData<AutopilotPolicy>('/api/switchsafe/autopilot', { signal }),
  })
}

export function useUpdateAutopilotPolicy() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (p: AutopilotPolicy) =>
      apiData<AutopilotPolicy>('/api/switchsafe/autopilot', jsonReq('PUT', p)),
    onSuccess: (d) => qc.setQueryData(switchSafeKeys.autopilot, d),
  })
}

export function useRouteTask() {
  return useMutation({
    mutationFn: (req: { task_prompt: string; language: string }) =>
      apiData<AutopilotDecision>('/api/switchsafe/autopilot/route', jsonReq('POST', req)),
  })
}

export function useProjects() {
  return useQuery({
    queryKey: switchSafeKeys.projects,
    queryFn: ({ signal }) => apiData<ProjectMemory[]>('/api/switchsafe/projects', { signal }),
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: {
      name: string
      architecture_notes: string
      coding_preferences: string
      instructions: string
    }) => apiData<{ id: string }>('/api/switchsafe/projects', jsonReq('POST', req)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.projects }),
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiData<{ deleted: boolean }>(`/api/switchsafe/projects/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.projects }),
  })
}

export function usePrivacyScan() {
  return useMutation({
    mutationFn: (content: string) =>
      apiData<PrivacyScanResult>('/api/switchsafe/privacy/scan', jsonReq('POST', { content })),
  })
}

export function useSwitchSafeAccount() {
  return useQuery({
    queryKey: switchSafeKeys.authMe,
    queryFn: ({ signal }) => apiData<AccountProfile>('/api/switchsafe/auth/me', { signal }),
  })
}

export function useSwitchSafeSessions() {
  return useQuery({
    queryKey: switchSafeKeys.authSessions,
    queryFn: ({ signal }) => apiData<SessionInfo[]>('/api/switchsafe/auth/sessions', { signal }),
  })
}

export function useRegisterAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: { email?: string; phone_e164?: string; password?: string }) =>
      apiData<{ registered: boolean }>('/api/switchsafe/auth/register', jsonReq('POST', req)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.authMe }),
  })
}

export function useSendOtp() {
  return useMutation({
    mutationFn: (req: { target: string; purpose: 'login' | 'verify' | 'reset' }) =>
      apiData<{ sent: boolean; expires_in_secs: number }>(
        '/api/switchsafe/auth/otp/send',
        jsonReq('POST', req),
      ),
  })
}

export function useVerifyOtp() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (req: { target: string; code: string }) =>
      apiData<{ verified: boolean }>('/api/switchsafe/auth/otp/verify', jsonReq('POST', req)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.authMe }),
  })
}

export function useLogoutAllDevices() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiData<{ revoked_all: boolean }>('/api/switchsafe/auth/logout-all', { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.authSessions }),
  })
}

export function useDeleteAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiData<{ deleted: boolean }>('/api/switchsafe/auth/account', { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: switchSafeKeys.authMe }),
  })
}

export function useVoiceConfig() {
  return useQuery({
    queryKey: switchSafeKeys.voiceConfig,
    queryFn: ({ signal }) =>
      apiData<VoiceConfigResponse>('/api/switchsafe/voice/config', { signal }),
  })
}

export function useAssistantChat() {
  return useMutation({
    mutationFn: (req: { message: string; current_page: string }) =>
      apiData<{ reply: string; mode: string; provenance: string }>(
        '/api/switchsafe/assistant/chat',
        jsonReq('POST', req),
      ),
  })
}

export function useVisionAnalyze() {
  return useMutation({
    mutationFn: (req: { image_base64: string; prompt: string; consent_granted: boolean }) =>
      apiData<VisionAnalyzeResponse>('/api/switchsafe/vision/analyze', jsonReq('POST', req)),
  })
}

export function useConnectors() {
  return useQuery({
    queryKey: switchSafeKeys.connectors,
    queryFn: ({ signal }) => apiData<ConnectorStatus[]>('/api/switchsafe/connectors', { signal }),
  })
}

export function useLeaderboard() {
  return useQuery({
    queryKey: switchSafeKeys.leaderboard,
    queryFn: ({ signal }) => apiData<LeaderboardRow[]>('/api/switchsafe/leaderboard', { signal }),
  })
}

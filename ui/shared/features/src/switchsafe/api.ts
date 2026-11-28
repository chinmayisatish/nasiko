import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiData } from '@nasiko/data-access/client'
import type {
  BattleRecord,
  CatalogEntry,
  CustomBenchmark,
  RecommendationRequest,
  RecommendationResponse,
  SwitchSafeSettings,
  SwitchSafetyRequest,
  SwitchSafetyResult,
} from './types'

export const switchSafeKeys = {
  all: ['switchsafe'] as const,
  catalog: ['switchsafe', 'catalog'] as const,
  battles: ['switchsafe', 'battles'] as const,
  benchmarks: ['switchsafe', 'benchmarks'] as const,
  settings: ['switchsafe', 'settings'] as const,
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

import { describe, expect, it } from 'vitest'
import { evaluateSwitchSafetyLocal, wilsonCi95 } from './safety'

describe('SwitchSafe Safety Engine', () => {
  it('never marks a switch safe when sample size is below minimum', () => {
    const res = evaluateSwitchSafetyLocal({
      baseline_model: 'Claude Opus 4.6',
      candidate_model: 'Claude 3.5 Sonnet',
      baseline_resolved: 5,
      baseline_total: 5,
      baseline_cost_usd: 5.0,
      candidate_resolved: 5,
      candidate_total: 5,
      candidate_cost_usd: 2.0,
      min_sample_size: 10,
      max_quality_drop_pct: 5.0,
      expected_monthly_tasks: 1000,
    })
    expect(res.verdict).toBe('INSUFFICIENT_EVIDENCE')
  })

  it('returns SAFE_TO_SWITCH when candidate matches quality and saves cost', () => {
    const res = evaluateSwitchSafetyLocal({
      baseline_model: 'Claude Opus 4.6',
      candidate_model: 'Claude 3.5 Sonnet',
      baseline_resolved: 23,
      baseline_total: 25,
      baseline_cost_usd: 12.5,
      candidate_resolved: 23,
      candidate_total: 25,
      candidate_cost_usd: 3.75,
      min_sample_size: 10,
      max_quality_drop_pct: 5.0,
      expected_monthly_tasks: 1000,
    })
    expect(res.verdict).toBe('SAFE_TO_SWITCH')
    expect(res.cost_savings_pct).toBeGreaterThan(60)
    expect(res.expected_monthly_savings_usd).toBeGreaterThan(0)
  })

  it('returns DO_NOT_SWITCH when quality drops beyond threshold', () => {
    const res = evaluateSwitchSafetyLocal({
      baseline_model: 'Claude Opus 4.6',
      candidate_model: 'GPT-4o mini',
      baseline_resolved: 23,
      baseline_total: 25,
      baseline_cost_usd: 12.5,
      candidate_resolved: 15,
      candidate_total: 25,
      candidate_cost_usd: 1.5,
      min_sample_size: 10,
      max_quality_drop_pct: 5.0,
      expected_monthly_tasks: 1000,
    })
    expect(res.verdict).toBe('DO_NOT_SWITCH')
  })

  it('computes bounded 95% Wilson confidence intervals', () => {
    const [low, high] = wilsonCi95(23, 25)
    expect(low).toBeGreaterThan(70)
    expect(high).toBeLessThanOrEqual(100)
  })
})

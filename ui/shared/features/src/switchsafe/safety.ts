import type { SwitchSafetyRequest, SwitchSafetyResult, SwitchVerdict } from './types'

const Z_95 = 1.959963984540054

export function wilsonCi95(successes: number, total: number): [number, number] {
  if (total <= 0) return [0, 100]
  const n = total
  const p = Math.min(successes, total) / n
  const z2 = Z_95 * Z_95
  const denom = 1 + z2 / n
  const center = (p + z2 / (2 * n)) / denom
  const margin = (Z_95 * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom
  return [
    Math.max(0, Math.min(100, (center - margin) * 100)),
    Math.max(0, Math.min(100, (center + margin) * 100)),
  ]
}

const round2 = (v: number) => Math.round(v * 100) / 100
const round4 = (v: number) => Math.round(v * 10000) / 10000

export function evaluateSwitchSafetyLocal(req: SwitchSafetyRequest): SwitchSafetyResult {
  const sampleSize = Math.min(req.baseline_total, req.candidate_total)
  const baselineRate = req.baseline_total > 0 ? (req.baseline_resolved / req.baseline_total) * 100 : 0
  const candidateRate =
    req.candidate_total > 0 ? (req.candidate_resolved / req.candidate_total) * 100 : 0
  const deltaPct = candidateRate - baselineRate
  const [ciLow, ciHigh] = wilsonCi95(req.candidate_resolved, req.candidate_total)

  const baselineUnit = req.baseline_total > 0 ? req.baseline_cost_usd / req.baseline_total : 0
  const candidateUnit = req.candidate_total > 0 ? req.candidate_cost_usd / req.candidate_total : 0
  const costSavingsPct = baselineUnit > 0 ? ((baselineUnit - candidateUnit) / baselineUnit) * 100 : 0
  const expectedMonthlySavings = (baselineUnit - candidateUnit) * req.expected_monthly_tasks

  let verdict: SwitchVerdict = 'SAFE_TO_SWITCH'
  let failureRisk = 'low'
  let explanation = ''

  if (sampleSize < req.min_sample_size) {
    verdict = 'INSUFFICIENT_EVIDENCE'
    failureRisk = 'unknown'
    explanation = `Only ${sampleSize} paired tasks evaluated (minimum required: ${req.min_sample_size}). Run more evaluations before deciding to switch.`
  } else if (deltaPct < -req.max_quality_drop_pct) {
    verdict = 'DO_NOT_SWITCH'
    failureRisk = 'high'
    explanation = `${req.candidate_model} resolved ${candidateRate.toFixed(1)}% vs ${baselineRate.toFixed(1)}% for ${req.baseline_model} (${deltaPct.toFixed(1)}% delta, exceeding the -${req.max_quality_drop_pct.toFixed(1)}% threshold).`
  } else if (costSavingsPct <= 0) {
    verdict = 'DO_NOT_SWITCH'
    failureRisk = 'medium'
    explanation = `${req.candidate_model} does not reduce cost (${costSavingsPct.toFixed(1)}% savings) compared to ${req.baseline_model}.`
  } else if (deltaPct < 0) {
    verdict = 'REVIEW_REQUIRED'
    failureRisk = 'medium'
    explanation = `${req.candidate_model} saves ${costSavingsPct.toFixed(1)}% cost with a ${deltaPct.toFixed(1)}% success-rate trade-off (within the -${req.max_quality_drop_pct.toFixed(1)}% limit).`
  } else {
    verdict = 'SAFE_TO_SWITCH'
    failureRisk = 'low'
    explanation = `${req.candidate_model} matched or exceeded ${req.baseline_model} (${candidateRate.toFixed(1)}% vs ${baselineRate.toFixed(1)}%) while reducing cost by ${costSavingsPct.toFixed(1)}% across ${sampleSize} tasks.`
  }

  return {
    baseline_model: req.baseline_model,
    candidate_model: req.candidate_model,
    verdict,
    baseline_success_rate_pct: round2(baselineRate),
    candidate_success_rate_pct: round2(candidateRate),
    success_rate_delta_pct: round2(deltaPct),
    quality_delta_pct: round2(deltaPct),
    ci_95_low_pct: round2(ciLow),
    ci_95_high_pct: round2(ciHigh),
    sample_size: sampleSize,
    min_required_samples: req.min_sample_size,
    cost_savings_pct: round2(costSavingsPct),
    cost_per_successful_baseline_usd:
      req.baseline_resolved > 0 ? round4(req.baseline_cost_usd / req.baseline_resolved) : null,
    cost_per_successful_candidate_usd:
      req.candidate_resolved > 0 ? round4(req.candidate_cost_usd / req.candidate_resolved) : null,
    expected_monthly_savings_usd: round2(expectedMonthlySavings),
    failure_risk: failureRisk,
    explanation,
    provenance: 'measured',
  }
}

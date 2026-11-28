//! Switch Safety Engine: statistical comparison between a baseline model and a
//! cheaper candidate model, enforcing minimum sample sizes and quality thresholds.

use super::types::{DataProvenance, SwitchSafetyRequest, SwitchSafetyResult, SwitchVerdict};

const Z_95: f64 = 1.959_963_984_540_054;

/// Computes the Wilson score 95% confidence interval (in percentage points 0..=100)
/// for `successes` out of `total` trials.
pub fn wilson_ci_95(successes: u32, total: u32) -> (f64, f64) {
    if total == 0 {
        return (0.0, 100.0);
    }
    let n = f64::from(total);
    let p = f64::from(successes.min(total)) / n;
    let z2 = Z_95 * Z_95;
    let denom = 1.0 + z2 / n;
    let center = (p + z2 / (2.0 * n)) / denom;
    let margin = (Z_95 * ((p * (1.0 - p) + z2 / (4.0 * n)) / n).sqrt()) / denom;
    (
        ((center - margin) * 100.0).clamp(0.0, 100.0),
        ((center + margin) * 100.0).clamp(0.0, 100.0),
    )
}

/// Evaluates whether switching from `baseline_model` to `candidate_model` is safe.
/// Never returns `SafeToSwitch` when `sample_size < min_sample_size`.
pub fn evaluate_switch_safety(req: &SwitchSafetyRequest) -> SwitchSafetyResult {
    let sample_size = req.baseline_total.min(req.candidate_total);
    let baseline_rate = rate_pct(req.baseline_resolved, req.baseline_total);
    let candidate_rate = rate_pct(req.candidate_resolved, req.candidate_total);
    let delta_pct = candidate_rate - baseline_rate;

    let (ci_low, ci_high) = wilson_ci_95(req.candidate_resolved, req.candidate_total);

    let baseline_cost_per_success = (req.baseline_resolved > 0)
        .then(|| req.baseline_cost_usd / f64::from(req.baseline_resolved));
    let candidate_cost_per_success = (req.candidate_resolved > 0)
        .then(|| req.candidate_cost_usd / f64::from(req.candidate_resolved));

    let baseline_unit_cost = if req.baseline_total > 0 {
        req.baseline_cost_usd / f64::from(req.baseline_total)
    } else {
        0.0
    };
    let candidate_unit_cost = if req.candidate_total > 0 {
        req.candidate_cost_usd / f64::from(req.candidate_total)
    } else {
        0.0
    };

    let cost_savings_pct = if baseline_unit_cost > 0.0 {
        ((baseline_unit_cost - candidate_unit_cost) / baseline_unit_cost) * 100.0
    } else {
        0.0
    };

    let expected_monthly_savings_usd =
        (baseline_unit_cost - candidate_unit_cost) * f64::from(req.expected_monthly_tasks);

    let (verdict, failure_risk, explanation) = classify_verdict(
        req,
        sample_size,
        baseline_rate,
        candidate_rate,
        delta_pct,
        cost_savings_pct,
    );

    SwitchSafetyResult {
        baseline_model: req.baseline_model.clone(),
        candidate_model: req.candidate_model.clone(),
        verdict,
        baseline_success_rate_pct: round2(baseline_rate),
        candidate_success_rate_pct: round2(candidate_rate),
        success_rate_delta_pct: round2(delta_pct),
        quality_delta_pct: round2(delta_pct),
        ci_95_low_pct: round2(ci_low),
        ci_95_high_pct: round2(ci_high),
        sample_size,
        min_required_samples: req.min_sample_size,
        cost_savings_pct: round2(cost_savings_pct),
        cost_per_successful_baseline_usd: baseline_cost_per_success.map(round4),
        cost_per_successful_candidate_usd: candidate_cost_per_success.map(round4),
        expected_monthly_savings_usd: round2(expected_monthly_savings_usd),
        failure_risk,
        explanation,
        provenance: DataProvenance::Measured,
    }
}

fn classify_verdict(
    req: &SwitchSafetyRequest,
    sample_size: u32,
    baseline_rate: f64,
    candidate_rate: f64,
    delta_pct: f64,
    cost_savings_pct: f64,
) -> (SwitchVerdict, String, String) {
    if sample_size < req.min_sample_size {
        return (
            SwitchVerdict::InsufficientEvidence,
            "unknown".to_string(),
            format!(
                "Only {sample_size} paired tasks evaluated (minimum required: {}). \
                 Run more evaluations before deciding to switch.",
                req.min_sample_size
            ),
        );
    }

    if delta_pct < -req.max_quality_drop_pct {
        return (
            SwitchVerdict::DoNotSwitch,
            "high".to_string(),
            format!(
                "{} resolved {candidate_rate:.1}% vs {baseline_rate:.1}% for {} \
                 ({delta_pct:.1}% delta, exceeding the -{:.1}% threshold).",
                req.candidate_model, req.baseline_model, req.max_quality_drop_pct
            ),
        );
    }

    if cost_savings_pct <= 0.0 {
        return (
            SwitchVerdict::DoNotSwitch,
            "medium".to_string(),
            format!(
                "{} does not reduce cost ({cost_savings_pct:.1}% savings) compared to {}.",
                req.candidate_model, req.baseline_model
            ),
        );
    }

    if delta_pct < 0.0 {
        return (
            SwitchVerdict::ReviewRequired,
            "medium".to_string(),
            format!(
                "{} saves {cost_savings_pct:.1}% cost with a {delta_pct:.1}% success-rate trade-off \
                 (within the -{:.1}% limit). Human review recommended for critical tasks.",
                req.candidate_model, req.max_quality_drop_pct
            ),
        );
    }

    (
        SwitchVerdict::SafeToSwitch,
        "low".to_string(),
        format!(
            "{} matched or exceeded {} ({candidate_rate:.1}% vs {baseline_rate:.1}%) \
             while reducing cost by {cost_savings_pct:.1}% across {sample_size} tasks.",
            req.candidate_model, req.baseline_model
        ),
    )
}

fn rate_pct(resolved: u32, total: u32) -> f64 {
    if total == 0 {
        return 0.0;
    }
    (f64::from(resolved.min(total)) / f64::from(total)) * 100.0
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn round4(v: f64) -> f64 {
    (v * 10_000.0).round() / 10_000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn base_req() -> SwitchSafetyRequest {
        SwitchSafetyRequest {
            baseline_model: "claude-opus-4-6".to_string(),
            candidate_model: "claude-3-5-sonnet".to_string(),
            baseline_resolved: 23,
            baseline_total: 25,
            baseline_cost_usd: 12.50,
            candidate_resolved: 23,
            candidate_total: 25,
            candidate_cost_usd: 3.75,
            min_sample_size: 10,
            max_quality_drop_pct: 5.0,
            expected_monthly_tasks: 1000,
        }
    }

    #[test]
    fn insufficient_samples_never_safe() {
        let mut req = base_req();
        req.baseline_total = 5;
        req.candidate_total = 5;
        req.baseline_resolved = 5;
        req.candidate_resolved = 5;
        let res = evaluate_switch_safety(&req);
        assert_eq!(res.verdict, SwitchVerdict::InsufficientEvidence);
    }

    #[test]
    fn safe_to_switch_when_matched_and_cheaper() {
        let res = evaluate_switch_safety(&base_req());
        assert_eq!(res.verdict, SwitchVerdict::SafeToSwitch);
        assert!(res.cost_savings_pct > 60.0);
        assert!(res.expected_monthly_savings_usd > 0.0);
    }

    #[test]
    fn do_not_switch_when_quality_drop_exceeds_threshold() {
        let mut req = base_req();
        req.candidate_resolved = 15;
        let res = evaluate_switch_safety(&req);
        assert_eq!(res.verdict, SwitchVerdict::DoNotSwitch);
    }

    #[test]
    fn review_required_when_small_quality_tradeoff() {
        let mut req = base_req();
        req.candidate_resolved = 22; // 88% vs 92% -> -4% (within 5% threshold)
        let res = evaluate_switch_safety(&req);
        assert_eq!(res.verdict, SwitchVerdict::ReviewRequired);
    }
}

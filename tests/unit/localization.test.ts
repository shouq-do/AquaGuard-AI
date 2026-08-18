import { describe, it, expect } from 'vitest';
import { 
  formatLeakReason, 
  formatLeakRecommendation, 
  formatAnomalyExplanation, 
  formatReconciliationInsight 
} from '@/lib/utils/localization';
import { DataClassification } from '@/types';

describe('Phase 3 Localization Formatting', () => {
  it('formats leak detection reasons in Arabic and English', () => {
    const detail = {
      code: 'PERSISTENT_UNACCOUNTED_WATER',
      params: { unaccountedContinuousLiters: 97, percentage: 39 }
    };

    const ar = formatLeakReason(detail, true);
    const en = formatLeakReason(detail, false);

    expect(ar).toContain('استهلاك غير مفسر مستمر: 97 لتر (39%)');
    expect(en).toContain('Persistent unaccounted water: 97 Liters (39%)');
  });

  it('formats leak recommendations in Arabic and English', () => {
    const leakAnalysis = {
      status: 'POSSIBLE_LEAK' as const,
      reasons: [],
      supportingMeasurement: '',
      timestamp: '',
      recommendedNextStep: 'Perform a physical inspection of toilet flappers, faucet valves, water heater relief valves, and garden irrigation fixtures.',
      recommendationCode: 'INSPECT_FIXTURES',
      baselineNightFlowLph: 0,
      currentNightFlowLph: 4.5,
      unaccountedContinuousLiters: 97
    };

    const ar = formatLeakRecommendation(leakAnalysis, true);
    const en = formatLeakRecommendation(leakAnalysis, false);

    expect(ar).toContain('يُوصى بإجراء فحص ميداني لصمامات دورات المياه');
    expect(en).toContain('Perform a physical inspection');
  });

  it('formats anomaly explanations in Arabic and English', () => {
    const anomaly = {
      id: 'a1',
      timestamp: '2026-08-10T10:00:00Z',
      type: 'HOURLY_SPIKE' as const,
      severity: 'HIGH' as const,
      observedValue: 250,
      expectedMin: 0,
      expectedMax: 60,
      deviationLiters: 190,
      deviationPercent: 300,
      explanation: 'Unusual consumption spike detected at 10:00: 250 L measured (expected range: 0–60 L).',
      code: 'HOURLY_SPIKE',
      params: { hour: 10, deltaLiters: 250, expectedMin: 0, expectedMax: 60 },
      provenance: DataClassification.MEASURED
    };

    const ar = formatAnomalyExplanation(anomaly, true);
    const en = formatAnomalyExplanation(anomaly, false);

    expect(ar).toContain('ارتفاع مفاجئ غير عادي في الاستهلاك الساعة 10:00');
    expect(en).toContain('Unusual consumption spike detected at 10:00');
  });

  it('formats reconciliation insights in Arabic and English', () => {
    const reconciliation = {
      measuredTotalLiters: 250,
      estimatedActivityLiters: 153,
      unaccountedLiters: 97,
      unaccountedPercentage: 39,
      insight: 'Noticeable reconciliation gap: 97 L (39%) of confirmed meter water is not accounted for by logged activity sessions.',
      insightCode: 'NOTICEABLE_GAP',
      insightParams: { unaccountedLiters: 97, unaccountedPct: 39 },
      classification: DataClassification.MEASURED
    };

    const ar = formatReconciliationInsight(reconciliation, true);
    const en = formatReconciliationInsight(reconciliation, false);

    expect(ar).toContain('فارق مطابقة ملحوظ: 97 لتر (39%)');
    expect(en).toContain('Noticeable reconciliation gap: 97 L (39%)');
  });
});

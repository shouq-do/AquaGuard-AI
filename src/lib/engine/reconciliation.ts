/**
 * Pure Deterministic Hybrid Reconciliation Engine for Saon AI
 * NO LLM DEPENDENCY
 */

import { 
  MeterReadingRecord, 
  ReconciliationAnalysisResult, 
  DataClassification 
} from '@/types';
import { calculateMeasuredConsumption } from './calculator';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

/**
 * Compares total MEASURED meter consumption against total ESTIMATED activity sessions.
 * Returns deterministic unaccounted water breakdown and provenance preservation.
 */
export function reconcileConsumption(
  readings: MeterReadingRecord[] = [],
  sessions: ActivitySessionRecord[] = []
): ReconciliationAnalysisResult {
  const sortedReadings = [...readings].sort(
    (a, b) => new Date(a.readAt).getTime() - new Date(b.readAt).getTime()
  );

  let measuredTotalLiters = 0;
  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const inv = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
      measuredTotalLiters += inv.deltaLiters;
    } catch {
      // ignore invalid intervals
    }
  }

  const estimatedActivityLiters = sessions.reduce(
    (acc, s) => acc + s.calculatedLiters, 
    0
  );

  let unaccountedLiters = measuredTotalLiters - estimatedActivityLiters;
  unaccountedLiters = Math.round(unaccountedLiters * 10) / 10;

  const denominator = measuredTotalLiters > 0 ? measuredTotalLiters : Math.max(estimatedActivityLiters, 1);
  const unaccountedPercentage = Math.max(
    Math.round((unaccountedLiters / denominator) * 100),
    0
  );

  let insight = '';
  let insightCode = '';
  let insightParams: Record<string, number | string> = {};

  if (measuredTotalLiters === 0 && estimatedActivityLiters > 0) {
    insightCode = 'AWAITING_SECOND_READING';
    insight = 'Logged activities recorded, awaiting a 2nd confirmed meter reading to calculate total measured consumption reconciliation.';
  } else if (unaccountedLiters <= 0) {
    insightCode = 'MATCHES_100_PERCENT';
    insight = 'Logged activity estimates closely match or account for 100% of confirmed meter readings.';
  } else if (unaccountedPercentage <= 20) {
    const accountedPct = 100 - unaccountedPercentage;
    insightCode = 'GOOD_ALIGNMENT';
    insightParams = { accountedPct, unaccountedLiters };
    insight = `Good alignment: ${accountedPct}% of confirmed meter water is accounted for by logged activities. Unaccounted delta (${unaccountedLiters} L) represents unlogged routine uses (handwashing, cooking).`;
  } else {
    insightCode = 'NOTICEABLE_GAP';
    insightParams = { unaccountedLiters, unaccountedPct: unaccountedPercentage };
    insight = `Noticeable reconciliation gap: ${unaccountedLiters} L (${unaccountedPercentage}%) of confirmed meter water is not accounted for by logged activity sessions. This difference serves as a key signal for potential continuous background leakage or unlogged high-volume usage.`;
  }

  return {
    measuredTotalLiters: Math.round(measuredTotalLiters * 10) / 10,
    estimatedActivityLiters: Math.round(estimatedActivityLiters * 10) / 10,
    unaccountedLiters: Math.max(unaccountedLiters, 0),
    unaccountedPercentage,
    insight,
    insightCode,
    insightParams,
    classification: DataClassification.MEASURED
  };
}

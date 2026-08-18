/**
 * Pure Deterministic Leak Detection Engine for Saon AI
 * NO LLM DEPENDENCY
 */

import { 
  MeterReadingRecord, 
  WaterFingerprint, 
  LeakAnalysisResult, 
  LeakStatus 
} from '@/types';
import { calculateMeasuredConsumption } from './calculator';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

/**
 * Deterministically analyzes meter readings and activity sessions to detect continuous leak signatures.
 */
export function detectHouseholdLeaks(
  readings: MeterReadingRecord[] = [],
  sessions: ActivitySessionRecord[] = [],
  fingerprint: WaterFingerprint
): LeakAnalysisResult {
  const reasons: string[] = [];
  const reasonDetails: Array<{ code: string; params: Record<string, number | string> }> = [];
  let currentNightFlowLph = 0;
  let unaccountedContinuousLiters = 0;

  const sortedReadings = [...readings].sort(
    (a, b) => new Date(a.readAt).getTime() - new Date(b.readAt).getTime()
  );

  // 1. Analyze Nighttime Baseline Usage (Intervals falling between 00:00 and 06:00 UTC/local)
  let nightDeltaSum = 0;
  let nightHoursSum = 0;

  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const prevDate = new Date(sortedReadings[i - 1].readAt);
      const currDate = new Date(sortedReadings[i].readAt);
      const prevHour = prevDate.getUTCHours();
      const currHour = currDate.getUTCHours();

      // Check if interval is within night window (00:00 to 06:00 UTC)
      if ((prevHour >= 0 && prevHour < 6) || (currHour >= 0 && currHour <= 6)) {
        const inv = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
        nightDeltaSum += inv.deltaLiters;
        nightHoursSum += inv.durationHours;
      }
    } catch {
      // Skip invalid intervals
    }
  }

  if (nightHoursSum > 0) {
    currentNightFlowLph = Math.round((nightDeltaSum / nightHoursSum) * 10) / 10;
  } else {
    currentNightFlowLph = fingerprint.baselineNightFlowRateLph;
  }

  const baselineNightFlowLph = fingerprint.baselineNightFlowRateLph;

  // Rule 1: Continuous Nighttime Baseline Consumption
  // Elevated night baseline if flow rate > 2.5 L/h AND exceeds normal baseline by > 50%
  const isNightBaselineElevated = 
    currentNightFlowLph > 2.5 && 
    (baselineNightFlowLph === 0 || currentNightFlowLph > baselineNightFlowLph * 1.5);

  if (isNightBaselineElevated) {
    reasons.push(
      `Possible continuous nighttime usage: baseline consumption remained at ${currentNightFlowLph} L/h during 00:00–06:00, above the normal range (${baselineNightFlowLph} L/h).`
    );
    reasonDetails.push({
      code: 'ELEVATED_NIGHT_BASELINE',
      params: { currentNightFlowLph, baselineNightFlowLph }
    });
  }

  // Rule 2: Unexplained Consumption Gap (Measured vs Estimated)
  let totalMeasuredLiters = 0;
  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const inv = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
      totalMeasuredLiters += inv.deltaLiters;
    } catch {
      // ignore
    }
  }

  const totalEstimatedLiters = sessions.reduce((acc, s) => acc + s.calculatedLiters, 0);
  
  if (totalMeasuredLiters > 0) {
    const rawGap = totalMeasuredLiters - totalEstimatedLiters;
    if (rawGap > 50 && (rawGap / totalMeasuredLiters) > 0.35) {
      unaccountedContinuousLiters = Math.round(rawGap * 10) / 10;
      const percentage = Math.round((rawGap / totalMeasuredLiters) * 100);
      reasons.push(
        `Persistent unaccounted water: ${unaccountedContinuousLiters} Liters (${percentage}%) measured on meter without corresponding logged activity.`
      );
      reasonDetails.push({
        code: 'PERSISTENT_UNACCOUNTED_WATER',
        params: { unaccountedContinuousLiters, percentage }
      });
    }
  }

  // Rule 3: Abnormally Long Continuous Daytime Flow (Excluding night baseline intervals)
  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const prevHour = new Date(sortedReadings[i - 1].readAt).getUTCHours();
      if (prevHour >= 6) { // daytime interval
        const inv = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
        if (inv.durationHours >= 4 && inv.averageFlowRateLph >= 3.0) {
          reasons.push(
            `Extended continuous flow pattern: sustained average flow of ${inv.averageFlowRateLph} L/h recorded over ${inv.durationHours} consecutive hours.`
          );
          reasonDetails.push({
            code: 'EXTENDED_CONTINUOUS_FLOW',
            params: { averageFlowRateLph: inv.averageFlowRateLph, durationHours: inv.durationHours }
          });
          break;
        }
      }
    } catch {
      // ignore
    }
  }

  // Determine overall status according to strict rules:
  // - Elevated night baseline OR 2+ reasons -> POSSIBLE_LEAK
  // - Single reason (unaccounted gap or daytime continuous flow) -> WATCH
  // - 0 reasons -> NORMAL
  let status: LeakStatus = 'NORMAL';
  let recommendedNextStep = 'No action required. Meter consumption patterns align with normal household behavior.';
  let recommendationCode = 'NO_ACTION_REQUIRED';

  if (isNightBaselineElevated || reasons.length >= 2) {
    status = 'POSSIBLE_LEAK';
    recommendedNextStep = 'Perform a physical inspection of toilet flappers, faucet valves, water heater relief valves, and garden irrigation fixtures.';
    recommendationCode = 'INSPECT_FIXTURES';
  } else if (reasons.length === 1) {
    status = 'WATCH';
    recommendedNextStep = 'Monitor nighttime meter readings over the next 24 hours to confirm whether baseline usage returns to zero.';
    recommendationCode = 'MONITOR_NIGHT_READINGS';
  }

  const latestReadingTime = sortedReadings.length > 0
    ? new Date(sortedReadings[sortedReadings.length - 1].readAt).toISOString()
    : new Date().toISOString();

  const supportingMeasurement = reasons.length > 0 
    ? `Night Flow: ${currentNightFlowLph} L/h | Unaccounted Gap: ${unaccountedContinuousLiters} L`
    : `Baseline Night Flow: ${baselineNightFlowLph} L/h (Normal)`;

  return {
    status,
    reasons,
    reasonDetails,
    supportingMeasurement,
    timestamp: latestReadingTime,
    recommendedNextStep,
    recommendationCode,
    baselineNightFlowLph,
    currentNightFlowLph,
    unaccountedContinuousLiters
  };
}

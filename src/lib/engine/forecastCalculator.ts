/**
 * Pure Deterministic Monthly Forecast & Savings Scenario Engine for Saon AI
 * NO LLM DEPENDENCY
 * 
 * Calculates projected end-of-month water volume and calculates numerical savings for suggested behavior changes.
 */

import { 
  WaterFingerprint, 
  ForecastResult, 
  SavingsScenarioResult, 
  TariffConfig, 
  ActivityCategory, 
  DataClassification 
} from '@/types';
import { calculateTariffCost } from './tariffCalculator';

/**
 * Calculates end-of-month projected consumption based on daily fingerprint volume and trend.
 */
export function calculateMonthlyForecast(
  fingerprint: WaterFingerprint,
  tariffConfig?: TariffConfig | null,
  nowDate: Date = new Date()
): ForecastResult {
  const year = nowDate.getFullYear();
  const month = nowDate.getMonth();
  
  // Total days in current month (e.g. 28, 30, 31)
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const currentMonthProgressDays = nowDate.getDate();

  // Apply recent trend factor if available
  const trendMultiplier = 1 + (fingerprint.recentTrendPercent / 100);
  const effectiveDailyRateLiters = Math.max(fingerprint.typicalDailyLiters * trendMultiplier, 0);

  const projectedVolumeLiters = Math.round(effectiveDailyRateLiters * daysInMonth);
  const projectedVolumeM3 = Math.round((projectedVolumeLiters / 1000) * 1000) / 1000;

  let projectedCost: number | undefined = undefined;
  let currency = 'SAR';

  if (tariffConfig) {
    const tariffResult = calculateTariffCost(projectedVolumeM3, tariffConfig);
    if (tariffResult.configAvailable) {
      projectedCost = tariffResult.totalCost;
      currency = tariffResult.currency;
    }
  }

  const explanation = `Forecast calculated from baseline typical daily consumption of ${fingerprint.typicalDailyLiters} L/day with ${fingerprint.recentTrendPercent}% recent 3-day trend over ${daysInMonth} days in current month.`;

  return {
    currentMonthProgressDays,
    daysInMonth,
    projectedVolumeM3,
    projectedVolumeLiters,
    projectedCost,
    currency,
    explanation,
    classification: DataClassification.ESTIMATED
  };
}

export interface ScenarioParams {
  category: ActivityCategory;
  reductionMinutesPerEvent?: number;
  reductionEventsPerDay?: number;
  flowRateLpm?: number;
  volumePerEventLiters?: number;
  behavioralDescription: string;
}

/**
 * Deterministically calculates monthly Liters and cost savings from a behavioral change proposal.
 * Gemini suggests the behavioral change description (AI_INFERRED), but this TS engine calculates numerical Liters & SAR savings (ESTIMATED).
 */
export function calculateScenarioSavings(
  params: ScenarioParams,
  tariffConfig?: TariffConfig | null
): SavingsScenarioResult {
  const { category, reductionMinutesPerEvent = 0, reductionEventsPerDay = 0, flowRateLpm = 0, volumePerEventLiters = 0, behavioralDescription } = params;

  let dailySavingsLiters = 0;

  if (reductionMinutesPerEvent > 0 && flowRateLpm > 0) {
    // e.g. reducing shower time by 2 minutes @ 9 L/min = 18 Liters per shower
    dailySavingsLiters = reductionMinutesPerEvent * flowRateLpm;
  } else if (reductionEventsPerDay > 0 && volumePerEventLiters > 0) {
    // e.g. 2 fewer toilet flushes per day @ 6 L/flush = 12 Liters per day
    dailySavingsLiters = reductionEventsPerDay * volumePerEventLiters;
  } else {
    // Fallback conservative 10 Liters/day calculation
    dailySavingsLiters = 10;
  }

  const monthlySavingsLiters = Math.round(dailySavingsLiters * 30);
  const monthlySavingsM3 = monthlySavingsLiters / 1000;

  let estimatedMonthlySavingsCost = 0;
  let currency = 'SAR';

  if (tariffConfig && tariffConfig.tiers && tariffConfig.tiers.length > 0) {
    // Calculate cost savings using average rate or marginal top tier rate
    const topTierRate = tariffConfig.tiers[tariffConfig.tiers.length - 1].ratePerM3 || 0.15;
    estimatedMonthlySavingsCost = Math.round((monthlySavingsM3 * topTierRate) * 100) / 100;
    currency = tariffConfig.currency || 'SAR';
  }

  return {
    id: `sav-${category.toLowerCase()}-${Date.now()}`,
    title: `Potential Savings: ${category}`,
    category,
    behavioralChangeDescription: behavioralDescription,
    estimatedMonthlySavingsLiters: monthlySavingsLiters,
    estimatedMonthlySavingsCost,
    currency,
    classification: DataClassification.ESTIMATED
  };
}

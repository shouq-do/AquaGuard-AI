import { describe, it, expect } from 'vitest';
import { calculateMonthlyForecast, calculateScenarioSavings } from '@/lib/engine/forecastCalculator';
import { WaterFingerprint, ActivityCategory, DataClassification } from '@/types';

describe('Monthly Forecast & Savings Scenario Engine', () => {
  const sampleFingerprint: WaterFingerprint = {
    status: 'ESTABLISHED',
    dataConfidenceScore: 80,
    daysAnalyzed: 5,
    readingCount: 5,
    typicalDailyLiters: 200,
    medianDailyLiters: 200,
    normalRangeMin: 150,
    normalRangeMax: 250,
    hourlyProfile: new Array(24).fill(8.3),
    timePeriodBreakdown: {
      night: { liters: 20, percentage: 10 },
      morning: { liters: 80, percentage: 40 },
      afternoon: { liters: 50, percentage: 25 },
      evening: { liters: 50, percentage: 25 }
    },
    categoryBreakdown: [],
    recentTrendPercent: 5, // +5% trend
    baselineNightFlowRateLph: 0.5
  };

  it('calculates monthly volume projection deterministically from baseline daily volume and trend', () => {
    // 200 L/day * (1 + 0.05) = 210 L/day * 30 days = 6300 Liters = 6.3 m³
    const fakeNow = new Date('2026-08-10T12:00:00Z'); // August has 31 days
    const result = calculateMonthlyForecast(sampleFingerprint, null, fakeNow);

    expect(result.daysInMonth).toBe(31);
    expect(result.projectedVolumeLiters).toBe(6510); // 210 * 31 = 6510
    expect(result.projectedVolumeM3).toBe(6.51);
    expect(result.classification).toBe(DataClassification.ESTIMATED);
  });

  it('calculates numerical savings scenarios deterministically without LLM math', () => {
    // Reducing shower by 2 mins @ 9 L/min = 18 L/day * 30 days = 540 Liters/month
    const result = calculateScenarioSavings({
      category: ActivityCategory.SHOWER,
      reductionMinutesPerEvent: 2,
      flowRateLpm: 9,
      behavioralDescription: 'Reduce shower duration by 2 minutes'
    }, null);

    expect(result.estimatedMonthlySavingsLiters).toBe(540);
    expect(result.classification).toBe(DataClassification.ESTIMATED);
  });
});

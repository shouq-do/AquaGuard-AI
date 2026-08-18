/**
 * Pure Deterministic Water Fingerprint Engine for Saon AI
 * NO LLM DEPENDENCY
 */

import { 
  MeterReadingRecord, 
  WaterFingerprint, 
  ActivityCategory,
  FingerprintStatus
} from '@/types';
import { calculateMeasuredConsumption } from './calculator';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

/**
 * Calculates a household's deterministic Water Fingerprint from confirmed readings and activity sessions.
 */
export function calculateWaterFingerprint(
  readings: MeterReadingRecord[] = [],
  sessions: ActivitySessionRecord[] = []
): WaterFingerprint {
  // Sort readings chronologically
  const sortedReadings = [...readings].sort(
    (a, b) => new Date(a.readAt).getTime() - new Date(b.readAt).getTime()
  );

  // Compute measured consumption intervals between adjacent readings
  const intervals = [];
  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const interval = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
      intervals.push(interval);
    } catch {
      // Ignore invalid or out-of-order intervals
    }
  }

  // Calculate span of data in days
  let daysSpan = 0;
  if (sortedReadings.length >= 2) {
    const tFirst = new Date(sortedReadings[0].readAt).getTime();
    const tLast = new Date(sortedReadings[sortedReadings.length - 1].readAt).getTime();
    daysSpan = Math.max((tLast - tFirst) / (1000 * 3600 * 24), 0.1);
  }

  // Determine Learning state threshold
  // Insufficient data: fewer than 2 intervals OR less than 2 full days span
  const isLearning = intervals.length < 2 || daysSpan < 2;
  const status: FingerprintStatus = isLearning ? 'LEARNING' : 'ESTABLISHED';

  // Calculate Data Confidence Score (0 to 100)
  // Base score from number of readings (15 pts per reading up to 60) + span of days (10 pts per day up to 40)
  const readingScore = Math.min(sortedReadings.length * 15, 60);
  const dayScore = Math.min(Math.floor(daysSpan) * 10, 40);
  const dataConfidenceScore = Math.min(readingScore + dayScore, 100);

  // 1. Calculate Daily Consumption Aggregates
  const dailyTotalsMap: Record<string, number> = {};
  
  // Aggregate from intervals
  intervals.forEach(inv => {
    const dayKey = new Date(inv.currentReading.readAt).toISOString().split('T')[0];
    dailyTotalsMap[dayKey] = (dailyTotalsMap[dayKey] || 0) + inv.deltaLiters;
  });

  // If no intervals but sessions exist, aggregate sessions by day
  if (Object.keys(dailyTotalsMap).length === 0 && sessions.length > 0) {
    sessions.forEach(sess => {
      const dayKey = new Date(sess.startedAt).toISOString().split('T')[0];
      dailyTotalsMap[dayKey] = (dailyTotalsMap[dayKey] || 0) + sess.calculatedLiters;
    });
  }

  const dailyValues = Object.values(dailyTotalsMap);
  let typicalDailyLiters = 0;
  let medianDailyLiters = 0;
  let normalRangeMin = 0;
  let normalRangeMax = 0;

  if (dailyValues.length > 0) {
    typicalDailyLiters = dailyValues.reduce((a, b) => a + b, 0) / dailyValues.length;
    
    const sortedDaily = [...dailyValues].sort((a, b) => a - b);
    const mid = Math.floor(sortedDaily.length / 2);
    medianDailyLiters = sortedDaily.length % 2 !== 0 
      ? sortedDaily[mid] 
      : (sortedDaily[mid - 1] + sortedDaily[mid]) / 2;

    // Standard deviation for operating range
    const variance = dailyValues.reduce((acc, val) => acc + Math.pow(val - typicalDailyLiters, 2), 0) / dailyValues.length;
    const stdDev = Math.sqrt(variance);

    normalRangeMin = Math.max(Math.round(typicalDailyLiters - stdDev), Math.round(typicalDailyLiters * 0.7));
    normalRangeMax = Math.round(typicalDailyLiters + stdDev);
  } else {
    // Default fallback values when zero reading data exists
    typicalDailyLiters = isLearning ? 240 : 0;
    medianDailyLiters = typicalDailyLiters;
    normalRangeMin = Math.round(typicalDailyLiters * 0.7);
    normalRangeMax = Math.round(typicalDailyLiters * 1.3);
  }

  typicalDailyLiters = Math.round(typicalDailyLiters * 10) / 10;
  medianDailyLiters = Math.round(medianDailyLiters * 10) / 10;

  // 2. Compute 24-Hour Hourly Profile (Diurnal Curve)
  // Default typical diurnal weights for a 24h day (percentage per hour)
  const defaultHourlyDistribution = [
    0.01, 0.01, 0.005, 0.005, 0.01, 0.02, // 00-05: Night baseline
    0.06, 0.12, 0.14, 0.08, 0.05, 0.04, // 06-11: Morning peak
    0.04, 0.05, 0.04, 0.03, 0.05, 0.07, // 12-17: Afternoon
    0.10, 0.08, 0.05, 0.03, 0.02, 0.01  // 18-23: Evening peak
  ];

  const hourlyProfile: number[] = new Array(24).fill(0);
  const hourlyCounts: number[] = new Array(24).fill(0);

  // Map measured intervals into hourly bins
  intervals.forEach(inv => {
    const date = new Date(inv.currentReading.readAt);
    const hour = date.getHours();
    hourlyProfile[hour] += inv.deltaLiters;
    hourlyCounts[hour] += 1;
  });

  // Map activity sessions into hourly bins
  sessions.forEach(sess => {
    const date = new Date(sess.startedAt);
    const hour = date.getHours();
    hourlyProfile[hour] += sess.calculatedLiters;
    hourlyCounts[hour] += 1;
  });

  // Normalize hourly profile or apply default distribution scaled by typical daily volume
  const totalObservedHourly = hourlyProfile.reduce((a, b) => a + b, 0);

  for (let h = 0; h < 24; h++) {
    if (totalObservedHourly > 0 && hourlyCounts[h] > 0) {
      hourlyProfile[h] = Math.round((hourlyProfile[h] / Math.max(hourlyCounts[h], 1)) * 10) / 10;
    } else {
      // Use standard scale
      hourlyProfile[h] = Math.round(typicalDailyLiters * defaultHourlyDistribution[h] * 10) / 10;
    }
  }

  // 3. Time Period Breakdown (Night, Morning, Afternoon, Evening)
  const nightLiters = hourlyProfile.slice(0, 6).reduce((a, b) => a + b, 0);
  const morningLiters = hourlyProfile.slice(6, 12).reduce((a, b) => a + b, 0);
  const afternoonLiters = hourlyProfile.slice(12, 18).reduce((a, b) => a + b, 0);
  const eveningLiters = hourlyProfile.slice(18, 24).reduce((a, b) => a + b, 0);

  const totalPeriodLiters = Math.max(nightLiters + morningLiters + afternoonLiters + eveningLiters, 1);

  const timePeriodBreakdown = {
    night: {
      liters: Math.round(nightLiters * 10) / 10,
      percentage: Math.round((nightLiters / totalPeriodLiters) * 100)
    },
    morning: {
      liters: Math.round(morningLiters * 10) / 10,
      percentage: Math.round((morningLiters / totalPeriodLiters) * 100)
    },
    afternoon: {
      liters: Math.round(afternoonLiters * 10) / 10,
      percentage: Math.round((afternoonLiters / totalPeriodLiters) * 100)
    },
    evening: {
      liters: Math.round(eveningLiters * 10) / 10,
      percentage: Math.round((eveningLiters / totalPeriodLiters) * 100)
    }
  };

  // 4. Baseline Night Flow Rate (Liters per Hour during 00:00 - 06:00)
  const baselineNightFlowRateLph = Math.round((nightLiters / 6) * 10) / 10;

  // 5. Activity Category Breakdown
  const categoryTotals: Record<string, number> = {};
  sessions.forEach(sess => {
    categoryTotals[sess.category] = (categoryTotals[sess.category] || 0) + sess.calculatedLiters;
  });

  const totalCategoryLiters = Object.values(categoryTotals).reduce((a, b) => a + b, 0);
  const categoryBreakdown: Array<{ category: ActivityCategory; estimatedLiters: number; percentage: number }> = [];

  if (totalCategoryLiters > 0) {
    Object.entries(categoryTotals).forEach(([cat, liters]) => {
      categoryBreakdown.push({
        category: cat as ActivityCategory,
        estimatedLiters: Math.round(liters * 10) / 10,
        percentage: Math.round((liters / totalCategoryLiters) * 100)
      });
    });
  } else {
    // Standard default category distribution when no activity sessions logged yet
    const defaults: Array<{ category: ActivityCategory; pct: number }> = [
      { category: ActivityCategory.SHOWER, pct: 40 },
      { category: ActivityCategory.TOILET, pct: 25 },
      { category: ActivityCategory.SINK, pct: 15 },
      { category: ActivityCategory.WASHING_MACHINE, pct: 12 },
      { category: ActivityCategory.OTHER, pct: 8 }
    ];
    defaults.forEach(d => {
      categoryBreakdown.push({
        category: d.category,
        estimatedLiters: Math.round(typicalDailyLiters * (d.pct / 100) * 10) / 10,
        percentage: d.pct
      });
    });
  }

  // 6. Recent Trend (% change of last 3 days vs historical baseline)
  let recentTrendPercent = 0;
  const daysKeys = Object.keys(dailyTotalsMap).sort();
  if (daysKeys.length >= 3) {
    const recent3Keys = daysKeys.slice(-3);
    const recentAvg = recent3Keys.reduce((sum, key) => sum + dailyTotalsMap[key], 0) / 3;
    
    const histKeys = daysKeys.slice(0, -3);
    const histAvg = histKeys.length > 0 
      ? histKeys.reduce((sum, key) => sum + dailyTotalsMap[key], 0) / histKeys.length
      : typicalDailyLiters;

    if (histAvg > 0) {
      recentTrendPercent = Math.round(((recentAvg - histAvg) / histAvg) * 100);
    }
  }

  return {
    status,
    dataConfidenceScore,
    daysAnalyzed: Math.round(daysSpan * 10) / 10,
    readingCount: sortedReadings.length,
    typicalDailyLiters,
    medianDailyLiters,
    normalRangeMin,
    normalRangeMax,
    hourlyProfile,
    timePeriodBreakdown,
    categoryBreakdown,
    recentTrendPercent,
    baselineNightFlowRateLph
  };
}

/**
 * Pure Deterministic Household Benchmark Calculator for Saon AI
 * NO LLM DEPENDENCY
 * 
 * Computes per-capita daily water consumption (Liters/person/day).
 * Only compares against benchmark targets if a valid benchmark configuration is provided.
 * Does NOT fabricate performance labels without valid benchmark metadata.
 */

import { BenchmarkConfig, PerCapitaAnalysisResult, DataClassification } from '@/types';

/**
 * Calculates deterministic household per-capita daily consumption and optional benchmark delta.
 */
export function calculatePerCapitaUsage(
  typicalDailyLiters: number = 0,
  occupantsCount: number = 4,
  benchmarkConfig?: BenchmarkConfig | null
): PerCapitaAnalysisResult {
  const safeOccupants = Math.max(occupantsCount, 1);
  const actualLitersPerPersonDay = Math.round((typicalDailyLiters / safeOccupants) * 10) / 10;

  if (!benchmarkConfig || benchmarkConfig.targetLitersPerPersonDay <= 0) {
    return {
      actualLitersPerPersonDay,
      occupantsCount: safeOccupants,
      typicalDailyLiters,
      benchmarkAvailable: false,
      classification: DataClassification.ESTIMATED
    };
  }

  const target = benchmarkConfig.targetLitersPerPersonDay;
  const deltaVersusTarget = Math.round((actualLitersPerPersonDay - target) * 10) / 10;

  return {
    actualLitersPerPersonDay,
    occupantsCount: safeOccupants,
    typicalDailyLiters,
    benchmarkAvailable: true,
    benchmarkConfig,
    deltaVersusTarget,
    classification: DataClassification.ESTIMATED
  };
}

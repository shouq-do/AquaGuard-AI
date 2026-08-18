import { describe, it, expect } from 'vitest';
import { calculatePerCapitaUsage } from '@/lib/engine/benchmarkCalculator';
import { BenchmarkConfig, DataClassification } from '@/types';

describe('Household Benchmark Engine', () => {
  const sampleBenchmark: BenchmarkConfig = {
    id: 'b1',
    geographicScope: 'Regional Target',
    occupantScope: '4 Occupants',
    targetLitersPerPersonDay: 180,
    effectiveYear: 2026,
    isDemo: true
  };

  it('safely handles missing benchmark configuration by returning benchmarkAvailable: false', () => {
    const result = calculatePerCapitaUsage(800, 4, null);
    expect(result.actualLitersPerPersonDay).toBe(200); // 800 / 4
    expect(result.benchmarkAvailable).toBe(false);
    expect(result.deltaVersusTarget).toBeUndefined();
    expect(result.classification).toBe(DataClassification.ESTIMATED);
  });

  it('calculates exact per-capita daily Liters and delta versus benchmark target when present', () => {
    // 800 Liters / 4 occupants = 200 L/person/day
    // Target = 180 L/person/day => Delta = +20 L/person/day
    const result = calculatePerCapitaUsage(800, 4, sampleBenchmark);

    expect(result.actualLitersPerPersonDay).toBe(200);
    expect(result.occupantsCount).toBe(4);
    expect(result.benchmarkAvailable).toBe(true);
    expect(result.deltaVersusTarget).toBe(20);
  });
});

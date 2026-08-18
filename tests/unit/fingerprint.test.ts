import { describe, it, expect } from 'vitest';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { MeterReadingRecord, ActivityCategory, DataClassification } from '@/types';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

describe('Water Fingerprint Engine', () => {
  it('handles insufficient historical data by returning LEARNING state', () => {
    const singleReading: MeterReadingRecord[] = [
      {
        id: 'rdg-1',
        meterId: 'm1',
        confirmedValue: 100.0,
        readAt: new Date().toISOString()
      }
    ];

    const result = calculateWaterFingerprint(singleReading, []);
    expect(result.status).toBe('LEARNING');
    expect(result.dataConfidenceScore).toBeLessThan(50);
  });

  it('calculates established water fingerprint metrics for sufficient historical data', () => {
    const now = Date.now();
    const day = 24 * 3600 * 1000;

    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: new Date(now - 4 * day).toISOString() },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.2, readAt: new Date(now - 3 * day).toISOString() },
      { id: 'r3', meterId: 'm1', confirmedValue: 100.4, readAt: new Date(now - 2 * day).toISOString() },
      { id: 'r4', meterId: 'm1', confirmedValue: 100.6, readAt: new Date(now - 1 * day).toISOString() },
      { id: 'r5', meterId: 'm1', confirmedValue: 100.8, readAt: new Date(now).toISOString() }
    ];

    const sessions: ActivitySessionRecord[] = [
      {
        id: 's1',
        householdId: 'h1',
        category: ActivityCategory.SHOWER,
        durationSeconds: 600,
        flowRateLpm: 10,
        calculatedLiters: 100,
        details: 'Shower',
        startedAt: new Date(now - 2 * day).toISOString(),
        classification: DataClassification.ESTIMATED
      }
    ];

    const result = calculateWaterFingerprint(readings, sessions);

    expect(result.status).toBe('ESTABLISHED');
    expect(result.readingCount).toBe(5);
    expect(result.typicalDailyLiters).toBe(200); // 0.2 m³ = 200 Liters / day
    expect(result.hourlyProfile.length).toBe(24);
    expect(result.timePeriodBreakdown.night).toBeDefined();
    expect(result.timePeriodBreakdown.morning).toBeDefined();
    expect(result.categoryBreakdown.length).toBeGreaterThan(0);
  });

  it('handles negative or invalid timestamp input gracefully without crashing', () => {
    const invalidReadings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: 'invalid-date' },
      { id: 'r2', meterId: 'm1', confirmedValue: 105.0, readAt: new Date().toISOString() }
    ];

    expect(() => calculateWaterFingerprint(invalidReadings, [])).not.toThrow();
  });
});

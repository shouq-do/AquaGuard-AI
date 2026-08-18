import { describe, it, expect } from 'vitest';
import { reconcileConsumption } from '@/lib/engine/reconciliation';
import { MeterReadingRecord, ActivityCategory, DataClassification } from '@/types';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

describe('Hybrid Reconciliation Engine', () => {
  it('correctly calculates unaccounted water delta and percentage', () => {
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T08:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.2, readAt: '2026-08-10T12:00:00Z' } // 200 Liters measured
    ];

    const sessions: ActivitySessionRecord[] = [
      {
        id: 's1',
        householdId: 'h1',
        category: ActivityCategory.SHOWER,
        durationSeconds: 600,
        flowRateLpm: 12,
        calculatedLiters: 120, // 120 Liters estimated
        details: '10 min shower',
        startedAt: '2026-08-10T09:00:00Z',
        classification: DataClassification.ESTIMATED
      },
      {
        id: 's2',
        householdId: 'h1',
        category: ActivityCategory.TOILET,
        eventCount: 5,
        volumePerEventLiters: 6,
        calculatedLiters: 30, // 30 Liters estimated
        details: '5 flushes',
        startedAt: '2026-08-10T10:30:00Z',
        classification: DataClassification.ESTIMATED
      }
    ];

    const result = reconcileConsumption(readings, sessions);

    expect(result.measuredTotalLiters).toBe(200);
    expect(result.estimatedActivityLiters).toBe(150);
    expect(result.unaccountedLiters).toBe(50);
    expect(result.unaccountedPercentage).toBe(25);
    expect(result.classification).toBe(DataClassification.MEASURED);
    expect(result.insight).toContain('25%');
  });

  it('handles scenario when estimated activity matches or exceeds measured reading', () => {
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T08:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.1, readAt: '2026-08-10T10:00:00Z' } // 100 Liters measured
    ];

    const sessions: ActivitySessionRecord[] = [
      {
        id: 's1',
        householdId: 'h1',
        category: ActivityCategory.SHOWER,
        durationSeconds: 600,
        flowRateLpm: 10,
        calculatedLiters: 100, // 100 Liters estimated
        details: 'Shower',
        startedAt: '2026-08-10T08:30:00Z',
        classification: DataClassification.ESTIMATED
      }
    ];

    const result = reconcileConsumption(readings, sessions);

    expect(result.measuredTotalLiters).toBe(100);
    expect(result.estimatedActivityLiters).toBe(100);
    expect(result.unaccountedLiters).toBe(0);
    expect(result.unaccountedPercentage).toBe(0);
  });
});

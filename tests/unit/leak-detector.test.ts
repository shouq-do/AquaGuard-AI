import { describe, it, expect } from 'vitest';
import { detectHouseholdLeaks } from '@/lib/engine/leakDetector';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { MeterReadingRecord, ActivityCategory, DataClassification } from '@/types';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

describe('Leak Detection Engine', () => {
  it('returns NORMAL status when nighttime usage is zero or within baseline', () => {
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T00:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.005, readAt: '2026-08-10T06:00:00Z' } // 5 Liters over 6h = 0.8 L/h
    ];

    const fp = calculateWaterFingerprint(readings, []);
    const result = detectHouseholdLeaks(readings, [], fp);

    expect(result.status).toBe('NORMAL');
    expect(result.reasons.length).toBe(0);
  });

  it('detects POSSIBLE_LEAK status on continuous nighttime baseline flow', () => {
    // Nighttime readings between 00:00 and 06:00 with sustained 5.0 L/h flow (30 Liters total)
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T00:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.03, readAt: '2026-08-10T06:00:00Z' }
    ];

    const fp = calculateWaterFingerprint([], []); // default night baseline = 0 or low
    const result = detectHouseholdLeaks(readings, [], fp);

    expect(result.status).toBe('POSSIBLE_LEAK');
    expect(result.reasons.some(r => r.includes('nighttime usage'))).toBe(true);
    expect(result.recommendedNextStep).toContain('physical inspection');
  });

  it('detects WATCH status on single persistent unaccounted water gap', () => {
    // 3 hours interval (08:00 to 11:00) with 200 Liters measured
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T08:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.2, readAt: '2026-08-10T11:00:00Z' }
    ];

    // Logged activity is only 30 Liters (170 Liters unaccounted)
    const sessions: ActivitySessionRecord[] = [
      {
        id: 's1',
        householdId: 'h1',
        category: ActivityCategory.SINK,
        durationSeconds: 300,
        flowRateLpm: 6,
        calculatedLiters: 30,
        details: 'Sink',
        startedAt: '2026-08-10T09:00:00Z',
        classification: DataClassification.ESTIMATED
      }
    ];

    const fp = calculateWaterFingerprint(readings, sessions);
    const result = detectHouseholdLeaks(readings, sessions, fp);

    expect(result.status).toBe('WATCH');
    expect(result.unaccountedContinuousLiters).toBeGreaterThan(50);
  });
});

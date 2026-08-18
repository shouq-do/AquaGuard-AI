import { describe, it, expect } from 'vitest';
import { detectAnomalies } from '@/lib/engine/anomalyDetector';
import { calculateWaterFingerprint } from '@/lib/engine/fingerprint';
import { MeterReadingRecord, ActivityCategory, DataClassification } from '@/types';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

describe('Spike & Anomaly Detection Engine', () => {
  it('detects hourly spikes and assigns appropriate severity', () => {
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T10:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.25, readAt: '2026-08-10T11:00:00Z' } // 250 Liters in 1 hour
    ];

    const fp = calculateWaterFingerprint([], []); // Baseline hourly is low (~10-20L)
    const anomalies = detectAnomalies(readings, [], fp);

    expect(anomalies.length).toBeGreaterThan(0);
    const hourlySpike = anomalies.find(a => a.type === 'HOURLY_SPIKE');
    expect(hourlySpike).toBeDefined();
    expect(hourlySpike?.observedValue).toBe(250);
    expect(hourlySpike?.severity).toBe('HIGH');
    expect(hourlySpike?.provenance).toBe(DataClassification.MEASURED);
  });

  it('detects daily consumption spikes exceeding established normal range', () => {
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T00:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.8, readAt: '2026-08-10T23:59:00Z' } // 800 Liters in a day
    ];

    const fp = calculateWaterFingerprint([], []);
    const anomalies = detectAnomalies(readings, [], fp);

    const dailySpike = anomalies.find(a => a.type === 'DAILY_SPIKE');
    expect(dailySpike).toBeDefined();
    expect(dailySpike?.observedValue).toBe(800);
    expect(['MEDIUM', 'HIGH']).toContain(dailySpike?.severity);
  });

  it('detects large reconciliation discrepancies between MEASURED and ESTIMATED', () => {
    const readings: MeterReadingRecord[] = [
      { id: 'r1', meterId: 'm1', confirmedValue: 100.0, readAt: '2026-08-10T08:00:00Z' },
      { id: 'r2', meterId: 'm1', confirmedValue: 100.3, readAt: '2026-08-10T12:00:00Z' } // 300 Liters measured
    ];

    const sessions: ActivitySessionRecord[] = [
      {
        id: 's1',
        householdId: 'h1',
        category: ActivityCategory.SHOWER,
        durationSeconds: 300,
        flowRateLpm: 10,
        calculatedLiters: 50,
        details: 'Shower',
        startedAt: '2026-08-10T09:00:00Z',
        classification: DataClassification.ESTIMATED
      }
    ];

    const fp = calculateWaterFingerprint(readings, sessions);
    const anomalies = detectAnomalies(readings, sessions, fp);

    const recAnom = anomalies.find(a => a.type === 'RECONCILIATION_DISCREPANCY');
    expect(recAnom).toBeDefined();
    expect(recAnom?.observedValue).toBe(250); // 300 - 50 = 250 Liters unaccounted
    expect(recAnom?.severity).toBe('HIGH');
  });
});

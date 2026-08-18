import { describe, it, expect } from 'vitest';
import { calculateMeasuredConsumption, calculateActivityConsumption } from '../../src/lib/engine/calculator';
import { DataClassification, ActivityCategory } from '../../src/types';

describe('Deterministic Consumption Calculator', () => {
  it('accurately calculates measured consumption between two valid meter readings', () => {
    const reading1 = {
      id: 'r1',
      meterId: 'm1',
      confirmedValue: 450.25, // m³
      readAt: '2026-08-10T08:00:00Z'
    };

    const reading2 = {
      id: 'r2',
      meterId: 'm1',
      confirmedValue: 450.39, // m³ (+0.14 m³ = 140 Liters)
      readAt: '2026-08-10T12:00:00Z' // 4 hours later
    };

    const result = calculateMeasuredConsumption(reading1, reading2);

    expect(result.deltaM3).toBe(0.14);
    expect(result.deltaLiters).toBe(140);
    expect(result.durationHours).toBe(4);
    expect(result.averageFlowRateLph).toBe(35); // 140 / 4 = 35 L/hr
    expect(result.classification).toBe(DataClassification.MEASURED);
  });

  it('correctly handles mechanical 5-digit meter rollover (e.g., 99999 m³ to 00002 m³)', () => {
    const reading1 = {
      id: 'r1',
      meterId: 'm1',
      confirmedValue: 99998.0,
      readAt: '2026-08-10T08:00:00Z'
    };

    const reading2 = {
      id: 'r2',
      meterId: 'm1',
      confirmedValue: 2.0,
      readAt: '2026-08-10T14:00:00Z'
    };

    const result = calculateMeasuredConsumption(reading1, reading2, 5);

    expect(result.deltaM3).toBe(4.0); // (100000 - 99998) + 2 = 4 m³
    expect(result.deltaLiters).toBe(4000);
  });

  it('throws an error if second reading timestamp precedes first reading timestamp', () => {
    const reading1 = {
      id: 'r1',
      meterId: 'm1',
      confirmedValue: 450.0,
      readAt: '2026-08-10T12:00:00Z'
    };

    const reading2 = {
      id: 'r2',
      meterId: 'm1',
      confirmedValue: 450.1,
      readAt: '2026-08-10T08:00:00Z'
    };

    expect(() => calculateMeasuredConsumption(reading1, reading2)).toThrow();
  });

  it('throws an error if current reading drops unexpectedly without rollover pattern', () => {
    const reading1 = {
      id: 'r1',
      meterId: 'm1',
      confirmedValue: 450.0,
      readAt: '2026-08-10T08:00:00Z'
    };

    const reading2 = {
      id: 'r2',
      meterId: 'm1',
      confirmedValue: 400.0, // Invalid drop
      readAt: '2026-08-10T12:00:00Z'
    };

    expect(() => calculateMeasuredConsumption(reading1, reading2)).toThrow();
  });

  // Phase 2 Activity Consumption Tests
  it('deterministically calculates continuous activity consumption (e.g. 10 min shower at 9 L/min)', () => {
    const result = calculateActivityConsumption({
      category: ActivityCategory.SHOWER,
      durationSeconds: 600, // 10 minutes
      flowRateLpm: 9.0
    });

    expect(result.calculatedLiters).toBe(90);
    expect(result.calculatedM3).toBe(0.09);
    expect(result.classification).toBe(DataClassification.ESTIMATED);
  });

  it('deterministically calculates event-based activity consumption (e.g. 4 dual flushes at 6 L/flush)', () => {
    const result = calculateActivityConsumption({
      category: ActivityCategory.TOILET,
      eventCount: 4,
      volumePerEventLiters: 6.0
    });

    expect(result.calculatedLiters).toBe(24);
    expect(result.classification).toBe(DataClassification.ESTIMATED);
  });
});

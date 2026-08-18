/**
 * Pure Deterministic Spike and Anomaly Detection Engine for Saon AI
 * NO LLM DEPENDENCY
 */

import { 
  MeterReadingRecord, 
  WaterFingerprint, 
  AnomalyRecord, 
  AnomalySeverity, 
  DataClassification 
} from '@/types';
import { calculateMeasuredConsumption } from './calculator';
import { ActivitySessionRecord } from '@/lib/db/memoryStore';

/**
 * Deterministically evaluates meter readings and activity sessions against the household fingerprint to detect consumption anomalies.
 */
export function detectAnomalies(
  readings: MeterReadingRecord[] = [],
  sessions: ActivitySessionRecord[] = [],
  fingerprint: WaterFingerprint
): AnomalyRecord[] {
  const anomalies: AnomalyRecord[] = [];

  const sortedReadings = [...readings].sort(
    (a, b) => new Date(a.readAt).getTime() - new Date(b.readAt).getTime()
  );

  // 1. Analyze Measured Intervals for Hourly Spikes & Night Elevations
  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const inv = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
      const date = new Date(inv.currentReading.readAt);
      const hour = date.getHours();
      
      const expectedHourlyVolume = fingerprint.hourlyProfile[hour] || (fingerprint.typicalDailyLiters / 24);
      const expectedMin = 0;
      const expectedMax = Math.max(Math.round(expectedHourlyVolume * 2.2), 30);

      // Check Hourly Spike
      if (inv.deltaLiters > expectedMax && inv.durationHours <= 3) {
        const deviationLiters = Math.round((inv.deltaLiters - expectedHourlyVolume) * 10) / 10;
        const deviationPercent = expectedHourlyVolume > 0 
          ? Math.round(((inv.deltaLiters - expectedHourlyVolume) / expectedHourlyVolume) * 100)
          : 200;

        let severity: AnomalySeverity = 'LOW';
        if (inv.deltaLiters > expectedMax * 2.5 || deviationLiters > 150) {
          severity = 'HIGH';
        } else if (inv.deltaLiters > expectedMax * 1.5 || deviationLiters > 60) {
          severity = 'MEDIUM';
        }

        anomalies.push({
          id: `anom-h-${date.getTime()}-${i}`,
          timestamp: inv.currentReading.readAt.toString(),
          type: 'HOURLY_SPIKE',
          severity,
          observedValue: inv.deltaLiters,
          expectedMin,
          expectedMax,
          deviationLiters,
          deviationPercent,
          explanation: `Unusual consumption spike detected at ${hour}:00: ${inv.deltaLiters} L measured (expected range: ${expectedMin}–${expectedMax} L).`,
          code: 'HOURLY_SPIKE',
          params: { hour, deltaLiters: inv.deltaLiters, expectedMin, expectedMax },
          provenance: DataClassification.MEASURED
        });
      }

      // Check Elevated Night Baseline for intervals occurring between 00:00 and 06:00
      if (hour >= 0 && hour < 6 && inv.averageFlowRateLph > 3.0) {
        const expectedNightRate = fingerprint.baselineNightFlowRateLph;
        const deviationLiters = Math.round((inv.deltaLiters - (expectedNightRate * inv.durationHours)) * 10) / 10;
        const deviationPercent = expectedNightRate > 0
          ? Math.round(((inv.averageFlowRateLph - expectedNightRate) / expectedNightRate) * 100)
          : 150;

        let severity: AnomalySeverity = 'MEDIUM';
        if (inv.averageFlowRateLph > 6.0) {
          severity = 'HIGH';
        }

        anomalies.push({
          id: `anom-n-${date.getTime()}-${i}`,
          timestamp: inv.currentReading.readAt.toString(),
          type: 'ELEVATED_NIGHT_BASELINE',
          severity,
          observedValue: inv.deltaLiters,
          expectedMin: 0,
          expectedMax: Math.round(expectedNightRate * inv.durationHours * 1.5),
          deviationLiters,
          deviationPercent,
          explanation: `Nighttime baseline usage elevated (${inv.averageFlowRateLph} L/h during night hours, normal baseline is ${expectedNightRate} L/h).`,
          code: 'ELEVATED_NIGHT_BASELINE',
          params: { averageFlowRateLph: inv.averageFlowRateLph, expectedNightRate },
          provenance: DataClassification.MEASURED
        });
      }
    } catch {
      // ignore
    }
  }

  // 2. Analyze Daily Aggregate Spikes
  const dailyTotalsMap: Record<string, { liters: number; timestamp: string }> = {};
  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const inv = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
      const dayKey = new Date(inv.currentReading.readAt).toISOString().split('T')[0];
      if (!dailyTotalsMap[dayKey]) {
        dailyTotalsMap[dayKey] = { liters: 0, timestamp: inv.currentReading.readAt.toString() };
      }
      dailyTotalsMap[dayKey].liters += inv.deltaLiters;
    } catch {
      // ignore
    }
  }

  const expectedDailyMin = fingerprint.normalRangeMin;
  const expectedDailyMax = fingerprint.normalRangeMax > 0 ? fingerprint.normalRangeMax : 350;

  Object.entries(dailyTotalsMap).forEach(([dayKey, data]) => {
    if (data.liters > expectedDailyMax) {
      const deviationLiters = Math.round((data.liters - fingerprint.typicalDailyLiters) * 10) / 10;
      const deviationPercent = fingerprint.typicalDailyLiters > 0
        ? Math.round(((data.liters - fingerprint.typicalDailyLiters) / fingerprint.typicalDailyLiters) * 100)
        : 100;

      let severity: AnomalySeverity = 'MEDIUM';
      if (data.liters > expectedDailyMax * 1.8) {
        severity = 'HIGH';
      } else if (data.liters > expectedDailyMax * 1.3) {
        severity = 'MEDIUM';
      } else {
        severity = 'LOW';
      }

      const obsVal = Math.round(data.liters * 10) / 10;

      anomalies.push({
        id: `anom-d-${dayKey}`,
        timestamp: data.timestamp,
        type: 'DAILY_SPIKE',
        severity,
        observedValue: obsVal,
        expectedMin: expectedDailyMin,
        expectedMax: expectedDailyMax,
        deviationLiters,
        deviationPercent,
        explanation: `Daily household water consumption (${Math.round(data.liters)} L) exceeded normal range (${expectedDailyMin}–${expectedDailyMax} L).`,
        code: 'DAILY_SPIKE',
        params: { observedValue: Math.round(data.liters), expectedMin: expectedDailyMin, expectedMax: expectedDailyMax },
        provenance: DataClassification.MEASURED
      });
    }
  });

  // 3. Analyze Unexplained Reconciliation Differences (MEASURED vs ESTIMATED)
  let totalMeasuredLiters = 0;
  for (let i = 1; i < sortedReadings.length; i++) {
    try {
      const inv = calculateMeasuredConsumption(sortedReadings[i - 1], sortedReadings[i]);
      totalMeasuredLiters += inv.deltaLiters;
    } catch {
      // ignore
    }
  }

  const totalEstimatedLiters = sessions.reduce((acc, s) => acc + s.calculatedLiters, 0);

  if (totalMeasuredLiters > 0 && sessions.length > 0) {
    const unaccountedLiters = totalMeasuredLiters - totalEstimatedLiters;
    if (unaccountedLiters > 80 && (unaccountedLiters / totalMeasuredLiters) > 0.40) {
      const pct = Math.round((unaccountedLiters / totalMeasuredLiters) * 100);
      let severity: AnomalySeverity = 'MEDIUM';
      if (pct > 70 || unaccountedLiters > 200) {
        severity = 'HIGH';
      }

      const latestTimestamp = sortedReadings[sortedReadings.length - 1]?.readAt?.toString() || new Date().toISOString();

      anomalies.push({
        id: `anom-rec-${Date.now()}`,
        timestamp: latestTimestamp,
        type: 'RECONCILIATION_DISCREPANCY',
        severity,
        observedValue: Math.round(unaccountedLiters * 10) / 10,
        expectedMin: 0,
        expectedMax: Math.round(totalMeasuredLiters * 0.20),
        deviationLiters: Math.round(unaccountedLiters * 10) / 10,
        deviationPercent: pct,
        explanation: `Large reconciliation discrepancy: ${Math.round(unaccountedLiters)} L (${pct}%) of meter usage is unaccounted for by logged activities.`,
        code: 'RECONCILIATION_DISCREPANCY',
        params: { unaccountedLiters: Math.round(unaccountedLiters), percentage: pct },
        provenance: DataClassification.MEASURED
      });
    }
  }

  // Sort anomalies newest first
  return anomalies.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

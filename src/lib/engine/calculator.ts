/**
 * Pure Deterministic Consumption Calculator for Saon AI
 * NO LLM DEPENDENCY
 */

import { cubicMetersToLiters } from './converter';
import { ConsumptionIntervalResult, DataClassification, MeterReadingRecord, ActivityCategory } from '@/types';

export interface ActivityConsumptionParams {
  category: ActivityCategory;
  durationSeconds?: number | null;
  flowRateLpm?: number | null;
  eventCount?: number | null;
  volumePerEventLiters?: number | null;
}

export interface ActivityConsumptionResult {
  category: ActivityCategory;
  calculatedLiters: number;
  calculatedM3: number;
  classification: DataClassification.ESTIMATED;
  details: string;
}

/**
 * Calculates exact measured water consumption between two confirmed meter readings.
 */
export function calculateMeasuredConsumption(
  previousReading: MeterReadingRecord,
  currentReading: MeterReadingRecord,
  digitsBeforeDec: number = 5
): ConsumptionIntervalResult {
  const t1 = new Date(previousReading.readAt).getTime();
  const t2 = new Date(currentReading.readAt).getTime();

  if (isNaN(t1) || isNaN(t2)) {
    throw new Error('Invalid reading timestamp');
  }

  if (t2 < t1) {
    throw new Error('Current reading timestamp cannot be earlier than previous reading timestamp');
  }

  const v1 = previousReading.confirmedValue;
  const v2 = currentReading.confirmedValue;

  let deltaM3 = v2 - v1;

  // Handle mechanical meter rollover/wrap-around (e.g. 99999 m³ -> 00001 m³)
  if (deltaM3 < 0) {
    const maxReading = Math.pow(10, digitsBeforeDec);
    if (v1 > maxReading * 0.8 && v2 < maxReading * 0.2) {
      deltaM3 = (maxReading - v1) + v2;
    } else {
      throw new Error(`Current meter reading (${v2} m³) is smaller than previous reading (${v1} m³). Check values for entry error.`);
    }
  }

  // Round delta to 4 decimal places
  deltaM3 = Math.round(deltaM3 * 10000) / 10000;
  const deltaLiters = cubicMetersToLiters(deltaM3);

  const durationMs = t2 - t1;
  const durationHours = Math.max(durationMs / (1000 * 60 * 60), 0.0001); // avoid divide by zero
  const averageFlowRateLph = Math.round((deltaLiters / durationHours) * 100) / 100;

  return {
    previousReading,
    currentReading,
    deltaM3,
    deltaLiters,
    durationHours: Math.round(durationHours * 100) / 100,
    averageFlowRateLph,
    classification: DataClassification.MEASURED
  };
}

/**
 * Calculates estimated water consumption from logged activity parameters.
 * NO LLM DEPENDENCY - Deterministic calculation.
 * 
 * Formulas:
 * Continuous: Volume = (durationSeconds / 60) * flowRateLpm
 * Event:      Volume = eventCount * volumePerEventLiters
 */
export function calculateActivityConsumption(
  params: ActivityConsumptionParams
): ActivityConsumptionResult {
  const { category, durationSeconds, flowRateLpm, eventCount, volumePerEventLiters } = params;

  let calculatedLiters = 0;
  let details = '';

  if (eventCount && eventCount > 0 && volumePerEventLiters && volumePerEventLiters > 0) {
    // Discrete event calculation (e.g. toilet flushes, dishwasher cycles)
    calculatedLiters = eventCount * volumePerEventLiters;
    details = `${eventCount} event(s) × ${volumePerEventLiters} L/event`;
  } else if (durationSeconds && durationSeconds > 0 && flowRateLpm && flowRateLpm > 0) {
    // Continuous flow duration calculation (e.g. shower, sink, garden hose)
    const minutes = durationSeconds / 60;
    calculatedLiters = minutes * flowRateLpm;
    details = `${Math.round(minutes * 10) / 10} mins × ${flowRateLpm} L/min`;
  } else {
    throw new Error('Valid activity duration and flow rate or event parameters are required');
  }

  calculatedLiters = Math.round(calculatedLiters * 10) / 10;
  const calculatedM3 = Math.round((calculatedLiters / 1000) * 1000000) / 1000000;

  return {
    category,
    calculatedLiters,
    calculatedM3,
    classification: DataClassification.ESTIMATED,
    details
  };
}

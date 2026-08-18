import { describe, it, expect } from 'vitest';
import { MeterAnalysisSchema, ActivityAnalysisSchema } from '../../src/lib/ai/schemas';

describe('AI Output Zod Response Validation', () => {
  it('validates a valid AI meter analysis payload', () => {
    const rawPayload = {
      candidateValue: 352.14,
      confidence: 0.95,
      digitsDetected: '00352.14',
      meterConditionNotes: 'Clean glass',
      detectedUnit: 'CUBIC_METERS',
      classification: 'AI_INFERRED'
    };

    const parsed = MeterAnalysisSchema.parse(rawPayload);
    expect(parsed.candidateValue).toBe(352.14);
    expect(parsed.confidence).toBe(0.95);
    expect(parsed.classification).toBe('AI_INFERRED');
  });

  it('rejects invalid or negative candidate reading values', () => {
    const invalidPayload = {
      candidateValue: -50.0,
      confidence: 0.9,
      digitsDetected: '-50'
    };

    expect(() => MeterAnalysisSchema.parse(invalidPayload)).toThrow();
  });

  it('validates a valid AI activity analysis payload', () => {
    const rawPayload = {
      detectedCategory: 'SHOWER',
      suggestedFlowRateLpm: 9.5,
      confidence: 0.88,
      notes: 'Standard dual showerhead',
      classification: 'AI_INFERRED'
    };

    const parsed = ActivityAnalysisSchema.parse(rawPayload);
    expect(parsed.detectedCategory).toBe('SHOWER');
    expect(parsed.suggestedFlowRateLpm).toBe(9.5);
  });
});

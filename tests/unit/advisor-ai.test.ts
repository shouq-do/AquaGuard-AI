import { describe, it, expect } from 'vitest';
import { getMockAdvisorResponse, generateAdvisorInsights } from '@/lib/ai/advisorProvider';
import { AdvisorResponseSchema } from '@/lib/ai/schemas';
import { DataClassification } from '@/types';

describe('AI Water Advisor & Zod Validation', () => {
  it('validates mock advisor output using AdvisorResponseSchema', () => {
    const mockContext = {
      typicalDailyLiters: 300,
      baselineNightFlowRateLph: 4.5,
      fingerprintStatus: 'ESTABLISHED',
      leakStatus: 'POSSIBLE_LEAK',
      anomalyCount: 2,
      occupantsCount: 4,
      unaccountedLiters: 97
    };

    const result = getMockAdvisorResponse(mockContext);
    expect(result.classification).toBe(DataClassification.AI_INFERRED);
    expect(result.insights.length).toBeGreaterThan(0);

    const validated = AdvisorResponseSchema.parse(result);
    expect(validated.classification).toBe('AI_INFERRED');
  });

  it('gracefully falls back to MockAIProvider when GEMINI_API_KEY is not configured', async () => {
    const mockContext = {
      typicalDailyLiters: 200,
      baselineNightFlowRateLph: 0.5,
      fingerprintStatus: 'ESTABLISHED',
      leakStatus: 'NORMAL',
      anomalyCount: 0,
      occupantsCount: 4,
      unaccountedLiters: 0
    };

    const result = await generateAdvisorInsights(mockContext);
    expect(result.classification).toBe(DataClassification.AI_INFERRED);
    expect(result.insights).toBeDefined();
  });
});

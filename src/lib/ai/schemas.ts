import { z } from 'zod';

export const MeterAnalysisSchema = z.object({
  candidateValue: z.number().nonnegative({ message: 'Candidate reading value must be non-negative' }),
  confidence: z.number().min(0).max(1),
  digitsDetected: z.string(),
  meterConditionNotes: z.string().optional().default('Clear display'),
  detectedUnit: z.enum(['CUBIC_METERS', 'LITERS']).default('CUBIC_METERS'),
  classification: z.literal('AI_INFERRED').default('AI_INFERRED')
});

export type MeterAnalysisResult = z.infer<typeof MeterAnalysisSchema>;

export const ActivityAnalysisSchema = z.object({
  detectedCategory: z.enum([
    'SHOWER',
    'SINK',
    'TOILET',
    'WASHING_MACHINE',
    'DISHWASHER',
    'CLEANING',
    'IRRIGATION',
    'OTHER'
  ]),
  suggestedFlowRateLpm: z.number().positive(),
  confidence: z.number().min(0).max(1),
  notes: z.string().optional(),
  classification: z.literal('AI_INFERRED').default('AI_INFERRED')
});

export type ActivityAnalysisResult = z.infer<typeof ActivityAnalysisSchema>;

export const InsightItemSchema = z.object({
  type: z.enum(['USAGE_PATTERN', 'LEAK_WARNING', 'CONSERVATION_TIP', 'BENCHMARK_COMPARISON']),
  title: z.string().min(1),
  description: z.string().min(1),
  severity: z.enum(['INFO', 'WARNING', 'CRITICAL']),
  classification: z.literal('AI_INFERRED').default('AI_INFERRED')
});

export const InsightsSchema = z.object({
  insights: z.array(InsightItemSchema)
});

export type InsightsResult = z.infer<typeof InsightsSchema>;

export const RecommendationsSchema = z.object({
  recommendations: z.array(z.object({
    title: z.string(),
    actionableSteps: z.array(z.string()),
    potentialSavingsLiters: z.number().nullable().optional()
  }))
});

export type RecommendationsResult = z.infer<typeof RecommendationsSchema>;

export const AdvisorInsightItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  category: z.string(),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  actionableStep: z.string(),
  code: z.string().optional(),
  params: z.record(z.any()).optional()
});

export const AdvisorResponseSchema = z.object({
  insights: z.array(AdvisorInsightItemSchema),
  classification: z.literal('AI_INFERRED').default('AI_INFERRED')
});

export type AdvisorResponseResult = z.infer<typeof AdvisorResponseSchema>;


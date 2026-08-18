/**
 * MOCK AI PROVIDER FOR LOCAL DEVELOPMENT AND TEST SUITES
 * Clearly labeled as mock implementation.
 * All responses are parsed and validated through Zod schemas.
 */

import { AIProvider, DeterministicConsumptionContext } from './provider';
import { 
  MeterAnalysisSchema, 
  MeterAnalysisResult, 
  ActivityAnalysisSchema, 
  ActivityAnalysisResult, 
  InsightsSchema, 
  InsightsResult, 
  RecommendationsSchema, 
  RecommendationsResult 
} from './schemas';

export class MockAIProvider implements AIProvider {
  async analyzeMeterImage(imageBuffer: Buffer, mimeType: string): Promise<MeterAnalysisResult> {
    // Generate deterministic mock output based on image buffer length or timestamp
    const baseValue = 352.14;
    const offset = (imageBuffer.length % 10) * 0.05;
    const candidateValue = Math.round((baseValue + offset) * 100) / 100;

    const mockPayload = {
      candidateValue,
      confidence: 0.94,
      digitsDetected: `00${Math.floor(candidateValue)}`,
      meterConditionNotes: '[DEV MOCK] Simulated meter dial reading with high clarity',
      detectedUnit: 'CUBIC_METERS',
      classification: 'AI_INFERRED'
    };

    return MeterAnalysisSchema.parse(mockPayload);
  }

  async analyzeActivityImage(imageBuffer: Buffer, mimeType: string): Promise<ActivityAnalysisResult> {
    const mockPayload = {
      detectedCategory: 'SHOWER',
      suggestedFlowRateLpm: 9.0,
      confidence: 0.91,
      notes: '[DEV MOCK] Identified standard residential shower fixture',
      classification: 'AI_INFERRED'
    };

    return ActivityAnalysisSchema.parse(mockPayload);
  }

  async generateInsights(context: DeterministicConsumptionContext): Promise<InsightsResult> {
    const mockPayload = {
      insights: [
        {
          type: 'USAGE_PATTERN',
          title: '[DEV MOCK] Peak Morning Consumption',
          description: 'Highest water usage observed between 07:00 AM and 09:00 AM.',
          severity: 'INFO',
          classification: 'AI_INFERRED'
        },
        {
          type: 'CONSERVATION_TIP',
          title: '[DEV MOCK] Shower Optimization',
          description: 'Reducing shower duration by 2 minutes saves approximately 36 Liters daily.',
          severity: 'INFO',
          classification: 'AI_INFERRED'
        }
      ]
    };

    return InsightsSchema.parse(mockPayload);
  }

  async generateRecommendations(context: DeterministicConsumptionContext): Promise<RecommendationsResult> {
    const mockPayload = {
      recommendations: [
        {
          title: '[DEV MOCK] Install Aerators on Main Bathroom Sinks',
          actionableSteps: [
            'Purchase 5 L/min low-flow aerators',
            'Unscrew existing faucet nozzle and fit new aerator',
            'Verify leak tightness'
          ],
          potentialSavingsLiters: 150
        }
      ]
    };

    return RecommendationsSchema.parse(mockPayload);
  }
}

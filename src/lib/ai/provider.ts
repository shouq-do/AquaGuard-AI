import { 
  MeterAnalysisResult, 
  ActivityAnalysisResult, 
  InsightsResult, 
  RecommendationsResult 
} from './schemas';

export interface DeterministicConsumptionContext {
  householdId: string;
  occupantsCount: number;
  totalMeasuredLiters: number;
  totalEstimatedLiters: number;
  unaccountedLiters: number;
  categoryBreakdown: Record<string, number>;
  activeAnomaliesCount: number;
}

export interface AIProvider {
  /**
   * Multimodal vision analysis of a water meter photograph.
   * Clearly labeled as AI_INFERRED output requiring user confirmation.
   */
  analyzeMeterImage(imageBuffer: Buffer, mimeType: string): Promise<MeterAnalysisResult>;

  /**
   * Multimodal vision analysis of an activity photo (appliance label, shower fixture, etc.).
   */
  analyzeActivityImage(imageBuffer: Buffer, mimeType: string): Promise<ActivityAnalysisResult>;

  /**
   * Qualitative insight generation based on deterministic consumption data.
   */
  generateInsights(context: DeterministicConsumptionContext): Promise<InsightsResult>;

  /**
   * Personalized water conservation recommendation synthesis.
   */
  generateRecommendations(context: DeterministicConsumptionContext): Promise<RecommendationsResult>;
}

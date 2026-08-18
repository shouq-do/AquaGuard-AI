/**
 * PRODUCTION GEMINI MULTIMODAL VISION AI PROVIDER
 * Parses meter photos, activity photos, and generates insights.
 * All outputs validated through Zod schemas before application use.
 */

import { GoogleGenAI } from '@google/genai';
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

export class GeminiAIProvider implements AIProvider {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('Gemini API key is required for GeminiAIProvider');
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async analyzeMeterImage(imageBuffer: Buffer, mimeType: string): Promise<MeterAnalysisResult> {
    const prompt = `Analyze this household water meter photograph carefully.
Extract the numerical water meter reading shown on the meter digits or dials.
Return a raw JSON object with the following structure:
{
  "reading": <numerical reading value in cubic meters, e.g. 438.39>,
  "unit": "CUBIC_METERS",
  "confidence": <number between 0 and 1>,
  "digitsDetected": "<string of exact raw digits>",
  "meterConditionNotes": "<short description of display visibility>"
}`;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: [
          prompt,
          {
            inlineData: {
              data: imageBuffer.toString('base64'),
              mimeType
            }
          }
        ],
        config: {
          responseMimeType: 'application/json'
        }
      });

      const text = response.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to extract valid JSON from Gemini Vision output');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      const readingVal = typeof parsed.reading === 'number' 
        ? parsed.reading 
        : (typeof parsed.candidateValue === 'number' ? parsed.candidateValue : parseFloat(parsed.reading || parsed.candidateValue || 'NaN'));

      const confidenceVal = typeof parsed.confidence === 'number'
        ? parsed.confidence
        : parseFloat(parsed.confidence || '0.8');

      if (isNaN(readingVal) || readingVal < 0) {
        throw new Error('Invalid numeric reading extracted from Gemini Vision response');
      }

      const unitVal = parsed.unit || parsed.detectedUnit || 'CUBIC_METERS';
      const normalizedUnit = (unitVal === 'LITERS' || unitVal === 'L') ? 'LITERS' : 'CUBIC_METERS';

      return MeterAnalysisSchema.parse({
        candidateValue: readingVal,
        confidence: isNaN(confidenceVal) ? 0.8 : Math.min(1, Math.max(0, confidenceVal)),
        digitsDetected: parsed.digitsDetected || parsed.digits || String(readingVal),
        meterConditionNotes: parsed.meterConditionNotes || 'Clear display reading',
        detectedUnit: normalizedUnit,
        classification: 'AI_INFERRED'
      });
    } catch (err: any) {
      console.error('Gemini Vision analysis error:', err?.message || err);
      throw new Error(`Gemini Vision analysis failed: ${err?.message || 'Unknown error'}`);
    }
  }

  async analyzeActivityImage(imageBuffer: Buffer, mimeType: string): Promise<ActivityAnalysisResult> {
    const prompt = `Analyze this household water activity fixture/appliance photo.
Categorize the activity (SHOWER, SINK, TOILET, WASHING_MACHINE, DISHWASHER, CLEANING, IRRIGATION, OTHER)
and estimate standard flow rate in Liters/min or per cycle.
Return raw JSON matching:
{
  "detectedCategory": "<CATEGORY>",
  "suggestedFlowRateLpm": <number>,
  "confidence": <number 0-1>,
  "notes": "<short explanation>"
}`;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: [
          prompt,
          {
            inlineData: {
              data: imageBuffer.toString('base64'),
              mimeType
            }
          }
        ],
        config: {
          responseMimeType: 'application/json'
        }
      });

      const text = response.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Failed to extract JSON from Gemini Activity Vision output');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      return ActivityAnalysisSchema.parse({ ...parsed, classification: 'AI_INFERRED' });
    } catch (err: any) {
      console.error('Gemini Activity analysis error:', err?.message || err);
      throw new Error(`Gemini Activity analysis failed: ${err?.message || 'Unknown error'}`);
    }
  }

  async generateInsights(context: DeterministicConsumptionContext): Promise<InsightsResult> {
    const prompt = `You are Saon AI water advisor. Given the following deterministic household metrics:
- Household ID: ${context.householdId}
- Occupants: ${context.occupantsCount}
- Measured Liters: ${context.totalMeasuredLiters} L
- Estimated Logged Liters: ${context.totalEstimatedLiters} L
- Unaccounted Liters: ${context.unaccountedLiters} L
Provide structured water conservation insights in JSON format:
{
  "insights": [
    {
      "type": "USAGE_PATTERN" | "LEAK_WARNING" | "CONSERVATION_TIP" | "BENCHMARK_COMPARISON",
      "title": "<short title>",
      "description": "<detailed action-oriented message>",
      "severity": "INFO" | "WARNING" | "CRITICAL"
    }
  ]
}`;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const text = response.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Invalid JSON in insights');
      const parsed = JSON.parse(jsonMatch[0]);
      return InsightsSchema.parse(parsed);
    } catch (err: any) {
      console.error('Gemini insights generation error:', err?.message || err);
      throw new Error(`Gemini insights generation failed: ${err?.message || 'Unknown error'}`);
    }
  }

  async generateRecommendations(context: DeterministicConsumptionContext): Promise<RecommendationsResult> {
    const prompt = `Synthesize 2 actionable water saving recommendations based on:
Occupants: ${context.occupantsCount}, Measured volume: ${context.totalMeasuredLiters}L.
Return JSON:
{
  "recommendations": [
    {
      "title": "<title>",
      "actionableSteps": ["<step 1>", "<step 2>"],
      "potentialSavingsLiters": <number>
    }
  ]
}`;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json'
        }
      });

      const text = response.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Invalid JSON in recommendations');
      const parsed = JSON.parse(jsonMatch[0]);
      return RecommendationsSchema.parse(parsed);
    } catch (err: any) {
      console.error('Gemini recommendations generation error:', err?.message || err);
      throw new Error(`Gemini recommendations generation failed: ${err?.message || 'Unknown error'}`);
    }
  }
}

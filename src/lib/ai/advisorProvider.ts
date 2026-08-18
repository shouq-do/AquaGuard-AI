/**
 * AI Water Advisor Provider for Saon AI
 * 
 * Generates personalized, contextual water-saving advice and explains existing fingerprint/leak signals.
 * MINIMIZES DATA SENT TO LLM: Sends only sanitized numerical summary context (no PII, no photos).
 * LLM DOES NOT DO MATH: All numerical totals are pre-calculated by deterministic TypeScript engines.
 * All outputs validated with Zod and tagged AI_INFERRED.
 */

import { GoogleGenAI } from '@google/genai';
import { AdvisorResponse, DataClassification } from '@/types';
import { AdvisorResponseSchema } from './schemas';
import { env } from '@/lib/env';

export interface AdvisorContextParams {
  typicalDailyLiters: number;
  baselineNightFlowRateLph: number;
  fingerprintStatus: string;
  leakStatus: string;
  anomalyCount: number;
  occupantsCount: number;
  unaccountedLiters: number;
}

/**
 * Fallback Mock AI Advisor implementation when GEMINI_API_KEY is unavailable.
 */
export function getMockAdvisorResponse(ctx: AdvisorContextParams): AdvisorResponse {
  const insights = [];

  if (ctx.leakStatus === 'POSSIBLE_LEAK' || ctx.baselineNightFlowRateLph > 2.5) {
    insights.push({
      id: 'adv-leak-1',
      title: 'Prioritize Nighttime Leak Inspection',
      text: 'Continuous baseline consumption recorded during nighttime zero-demand hours indicates a potential background leak in plumbing fixtures.',
      category: 'LEAK_PREVENTION',
      priority: 'HIGH' as const,
      actionableStep: 'Inspect toilet flapper seals, water heater relief valves, and garden irrigation lines.',
      code: 'LEAK_INSPECTION_PRIORITY',
      params: { nightFlowLph: ctx.baselineNightFlowRateLph }
    });
  }

  if (ctx.typicalDailyLiters > 0) {
    const perCapita = Math.round(ctx.typicalDailyLiters / Math.max(ctx.occupantsCount, 1));
    insights.push({
      id: 'adv-usage-2',
      title: 'Optimize Household Daily Water Profile',
      text: `Household average daily consumption stands at ${ctx.typicalDailyLiters} Liters (${perCapita} L/person/day for ${ctx.occupantsCount} occupants).`,
      category: 'CONSERVATION',
      priority: 'MEDIUM' as const,
      actionableStep: 'Install low-flow aerators on bathroom faucets to reduce volumetric flow rate without compromising pressure.',
      code: 'OPTIMIZE_DAILY_PROFILE',
      params: { perCapita, occupants: ctx.occupantsCount }
    });
  }

  if (ctx.unaccountedLiters > 50) {
    insights.push({
      id: 'adv-rec-3',
      title: 'Log Unrecorded Routine Water Activities',
      text: `There is an unaccounted gap of ${ctx.unaccountedLiters} Liters between confirmed meter readings and logged activity sessions.`,
      category: 'ACTIVITY_TRACKING',
      priority: 'LOW' as const,
      actionableStep: 'Log unrecorded routine uses such as outdoor garden watering or manual dishwashing to improve reconciliation accuracy.',
      code: 'LOG_ROUTINE_ACTIVITIES',
      params: { unaccountedLiters: ctx.unaccountedLiters }
    });
  }

  return {
    insights,
    classification: DataClassification.AI_INFERRED
  };
}

/**
 * Primary entry point for AI Water Advisor.
 * Sends sanitized structured context only (no images or PII).
 */
export async function generateAdvisorInsights(ctx: AdvisorContextParams): Promise<AdvisorResponse> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    if (env.isProduction) {
      return {
        insights: [
          {
            id: 'adv-service-unavailable',
            title: 'AI Advisor Service Unavailable',
            text: 'The AI Advisor engine is currently unconfigured or unavailable in this production environment.',
            category: 'SYSTEM',
            priority: 'LOW' as const,
            actionableStep: 'Please contact system administrator to configure GEMINI_API_KEY.',
            code: 'AI_SERVICE_UNAVAILABLE'
          }
        ],
        classification: DataClassification.AI_INFERRED
      };
    }
    // Graceful fallback to MockAIProvider in development mode
    return getMockAdvisorResponse(ctx);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are Saon AI Water Advisor. Analyze this sanitized household water summary:
- Typical Daily Volume: ${ctx.typicalDailyLiters} Liters
- Night Baseline Flow Rate: ${ctx.baselineNightFlowRateLph} L/h
- Fingerprint Status: ${ctx.fingerprintStatus}
- Continuous Leak Status: ${ctx.leakStatus}
- Detected Anomalies Count: ${ctx.anomalyCount}
- Occupants Count: ${ctx.occupantsCount}
- Unaccounted Gap: ${ctx.unaccountedLiters} Liters

Provide 2 to 3 contextual, prioritized recommendations in JSON format matching this schema:
{
  "insights": [
    {
      "id": "string",
      "title": "string title",
      "text": "contextual explanation",
      "category": "LEAK_PREVENTION" | "CONSERVATION" | "ACTIVITY_TRACKING",
      "priority": "HIGH" | "MEDIUM" | "LOW",
      "actionableStep": "concrete step to take",
      "code": "optional_string_code"
    }
  ]
}
Do NOT perform numerical calculations. Return JSON only.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });

    const jsonText = response.text || '';
    const parsed = JSON.parse(jsonText);
    
    // Validate AI output with Zod
    const validated = AdvisorResponseSchema.parse({
      ...parsed,
      classification: DataClassification.AI_INFERRED
    });

    return {
      insights: validated.insights.map((item, idx) => ({
        ...item,
        id: item.id || `adv-ai-${idx}`
      })),
      classification: DataClassification.AI_INFERRED
    };
  } catch (error) {
    console.warn('Gemini Advisor call failed or returned invalid JSON:', error);
    if (env.isProduction) {
      return {
        insights: [
          {
            id: 'adv-service-unavailable',
            title: 'AI Advisor Service Unavailable',
            text: 'The AI Advisor service encountered an error and is currently unavailable.',
            category: 'SYSTEM',
            priority: 'LOW' as const,
            actionableStep: 'Please try again later or verify AI service status.',
            code: 'AI_SERVICE_UNAVAILABLE'
          }
        ],
        classification: DataClassification.AI_INFERRED
      };
    }
    return getMockAdvisorResponse(ctx);
  }
}

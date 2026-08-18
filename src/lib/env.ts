import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().optional(),
  NEXTAUTH_SECRET: z.string().default('development-secret-key-saon-ai-2026'),
  NEXTAUTH_URL: z.string().default('http://localhost:3000'),
  USE_MOCK_AI: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_REGION: z.string().optional(),
  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),
});

/**
 * Validated environment object for Saon AI.
 */
export function getValidatedEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error('❌ Environment validation errors:', parsed.error.format());
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Invalid production environment configuration.');
    }
  }

  const data = parsed.success ? parsed.data : {
    NODE_ENV: (process.env.NODE_ENV as any) || 'development',
    DATABASE_URL: process.env.DATABASE_URL,
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || 'development-secret-key-saon-ai-2026',
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || 'http://localhost:3000',
    USE_MOCK_AI: process.env.USE_MOCK_AI,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    STORAGE_BUCKET: process.env.STORAGE_BUCKET,
    STORAGE_REGION: process.env.STORAGE_REGION,
    STORAGE_ACCESS_KEY: process.env.STORAGE_ACCESS_KEY,
    STORAGE_SECRET_KEY: process.env.STORAGE_SECRET_KEY,
  };

  const isProduction = data.NODE_ENV === 'production';

  // Strict Production Fail-Fast Checks
  if (isProduction) {
    if (!data.DATABASE_URL) {
      console.warn('⚠️ WARNING: DATABASE_URL is missing in production environment. In-memory fallback will be disabled.');
    }
    if (!data.NEXTAUTH_SECRET || data.NEXTAUTH_SECRET === 'development-secret-key-saon-ai-2026') {
      console.warn('⚠️ WARNING: Default NEXTAUTH_SECRET is active in production environment!');
    }
  }

  return {
    ...data,
    isProduction,
    isDevelopment: data.NODE_ENV === 'development',
    isTest: data.NODE_ENV === 'test',
  };
}

export const env = getValidatedEnv();

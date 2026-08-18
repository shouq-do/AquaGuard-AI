import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getAIProvider } from '../../src/lib/ai';
import { GeminiAIProvider } from '../../src/lib/ai/gemini';
import { MockAIProvider } from '../../src/lib/ai/mock';

describe('GeminiAIProvider Integration & Factory', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('instantiates GeminiAIProvider when USE_MOCK_AI is false and GEMINI_API_KEY is present', () => {
    process.env.USE_MOCK_AI = 'false';
    (process.env as any).NODE_ENV = 'development';
    process.env.GEMINI_API_KEY = 'test-gemini-key-12345';

    const provider = getAIProvider();
    expect(provider).toBeInstanceOf(GeminiAIProvider);
  });

  it('falls back to MockAIProvider when USE_MOCK_AI is true or NODE_ENV is test', () => {
    process.env.USE_MOCK_AI = 'true';
    (process.env as any).NODE_ENV = 'test';
    process.env.GEMINI_API_KEY = 'test-gemini-key-12345';

    const provider = getAIProvider();
    expect(provider).toBeInstanceOf(MockAIProvider);
  });

  it('throws an error if GeminiAIProvider is constructed without an API key', () => {
    expect(() => new GeminiAIProvider('')).toThrow('Gemini API key is required');
  });
});

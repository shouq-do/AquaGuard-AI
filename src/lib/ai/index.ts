import { AIProvider } from './provider';
import { GeminiAIProvider } from './gemini';
import { MockAIProvider } from './mock';

export function getAIProvider(): AIProvider {
  const useMock = process.env.USE_MOCK_AI === 'true' || process.env.NODE_ENV === 'test';
  const apiKey = process.env.GEMINI_API_KEY;

  if (useMock || !apiKey) {
    console.info('[Saon AI] Using MockAIProvider for vision analysis and insights.');
    return new MockAIProvider();
  }

  return new GeminiAIProvider(apiKey);
}

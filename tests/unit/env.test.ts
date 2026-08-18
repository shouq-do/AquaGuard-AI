import { describe, it, expect } from 'vitest';
import { getValidatedEnv } from '@/lib/env';

describe('Environment Validation', () => {
  it('validates environment schema and returns helper flags', () => {
    const validated = getValidatedEnv();
    expect(validated).toBeDefined();
    expect(typeof validated.isProduction).toBe('boolean');
    expect(typeof validated.isDevelopment).toBe('boolean');
  });
});

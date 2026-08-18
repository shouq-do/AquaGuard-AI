import { describe, it, expect } from 'vitest';
import { Repository } from '@/lib/db/repository';

describe('Data Access Repository Layer', () => {
  it('fetches readings and sessions from memory store in development mode', async () => {
    const householdId = 'household-riyadh-01';
    const readings = await Repository.getMeterReadings(householdId);
    const sessions = await Repository.getActivitySessions(householdId);

    expect(Array.isArray(readings)).toBe(true);
    expect(Array.isArray(sessions)).toBe(true);
    expect(readings.length).toBeGreaterThan(0);
    expect(sessions.length).toBeGreaterThan(0);
  });
});

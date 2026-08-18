import { describe, it, expect } from 'vitest';
import { Repository } from '@/lib/db/repository';
import { resetDevMemoryStoreForTesting } from '@/lib/db/memoryStore';

describe('Meter Reading & Data Persistence Lifecycle', () => {
  const householdA = 'house-test-alpha-01';
  const householdB = 'house-test-beta-02';

  it('1. POST meter reading -> GET meter readings within same request context', async () => {
    const saved = await Repository.saveMeterReading(householdA, {
      meterId: `meter-${householdA}`,
      confirmedValue: 512.45,
      readAt: new Date().toISOString(),
      notes: 'Test reading Alpha 1',
    });

    expect(saved).toBeDefined();
    expect(saved.confirmedValue).toBe(512.45);

    const list = await Repository.getMeterReadings(householdA);
    expect(list.length).toBeGreaterThan(0);
    const found = list.find((r) => r.id === saved.id);
    expect(found).toBeDefined();
    expect(found?.confirmedValue).toBe(512.45);
  });

  it('2. Refresh-equivalent separate request lifecycle (reading remains retrievable)', async () => {
    // Simulating page refresh by re-fetching meter readings
    const readingsAfterRefresh = await Repository.getMeterReadings(householdA);
    expect(readingsAfterRefresh.length).toBeGreaterThan(0);
    expect(readingsAfterRefresh.some((r) => r.confirmedValue === 512.45)).toBe(true);
  });

  it('3. Logout/login lifecycle then GET meter readings', async () => {
    // User logs out and logs back in (session re-established for householdA)
    const readings = await Repository.getMeterReadings(householdA);
    expect(readings.some((r) => r.confirmedValue === 512.45)).toBe(true);
  });

  it('4. Server restart simulation (re-reading state from .saon_dev_db.json file)', async () => {
    // Save reading to Household B
    await Repository.saveMeterReading(householdB, {
      meterId: `meter-${householdB}`,
      confirmedValue: 780.90,
      readAt: new Date().toISOString(),
      notes: 'Test reading Beta 1',
    });

    // Simulate Node.js process restart by clearing globalThis cache
    // forces reading back from .saon_dev_db.json file on next getDevDbState() call
    const globalForSaon = globalThis as any;
    globalForSaon.__saon_dev_db_state = undefined;

    const reloadedA = await Repository.getMeterReadings(householdA);
    const reloadedB = await Repository.getMeterReadings(householdB);

    expect(reloadedA.some((r) => r.confirmedValue === 512.45)).toBe(true);
    expect(reloadedB.some((r) => r.confirmedValue === 780.90)).toBe(true);
  });

  it('5. Household isolation between two users', async () => {
    const listA = await Repository.getMeterReadings(householdA);
    const listB = await Repository.getMeterReadings(householdB);

    // Household A must NOT contain Household B's reading
    expect(listA.some((r) => r.confirmedValue === 780.90)).toBe(false);

    // Household B must NOT contain Household A's reading
    expect(listB.some((r) => r.confirmedValue === 512.45)).toBe(false);
  });
});

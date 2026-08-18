import { describe, it, expect } from 'vitest';
import { calculateTariffCost } from '@/lib/engine/tariffCalculator';
import { TariffConfig, DataClassification } from '@/types';

describe('Water Tariff Engine', () => {
  const sampleTariff: TariffConfig = {
    id: 't1',
    name: 'Sample Tariff',
    currency: 'SAR',
    effectiveDate: '2026-01-01',
    isDemo: true,
    fixedServiceFee: 5.0,
    tiers: [
      { upToM3: 15, ratePerM3: 0.15 },
      { upToM3: 30, ratePerM3: 1.00 },
      { upToM3: null, ratePerM3: 3.00 }
    ]
  };

  it('safely handles missing tariff configuration by returning configAvailable: false', () => {
    const result = calculateTariffCost(25, null);
    expect(result.configAvailable).toBe(false);
    expect(result.totalCost).toBe(0);
    expect(result.tierBreakdown.length).toBe(0);
  });

  it('calculates exact tier-by-tier billing and total cost deterministically', () => {
    // 25 m³ total:
    // Tier 1 (0 to 15 m³): 15 * 0.15 = 2.25 SAR
    // Tier 2 (15 to 30 m³): 10 * 1.00 = 10.00 SAR
    // Tier 3 (30+ m³): 0 m³
    // Fixed fee: 5.00 SAR
    // Total = 2.25 + 10.00 + 5.00 = 17.25 SAR
    const result = calculateTariffCost(25, sampleTariff);

    expect(result.configAvailable).toBe(true);
    expect(result.totalVolumeM3).toBe(25);
    expect(result.tierBreakdown.length).toBe(3);
    expect(result.tierBreakdown[0].cost).toBe(2.25);
    expect(result.tierBreakdown[1].cost).toBe(10);
    expect(result.tierBreakdown[2].cost).toBe(0);
    expect(result.totalCost).toBe(17.25);
    expect(result.currency).toBe('SAR');
    expect(result.classification).toBe(DataClassification.ESTIMATED);
  });

  it('preserves demo tag on tariff config', () => {
    const result = calculateTariffCost(10, sampleTariff);
    expect(result.config?.isDemo).toBe(true);
  });
});

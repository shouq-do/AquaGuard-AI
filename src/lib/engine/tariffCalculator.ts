/**
 * Pure Deterministic Water Tariff Calculator for Saon AI
 * NO LLM DEPENDENCY
 * 
 * Computes water utility billing and tier breakdowns based on configurable tariff schedules.
 * If no valid tariff configuration is supplied, safely returns configAvailable: false.
 */

import { TariffConfig, TariffCalculationResult, DataClassification } from '@/types';

/**
 * Calculates exact tier-by-tier bill breakdown and total cost in currency (e.g. SAR).
 */
export function calculateTariffCost(
  volumeM3: number = 0,
  config?: TariffConfig | null
): TariffCalculationResult {
  if (!config || !config.tiers || config.tiers.length === 0) {
    return {
      configAvailable: false,
      totalVolumeM3: Math.max(Math.round(volumeM3 * 1000) / 1000, 0),
      tierBreakdown: [],
      fixedServiceFee: 0,
      totalCost: 0,
      currency: 'SAR',
      classification: DataClassification.ESTIMATED
    };
  }

  const safeVolumeM3 = Math.max(Math.round(volumeM3 * 1000) / 1000, 0);
  let remainingVolume = safeVolumeM3;
  let previousThresholdM3 = 0;

  const tierBreakdown: Array<{
    tierIndex: number;
    volumeM3: number;
    ratePerM3: number;
    cost: number;
  }> = [];

  let tiersCostSum = 0;

  // Process tiers in order
  config.tiers.forEach((tier, index) => {
    if (remainingVolume <= 0 && index > 0) {
      // Record tier with 0 volume used
      tierBreakdown.push({
        tierIndex: index + 1,
        volumeM3: 0,
        ratePerM3: tier.ratePerM3,
        cost: 0
      });
      return;
    }

    const tierMax = tier.upToM3;
    let tierVolumeCapacity = Number.POSITIVE_INFINITY;
    if (tierMax !== null && tierMax !== undefined && tierMax > previousThresholdM3) {
      tierVolumeCapacity = tierMax - previousThresholdM3;
    }

    const volumeInTier = Math.min(remainingVolume, tierVolumeCapacity);
    const costInTier = Math.round(volumeInTier * tier.ratePerM3 * 100) / 100;

    tierBreakdown.push({
      tierIndex: index + 1,
      volumeM3: Math.round(volumeInTier * 1000) / 1000,
      ratePerM3: tier.ratePerM3,
      cost: costInTier
    });

    tiersCostSum += costInTier;
    remainingVolume = Math.max(remainingVolume - volumeInTier, 0);

    if (tierMax !== null && tierMax !== undefined) {
      previousThresholdM3 = tierMax;
    }
  });

  const fixedFee = config.fixedServiceFee || 0;
  const totalCost = Math.round((tiersCostSum + fixedFee) * 100) / 100;

  return {
    configAvailable: true,
    config,
    totalVolumeM3: safeVolumeM3,
    tierBreakdown,
    fixedServiceFee: fixedFee,
    totalCost,
    currency: config.currency || 'SAR',
    classification: DataClassification.ESTIMATED
  };
}

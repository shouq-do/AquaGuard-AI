/**
 * Pure Deterministic Unit Converter for Saon AI
 * NO LLM DEPENDENCY
 */

/**
 * Converts cubic meters (m³) to Liters (L)
 * 1 m³ = 1,000 Liters
 */
export function cubicMetersToLiters(m3: number): number {
  if (isNaN(m3) || m3 < 0) {
    throw new Error('Invalid cubic meters value');
  }
  return Math.round((m3 * 1000) * 1000) / 1000;
}

/**
 * Converts Liters (L) to cubic meters (m³)
 * 1000 Liters = 1 m³
 */
export function litersToCubicMeters(liters: number): number {
  if (isNaN(liters) || liters < 0) {
    throw new Error('Invalid liters value');
  }
  return Math.round((liters / 1000) * 1000000) / 1000000;
}

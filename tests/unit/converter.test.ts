import { describe, it, expect } from 'vitest';
import { cubicMetersToLiters, litersToCubicMeters } from '../../src/lib/engine/converter';

describe('Deterministic Unit Converter', () => {
  it('correctly converts cubic meters to Liters', () => {
    expect(cubicMetersToLiters(1)).toBe(1000);
    expect(cubicMetersToLiters(0.5)).toBe(500);
    expect(cubicMetersToLiters(0.14)).toBe(140);
    expect(cubicMetersToLiters(0)).toBe(0);
  });

  it('correctly converts Liters to cubic meters', () => {
    expect(litersToCubicMeters(1000)).toBe(1);
    expect(litersToCubicMeters(500)).toBe(0.5);
    expect(litersToCubicMeters(140)).toBe(0.14);
    expect(litersToCubicMeters(0)).toBe(0);
  });

  it('throws an error for invalid negative input values', () => {
    expect(() => cubicMetersToLiters(-5)).toThrow();
    expect(() => litersToCubicMeters(-100)).toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import {
  createDefaultLevitationParams,
  levitationResultToCsv,
  simulateAcousticCrystallization,
} from './levitationModel';

describe('acoustic levitation crystallization model', () => {
  it('stably levitates default droplet and achieves higher polymorph purity than vial control', () => {
    const res = simulateAcousticCrystallization(createDefaultLevitationParams());
    expect(res.isStablyLevitated).toBe(true);
    expect(res.radiationForceToGravity).toBeGreaterThan(1.05);
    expect(res.finalLevitatedPurityPct).toBeGreaterThan(res.finalVialPurityPct);
    expect(res.bioavailabilityGainPct).toBeGreaterThan(0);
  });

  it('drops out of levitation when SPL is too low for droplet mass', () => {
    const res = simulateAcousticCrystallization({
      ...createDefaultLevitationParams(),
      soundPressureDb: 148,
      dropletRadiusMm: 2.1,
    });
    expect(res.isStablyLevitated).toBe(false);
    expect(res.radiationForceToGravity).toBeLessThan(1.05);
  });

  it('exports valid CSV rows', () => {
    const res = simulateAcousticCrystallization(createDefaultLevitationParams());
    const csv = levitationResultToCsv(res);
    const lines = csv.trim().split('\n');
    expect(lines.length).toBe(res.timeMin.length + 1);
  });
});

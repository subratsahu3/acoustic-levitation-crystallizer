export type DrugCompoundId = 'acetaminophen' | 'carbamazepine' | 'indomethacin' | 'ritonavir';

export interface DrugCompoundSpec {
  id: DrugCompoundId;
  name: string;
  targetPolymorph: string;
  unwantedPolymorph: string;
  equilibriumSolubilityMgMl: number;
  densityKgM3: number;
  surfaceTensionNm: number;
  baseBioavailabilityPct: number;
  levitatedBioavailabilityPct: number;
  heterogeneousContactAngleDeg: number;
}

export const DRUG_COMPOUNDS: Record<DrugCompoundId, DrugCompoundSpec> = {
  acetaminophen: {
    id: 'acetaminophen',
    name: 'Acetaminophen (Paracetamol)',
    targetPolymorph: 'Form II (Orthorhombic, direct-compressible)',
    unwantedPolymorph: 'Form I (Monoclinic, poor tabletability)',
    equilibriumSolubilityMgMl: 14.3,
    densityKgM3: 1260,
    surfaceTensionNm: 0.048,
    baseBioavailabilityPct: 72,
    levitatedBioavailabilityPct: 89,
    heterogeneousContactAngleDeg: 38,
  },
  carbamazepine: {
    id: 'carbamazepine',
    name: 'Carbamazepine (BCS Class II)',
    targetPolymorph: 'Form III / Nano-amorphous dispersion',
    unwantedPolymorph: 'Form I / Dihydrate needles',
    equilibriumSolubilityMgMl: 0.18,
    densityKgM3: 1340,
    surfaceTensionNm: 0.052,
    baseBioavailabilityPct: 48,
    levitatedBioavailabilityPct: 81,
    heterogeneousContactAngleDeg: 32,
  },
  indomethacin: {
    id: 'indomethacin',
    name: 'Indomethacin',
    targetPolymorph: 'α-Form / Stabilized Amorphous',
    unwantedPolymorph: 'γ-Form (low dissolution rate)',
    equilibriumSolubilityMgMl: 0.035,
    densityKgM3: 1310,
    surfaceTensionNm: 0.045,
    baseBioavailabilityPct: 44,
    levitatedBioavailabilityPct: 78,
    heterogeneousContactAngleDeg: 35,
  },
  ritonavir: {
    id: 'ritonavir',
    name: 'Ritonavir',
    targetPolymorph: 'Form I (High-solubility polymorph)',
    unwantedPolymorph: 'Form II (Conformational low-solubility)',
    equilibriumSolubilityMgMl: 0.009,
    densityKgM3: 1240,
    surfaceTensionNm: 0.044,
    baseBioavailabilityPct: 31,
    levitatedBioavailabilityPct: 74,
    heterogeneousContactAngleDeg: 29,
  },
};

export interface LevitationParams {
  compound: DrugCompoundId;
  frequencyKhz: number; // 24..60
  soundPressureDb: number; // 148..168
  dropletRadiusMm: number; // 0.5..2.2
  temperatureC: number; // 18..45
  evaporationRateMult: number; // 0.4..2.0
  solventAirflowMs: number; // 0.05..0.8
}

export interface LevitationResult {
  wavelengthMm: number;
  nodeSpacingMm: number;
  radiationForceToGravity: number;
  isStablyLevitated: boolean;
  bondNumber: number;
  aspectRatio: number;
  timeMin: number[];
  supersaturation: number[];
  levitatedTargetPurityPct: number[];
  vialTargetPurityPct: number[];
  dissolutionTimeMin: number[];
  levitatedDissolutionPct: number[];
  vialDissolutionPct: number[];
  finalLevitatedPurityPct: number;
  finalVialPurityPct: number;
  defectReductionPct: number;
  bioavailabilityGainPct: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

export function createDefaultLevitationParams(): LevitationParams {
  return {
    compound: 'carbamazepine',
    frequencyKhz: 40,
    soundPressureDb: 161,
    dropletRadiusMm: 1.15,
    temperatureC: 25,
    evaporationRateMult: 1.0,
    solventAirflowMs: 0.25,
  };
}

export function simulateAcousticCrystallization(raw: LevitationParams): LevitationResult {
  const spec = DRUG_COMPOUNDS[raw.compound] ?? DRUG_COMPOUNDS.carbamazepine;
  const freqKhz = clamp(raw.frequencyKhz, 24, 60);
  const splDb = clamp(raw.soundPressureDb, 148, 168);
  const rMm = clamp(raw.dropletRadiusMm, 0.5, 2.2);
  const tempC = clamp(raw.temperatureC, 18, 45);
  const evapMult = clamp(raw.evaporationRateMult, 0.4, 2.0);
  const airflow = clamp(raw.solventAirflowMs, 0.05, 0.8);

  // Speed of sound in air at T (m/s)
  const cAir = 331.3 + 0.606 * tempC;
  const rhoAir = 1.292 * (273.15 / (273.15 + tempC));
  const freqHz = freqKhz * 1000;
  const wavelengthMm = (cAir / freqHz) * 1000;
  const nodeSpacingMm = wavelengthMm / 2;

  // Acoustic pressure amplitude p0 (Pa) from SPL (ref 20 uPa)
  const pRms = 20e-6 * Math.pow(10, splDb / 20);
  const p0 = pRms * Math.SQRT2;
  const k = (2 * Math.PI * freqHz) / cAir;

  // Maximum restoring radiation force vs droplet weight: F_max = (5/6) * pi * R^3 * k * p0^2 / (rhoAir * cAir^2)
  const rM = rMm / 1000;
  const vol = (4 / 3) * Math.PI * Math.pow(rM, 3);
  const weightN = spec.densityKgM3 * vol * 9.81;
  const fRadMax =
    ((5 / 6) * Math.PI * Math.pow(rM, 3) * k * p0 * p0) / (rhoAir * cAir * cAir);
  const radiationForceToGravity = fRadMax / Math.max(1e-12, weightN);
  const isStablyLevitated = radiationForceToGravity >= 1.05;

  // Acoustic Bond number (flattening parameter)
  const acousticEnergyDensity = (p0 * p0) / (4 * rhoAir * cAir * cAir);
  const bondNumber = clamp((acousticEnergyDensity * rM) / spec.surfaceTensionNm, 0.02, 2.5);
  const aspectRatio = clamp(1 + 0.65 * bondNumber, 1.0, 2.8);

  // Classical Nucleation Theory (CNT) barrier reduction factor for glass vial wall
  const thetaRad = (spec.heterogeneousContactAngleDeg * Math.PI) / 180;
  const phiHet =
    0.25 * (2 + Math.cos(thetaRad)) * Math.pow(1 - Math.cos(thetaRad), 2);

  // Time-series over 45 minutes of evaporative crystallization
  const timeMin: number[] = [];
  const supersaturation: number[] = [];
  const levitatedTargetPurityPct: number[] = [];
  const vialTargetPurityPct: number[] = [];

  const evapRate = (0.042 * evapMult * (1 + 0.9 * airflow) * (1 + 0.02 * (tempC - 20))) / (rMm * 0.85);

  for (let i = 0; i <= 45; i++) {
    timeMin.push(i);
    // Droplet shrinks V(t) -> S(t) = S0 / max(0.08, 1 - k_evap * t)
    const remainingFrac = Math.max(0.09, Math.exp(-evapRate * i * 0.45));
    const sVal = clamp(1.0 / remainingFrac, 1.0, 11.5);
    supersaturation.push(sVal);

    // Levitated containerless crystallization avoids wall seeding (higher S threshold, fewer heterogeneous defects)
    const lnS = Math.max(0.05, Math.log(sVal));
    const homFactor = Math.exp(-3.4 / (lnS * lnS));
    const hetFactor = Math.exp((-3.4 * phiHet) / (lnS * lnS));

    const streamingMixBonus = isStablyLevitated ? 0.96 : 0.62;
    const levPurity = clamp(
      (78 + 19.5 * (1 - Math.exp(-2.4 * homFactor)) * streamingMixBonus) -
        (aspectRatio > 1.8 ? (aspectRatio - 1.8) * 9 : 0),
      35,
      98.8
    );
    const vialPurity = clamp(
      52 + 24 * (1 - Math.exp(-1.5 * hetFactor)) - 14 * (1 - phiHet),
      28,
      78
    );
    levitatedTargetPurityPct.push(levPurity);
    vialTargetPurityPct.push(vialPurity);
  }

  // Simulated USP Type II dissolution profile (0..120 min)
  const dissolutionTimeMin: number[] = [];
  const levitatedDissolutionPct: number[] = [];
  const vialDissolutionPct: number[] = [];
  const finalLevPurity = levitatedTargetPurityPct[levitatedTargetPurityPct.length - 1];
  const finalVialPurity = vialTargetPurityPct[vialTargetPurityPct.length - 1];

  const kDissLev = 0.048 * (finalLevPurity / 85);
  const kDissVial = 0.022 * (finalVialPurity / 70);
  for (let t = 0; t <= 120; t += 5) {
    dissolutionTimeMin.push(t);
    levitatedDissolutionPct.push(
      clamp(spec.levitatedBioavailabilityPct * (1 - Math.exp(-kDissLev * t)) * 1.04, 0, 99.2)
    );
    vialDissolutionPct.push(
      clamp(spec.baseBioavailabilityPct * (1 - Math.exp(-kDissVial * t)) * 1.02, 0, 95)
    );
  }

  const defectReductionPct = clamp(((finalLevPurity - finalVialPurity) / Math.max(1, 100 - finalVialPurity)) * 100, 0, 95);
  const bioavailabilityGainPct = spec.levitatedBioavailabilityPct - spec.baseBioavailabilityPct;

  return {
    wavelengthMm,
    nodeSpacingMm,
    radiationForceToGravity,
    isStablyLevitated,
    bondNumber,
    aspectRatio,
    timeMin,
    supersaturation,
    levitatedTargetPurityPct,
    vialTargetPurityPct,
    dissolutionTimeMin,
    levitatedDissolutionPct,
    vialDissolutionPct,
    finalLevitatedPurityPct: finalLevPurity,
    finalVialPurityPct: finalVialPurity,
    defectReductionPct,
    bioavailabilityGainPct,
  };
}

export function levitationResultToCsv(res: LevitationResult): string {
  const lines = ['time_min,supersaturation,levitated_target_polymorph_pct,vial_target_polymorph_pct'];
  for (let i = 0; i < res.timeMin.length; i++) {
    lines.push(
      `${res.timeMin[i]},${res.supersaturation[i].toFixed(3)},${res.levitatedTargetPurityPct[i].toFixed(2)},${res.vialTargetPurityPct[i].toFixed(2)}`
    );
  }
  return lines.join('\n');
}

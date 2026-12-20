import { computeTaperUndercut } from './radiusComp';

export interface G71Pass {
  passIndex: number;
  xDiameter: number;
  zStart: number;
  zEnd: number;
  retractX: number;
  retractZ: number;
}

export interface G71SimulationResult {
  passes: G71Pass[];
  finishAllowanceX: number;
  finishAllowanceZ: number;
  nt1SilentDiameterErrorMm: number;
  alarmCode?: 'PS0064' | 'PS0325' | 'PS0538';
  alarmMessage?: string;
}

export interface ContourVertex {
  x: number; // diameter (mm)
  z: number; // Z coordinate (mm)
}

/**
 * Generates exact G71 longitudinal roughing passes for a monotonic OD profile
 * (like the reference part Ø2.25 -> cone 45° -> Ø2.98 Z4.35 -> Z4.45 -> Ø3.2).
 */
export function simulateG71Passes(params: {
  stockDiameter: number;
  depthOfCutRadius: number; // Δd (radial depth per pass)
  retractE: number; // e (radial retract)
  allowanceU: number; // Δu (diameter finish allowance)
  allowanceW: number; // Δw (Z finish allowance)
  type: 'I' | 'II';
  hasPocket: boolean;
  compInsideProfile: boolean;
  nt1Bit: 0 | 1;
  nt2Bit: 0 | 1;
  noseRadiusMm: number;
}): G71SimulationResult {
  const {
    stockDiameter,
    depthOfCutRadius,
    retractE,
    allowanceU,
    allowanceW,
    type,
    hasPocket,
    compInsideProfile,
    nt1Bit,
    nt2Bit,
    noseRadiusMm,
  } = params;

  let alarmCode: G71SimulationResult['alarmCode'];
  let alarmMessage: string | undefined;

  if (compInsideProfile && nt1Bit === 0 && nt2Bit === 0) {
    alarmCode = 'PS0325';
    alarmMessage = 'G41/G42 внутри профиля P…Q запрещены при NT1=0, NT2=0 (вынесите G41 до G71 и G40 после Q).';
  } else if (hasPocket && type === 'I') {
    alarmCode = 'PS0064';
    alarmMessage = 'Тип I (только X в кадре ns) не допускает выемок — контур не монотонен. Добавьте W0 в кадр ns для Типа II.';
  }

  // Reference profile: cylinder Ø2.25 (Z0..Z3.4688), cone 22.5° to Ø2.98 (Z4.35), cylinder to Z4.45
  const minDia = 2.25 + allowanceU;
  const coneStartZ = 3.4688 - allowanceW;
  const coneEndZ = 4.35 - allowanceW;
  const coneTopDia = 2.98 + allowanceU;
  const endZ = 4.45 - allowanceW;

  const passes: G71Pass[] = [];
  const stepDia = Math.max(0.05, depthOfCutRadius * 2);
  let curDia = stockDiameter - stepDia;
  let idx = 1;

  while (curDia > minDia + 1e-4 && idx <= 25) {
    let zEnd = endZ;
    if (curDia <= coneTopDia) {
      const ratio = (curDia - minDia) / Math.max(0.001, coneTopDia - minDia);
      zEnd = coneStartZ + ratio * (coneEndZ - coneStartZ);
    }
    passes.push({
      passIndex: idx,
      xDiameter: Number(curDia.toFixed(3)),
      zStart: 0,
      zEnd: Number(zEnd.toFixed(3)),
      retractX: Number((curDia + retractE * 2).toFixed(3)),
      retractZ: Number(Math.max(0, zEnd - retractE).toFixed(3)),
    });
    curDia -= stepDia;
    idx += 1;
  }

  // Final roughing pass at finish allowance boundary
  passes.push({
    passIndex: idx,
    xDiameter: Number(minDia.toFixed(3)),
    zStart: 0,
    zEnd: Number(coneStartZ.toFixed(3)),
    retractX: Number((minDia + retractE * 2).toFixed(3)),
    retractZ: Number(Math.max(0, coneStartZ - retractE).toFixed(3)),
  });

  // NT1 = 1 trap: G41 inside profile causes NO alarm, but compensation is silently ignored!
  const nt1SilentDiameterErrorMm =
    compInsideProfile && nt1Bit === 1
      ? computeTaperUndercut(noseRadiusMm, 22.5).diameterErrorMm
      : 0;

  return {
    passes,
    finishAllowanceX: allowanceU,
    finishAllowanceZ: allowanceW,
    nt1SilentDiameterErrorMm,
    alarmCode,
    alarmMessage,
  };
}

export interface CssPoint {
  diameterMm: number;
  requiredRpm: number;
  actualRpm: number;
  clampedByCeiling: boolean;
}

/**
 * Exact Constant Surface Speed (G96) calculation:
 *   n_req = (1000 * V) / (π * D)
 * Clamped by min(G50 S, param 3772).
 * When G97 or 8133#0 SSC = 0, spindle stays at constant RPM.
 */
export function computeCssRpm(params: {
  diameterMm: number;
  surfaceSpeedMMin: number;
  g50MaxRpm: number;
  param3772MaxRpm: number;
  sscEnabled: boolean;
  mode: 'G96' | 'G97';
  g97ConstantRpm: number;
}): CssPoint {
  const safeD = Math.max(0.2, params.diameterMm);
  const requiredRpm = (1000 * params.surfaceSpeedMMin) / (Math.PI * safeD);

  if (params.mode === 'G97' || !params.sscEnabled) {
    return {
      diameterMm: safeD,
      requiredRpm,
      actualRpm: params.g97ConstantRpm,
      clampedByCeiling: false,
    };
  }

  const ceilingCandidates = [params.g50MaxRpm, params.param3772MaxRpm].filter((v) => v > 0);
  const ceiling = ceilingCandidates.length > 0 ? Math.min(...ceilingCandidates) : Infinity;
  const clampedByCeiling = requiredRpm > ceiling;
  const actualRpm = clampedByCeiling ? ceiling : requiredRpm;

  return {
    diameterMm: safeD,
    requiredRpm,
    actualRpm,
    clampedByCeiling,
  };
}

export function generateCssCurve(params: {
  minD: number;
  maxD: number;
  steps: number;
  surfaceSpeedMMin: number;
  g50MaxRpm: number;
  param3772MaxRpm: number;
  sscEnabled: boolean;
  mode: 'G96' | 'G97';
  g97ConstantRpm: number;
}): CssPoint[] {
  const points: CssPoint[] = [];
  const span = Math.max(0.5, params.maxD - params.minD);
  for (let i = 0; i <= params.steps; i += 1) {
    const d = params.minD + (span * i) / params.steps;
    points.push(
      computeCssRpm({
        diameterMm: d,
        surfaceSpeedMMin: params.surfaceSpeedMMin,
        g50MaxRpm: params.g50MaxRpm,
        param3772MaxRpm: params.param3772MaxRpm,
        sscEnabled: params.sscEnabled,
        mode: params.mode,
        g97ConstantRpm: params.g97ConstantRpm,
      })
    );
  }
  return points;
}

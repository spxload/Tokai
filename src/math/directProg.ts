export interface DirectIntersectionResult {
  x1Diameter: number;
  x3Diameter: number;
  z3: number;
  angleDeg: number;
  deltaRadiusMm: number;
  deltaZMm: number;
  z2BreakPoint: number;
  isValid: boolean;
  chamferMaxAllowed: number;
  chamferAlarmPS0055: boolean;
}

/**
 * Exact analytic intersection solver for Direct Dimension Programming Format 2:
 *   Line 1: cylinder at diameter X1 along Z (,A0)
 *   Line 2: taper ending at (X3, Z3) at half-angle A2 from Z axis (e.g. ,A22.5 for 45° on diameter)
 *
 * Matches worked example on p. 12 of Fanuc-0i-TF-Plus-spravochnik:
 *   X1 = 2.25, X3 = 2.98, Z3 = 4.35, A2 = 22.5°
 *   Δr = (2.98 - 2.25) / 2 = 0.365
 *   ΔZ = 0.365 / tan(22.5°) = 0.8812
 *   Z2 = 4.35 - 0.8812 = 3.4688
 */
export function solveDirectProgFormat2(params: {
  x1Diameter: number;
  x3Diameter: number;
  z3: number;
  angleDeg: number;
  chamferC?: number;
}): DirectIntersectionResult {
  const { x1Diameter, x3Diameter, z3, angleDeg } = params;
  const chamferC = params.chamferC ?? 0;
  const deltaRadiusMm = (x3Diameter - x1Diameter) / 2;
  const clampedAngle = Math.max(1, Math.min(89, angleDeg));
  const tanA = Math.tan((clampedAngle * Math.PI) / 180);
  const deltaZMm = deltaRadiusMm / tanA;
  const z2BreakPoint = z3 - deltaZMm;
  const chamferMaxAllowed = Math.max(0, Math.min(Math.abs(z2BreakPoint), Math.abs(deltaZMm)));
  const isValid = deltaRadiusMm > 0 && z2BreakPoint > 0;
  const chamferAlarmPS0055 = chamferC > 0 && chamferC >= chamferMaxAllowed;

  return {
    x1Diameter,
    x3Diameter,
    z3,
    angleDeg: clampedAngle,
    deltaRadiusMm,
    deltaZMm,
    z2BreakPoint,
    isValid,
    chamferMaxAllowed,
    chamferAlarmPS0055,
  };
}

export interface ChamferModeState {
  activeFunction: 'direct-programming' | 'chamfer-rounding' | 'disabled';
  syntaxExample: string;
  worksInMdi: boolean;
  ijkFreeForCompVector: boolean;
  conflictWarning?: string;
}

/**
 * Resolves conflict between Function 1 (Chamfer/Corner R) and Function 2 (Direct Programming).
 * Parameters: 8134#2 CCR, 8137#2 NDD, 3453#0 CRD, 3405#4 CCR.
 */
export function resolveChamferDirectMode(bits: {
  p8134_2_ccr: 0 | 1;
  p8137_2_ndd: 0 | 1;
  p3453_0_crd: 0 | 1;
  p3405_4_ccr: 0 | 1;
}): ChamferModeState {
  if (bits.p8134_2_ccr === 0) {
    return {
      activeFunction: 'disabled',
      syntaxExample: 'Только вручную двумя кадрами G1',
      worksInMdi: false,
      ijkFreeForCompVector: true,
      conflictWarning: '8134#2 CCR = 0: опция фасок/скруглений выключена полностью.',
    };
  }

  if (bits.p3453_0_crd === 1 && bits.p8137_2_ndd === 0) {
    const usesComma = bits.p3405_4_ccr === 0;
    return {
      activeFunction: 'direct-programming',
      syntaxExample: usesComma ? 'X2.25 ,C0.05 ;  /  X2.98 Z4.35 ,A22.5 ;' : 'X2.25 C0.05 ; (без запятой)',
      worksInMdi: false,
      ijkFreeForCompVector: true,
      conflictWarning: !usesComma
        ? 'Для варианта A (прямое программирование с запятыми) обычно ставят 3405#4 CCR = 0.'
        : undefined,
    };
  }

  const usesC = bits.p3405_4_ccr === 1;
  return {
    activeFunction: 'chamfer-rounding',
    syntaxExample: usesC ? 'X2.25 C0.05 ;  (адреса C и R)' : 'X2.25 I-0.05 ;  (адреса I, J, K)',
    worksInMdi: true,
    ijkFreeForCompVector: usesC,
    conflictWarning: !usesC
      ? 'При 3405#4 CCR = 0 в режиме фаски адреса I, J, K заняты под фаску и недоступны для ручного вектора коррекции!'
      : undefined,
  };
}

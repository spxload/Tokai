export interface TaperUndercutResult {
  angleDeg: number;
  noseRadiusMm: number;
  /** Exact perpendicular gap between uncompensated nose arc and programmed taper line */
  normalUndercutMm: number;
  /** Error measured along X radius (mm) */
  radialErrorMm: number;
  /** Error measured on workpiece diameter ØX (mm) */
  diameterErrorMm: number;
  /** Error measured along Z axis (mm) */
  zErrorMm: number;
  /** Tangent contact angle on the circular nose arc */
  contactOffsetNormalZ: number;
  contactOffsetNormalR: number;
}

/**
 * Exact analytic undercut when cutting a rising taper at angle alphaDeg from Z axis
 * without nose radius compensation (G40), using tip #4 / #3 touching cylinder & face.
 *
 * Proof:
 *   O - P = (+R, -R) along (r, z) in local cutting direction.
 *   Outward unit normal to taper line: n = (cos α, -sin α).
 *   Distance from O to taper line = (O - P)·n = R(cos α + sin α).
 *   Arc radius = R => exact normal gap δ_n = R(cos α + sin α - 1).
 *   At α = 0° (cylinder): δ_n = 0. At α = 90° (face): δ_n = 0.
 */
export function computeTaperUndercut(
  noseRadiusMm: number,
  angleDeg: number
): TaperUndercutResult {
  const clampedAngle = Math.max(0, Math.min(90, angleDeg));
  const rad = (clampedAngle * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const rawUndercut = Math.max(0, noseRadiusMm * (cosA + sinA - 1));
  const normalUndercutMm = rawUndercut < 1e-12 ? 0 : rawUndercut;

  const radialErrorMm = cosA > 1e-6 ? normalUndercutMm / cosA : 0;
  const diameterErrorMm = 2 * radialErrorMm;
  const zErrorMm = sinA > 1e-6 ? normalUndercutMm / sinA : 0;

  return {
    angleDeg: clampedAngle,
    noseRadiusMm,
    normalUndercutMm,
    radialErrorMm,
    diameterErrorMm,
    zErrorMm,
    contactOffsetNormalZ: -sinA * noseRadiusMm,
    contactOffsetNormalR: cosA * noseRadiusMm,
  };
}

export type StartupType = 'A' | 'B' | 'C';

export interface StartupTypeResult {
  type: StartupType;
  standaloneG41MovesTool: boolean;
  vectorSummary: string;
  practicalWarning: string;
}

/**
 * Resolves FANUC startup type A / B / C from parameters 5003#1 (SUV) and 5003#0 (SUP).
 * Reference: B-64694RU-1 Table 5.4.1(a), p. 169 (PDF 185); B-64700RU p. 299 (PDF 311).
 */
export function resolveStartupType(suvBit: 0 | 1, supBit: 0 | 1): StartupTypeResult {
  if (suvBit === 1) {
    return {
      type: 'C',
      standaloneG41MovesTool: true,
      vectorSummary:
        'Пусковой кадр без перемещения (G41 ;) сразу сдвигает инструмент на R перпендикулярно следующему кадру; с перемещением — как A при SUP=0 или как B при SUP=1.',
      practicalWarning:
        'Осторожно: отдельный кадр G41/G42 ; перед циклом G71 вызовет реальное смещение на R в воздухе и сдвинет точку отвода A.',
    };
  }
  if (supBit === 1) {
    return {
      type: 'B',
      standaloneG41MovesTool: false,
      vectorSummary:
        'В конце пускового кадра строится вектор перпендикулярно пусковому кадру плюс вектор пересечения (обход шире, двумя участками).',
      practicalWarning:
        'Отдельный кадр G41 ; инструмент не двигает. На внутренней стороне все три типа дают одинаковый результат — разница только снаружи.',
    };
  }
  return {
    type: 'A',
    standaloneG41MovesTool: false,
    vectorSummary:
      'В конце пускового кадра строится один вектор перпендикулярно следующему кадру (короткий подход наискосок через угол).',
    practicalWarning:
      'Рекомендуемый безопасный вариант по умолчанию (SUV=0, SUP=0): отдельный кадр G41 ; только включает режим без перемещения.',
  };
}

export interface LookAheadCheckResult {
  param19625: number;
  nonMotionBlocks: number;
  maxAllowedNonMotion: number;
  isValid: boolean;
  consequence: string;
}

/**
 * FANUC look-ahead rule: (N - 3) >= M, where N = param 19625 (3..8),
 * M = consecutive blocks without motion (M/S codes, G04, #100=[...], G10, G01 U0).
 * Reference: B-64694RU-1 sec. 5.4.6, p. 205 (PDF 221).
 */
export function evaluateLookAheadRule(
  param19625: number,
  nonMotionBlocks: number
): LookAheadCheckResult {
  const N = Math.max(3, Math.min(8, Math.round(param19625)));
  const M = Math.max(0, Math.round(nonMotionBlocks));
  const maxAllowedNonMotion = N - 3;
  const isValid = maxAllowedNonMotion >= M;

  return {
    param19625: N,
    nonMotionBlocks: M,
    maxAllowedNonMotion,
    isValid,
    consequence: isValid
      ? 'Окна предчтения хватает: видны ≥2 кадра движения для пересечения и ≥3 для проверки столкновения.'
      : 'Нарушено (N − 3) ≥ M: вектор строится перпендикулярно без пересечения — размер уйдёт без аварии или возникнет PS0033.',
  };
}

export interface DirectionCheckResult {
  angleDeg: number;
  inForbiddenCone: boolean;
  outcome: 'ok' | 'alarm-ps0041' | 'avoided' | 'unchecked';
  label: string;
}

/**
 * Direction check for interference detection (90° to 270° sector).
 * Reference: B-64694RU-1 Fig. 5.4.6(a), p. 206 (PDF 222); params 5008#3 CNV, 5008#1 CNC, 19607#5 CAV.
 */
export function evaluateInterferenceCheck(params: {
  angleDeg: number;
  cnvBit: 0 | 1;
  cncBit: 0 | 1;
  cavBit: 0 | 1;
}): DirectionCheckResult {
  const norm = ((params.angleDeg % 360) + 360) % 360;
  const inForbiddenCone = norm >= 90 && norm <= 270;

  if (params.cnvBit === 1) {
    return {
      angleDeg: norm,
      inForbiddenCone,
      outcome: 'unchecked',
      label: 'Проверка выключена (CNV=1): станок едет как написано, реальный зарез не поймает.',
    };
  }

  if (!inForbiddenCone) {
    return {
      angleDeg: norm,
      inForbiddenCone: false,
      outcome: 'ok',
      label: 'Угол вне запретного сектора 90°–270° — проход без аварии.',
    };
  }

  if (params.cncBit === 1 && params.cavBit === 0) {
    return {
      angleDeg: norm,
      inForbiddenCone: true,
      outcome: 'ok',
      label: 'Промежуточный набор (CNV=0, CNC=1): проверка направления 90°–270° отключена, контролируется только угол дуги.',
    };
  }

  if (params.cavBit === 1) {
    return {
      angleDeg: norm,
      inForbiddenCone: true,
      outcome: 'avoided',
      label: 'Набор 2 (CAV=1): аварии PS0041 нет, стойка автоматически меняет траекторию в обход.',
    };
  }

  return {
    angleDeg: norm,
    inForbiddenCone: true,
    outcome: 'alarm-ps0041',
    label: 'Авария PS0041 (Набор 1): угол попал в запретный сектор 90°–270°, даже если физического зареза нет.',
  };
}

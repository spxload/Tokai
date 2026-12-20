export interface ToolTipVector {
  tipNumber: number;
  dx: -1 | 0 | 1;
  dz: -1 | 0 | 1;
  label: string;
  description: string;
}

/**
 * Eight imaginary tool nose directions per FANUC B-64694RU-1 Fig. 5.2.2(a) (p. 152 / PDF 168).
 * Vector points from arc center O to imaginary tool nose P in (+X, +Z) coordinates.
 */
export const TOOL_TIP_VECTORS: ToolTipVector[] = [
  { tipNumber: 1, dx: 1, dz: 1, label: '1 = (+X, +Z)', description: 'Внутреннее растачивание в +Z' },
  { tipNumber: 2, dx: 1, dz: -1, label: '2 = (+X, −Z)', description: 'Внутреннее растачивание в −Z' },
  { tipNumber: 3, dx: -1, dz: -1, label: '3 = (−X, −Z)', description: 'Наружное точение в −Z (патронный) / правая кромка продольника' },
  { tipNumber: 4, dx: -1, dz: 1, label: '4 = (−X, +Z)', description: 'Наружное точение в +Z (левая кромка продольника Sowin)' },
  { tipNumber: 5, dx: 0, dz: 1, label: '5 = по оси +Z', description: 'Вершина по оси +Z (торцевая/отрезная)' },
  { tipNumber: 6, dx: 1, dz: 0, label: '6 = по оси +X', description: 'Вершина по оси +X' },
  { tipNumber: 7, dx: 0, dz: -1, label: '7 = по оси −Z', description: 'Вершина по оси −Z' },
  { tipNumber: 8, dx: -1, dz: 0, label: '8 = по оси −X', description: 'Вершина по оси −X (канавочная/круглая)' },
];

export function mirrorTipAcrossZ(tipNumber: number): number {
  const map: Record<number, number> = {
    1: 2,
    2: 1,
    3: 4,
    4: 3,
    5: 7,
    7: 5,
    6: 6,
    8: 8,
    0: 0,
    9: 9,
  };
  return map[tipNumber] ?? tipNumber;
}

export interface PolarityResolution {
  effectiveCode: 'G41' | 'G42';
  effectiveTip: number;
  flipsApplied: string[];
}

/**
 * Computes effective G41/G42 side considering:
 * 1) Machine +Z direction (+1 right chuck lathe -> G42 OD; -1 left Swiss lathe -> G41 OD)
 * 2) Negative nose radius R in offset table (reverses side)
 * 3) Cutting across spindle center X < 0 (reverses side)
 */
export function resolveCompensationPolarity(params: {
  zAxisDirection: 1 | -1;
  negativeRadiusOffset: boolean;
  crossedCenter: boolean;
}): PolarityResolution {
  const flipsApplied: string[] = [];
  let isG41 = params.zAxisDirection === -1;

  if (params.zAxisDirection === -1) {
    flipsApplied.push('Ось +Z влево (продольник): зеркало меняет G42 → G41 и вершину 3 → 4');
  }

  if (params.negativeRadiusOffset) {
    isG41 = !isG41;
    flipsApplied.push('Минус в радиусе R корректора переворачивает сторону G41 ↔ G42');
  }

  if (params.crossedCenter) {
    isG41 = !isG41;
    flipsApplied.push('Проход через центр шпинделя (X < 0) переворачивает сторону G41 ↔ G42');
  }

  return {
    effectiveCode: isG41 ? 'G41' : 'G42',
    effectiveTip: params.zAxisDirection === -1 ? 4 : 3,
    flipsApplied,
  };
}

export interface TwoEdgeOffsetCalc {
  leftOffsetZ: number;
  rightOffsetZ: number;
  leftTip: number;
  rightTip: number;
  radiusMm: number;
}

/**
 * Two cutting edges on one straight insert (width 0.5 mm, R 0.05 mm).
 * Left edge = primary working edge; right edge shifted by insert width along Z.
 */
export function computeTwoEdgeOffsets(
  baseZ: number,
  insertWidthMm: number,
  radiusMm: number,
  zAxisDirection: 1 | -1
): TwoEdgeOffsetCalc {
  const primaryTip = zAxisDirection === -1 ? 4 : 3;
  const secondaryTip = mirrorTipAcrossZ(primaryTip);
  return {
    leftOffsetZ: Number(baseZ.toFixed(4)),
    rightOffsetZ: Number((baseZ + insertWidthMm).toFixed(4)),
    leftTip: primaryTip,
    rightTip: secondaryTip,
    radiusMm,
  };
}

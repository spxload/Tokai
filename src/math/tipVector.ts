/**
 * Exact FANUC 0i-TF Plus Virtual Tool Tip Code T (0..8) vector math
 * (Source: B-64694RU-1/01 Section 5.4.1, Fig. 5.4.1(a)).
 *
 * Canonical 2D blueprint frame:
 *  - Workpiece cylinder lies on the LEFT, convex spherical face on the RIGHT.
 *  - Outer turning cutter approaches from TOP-RIGHT (+X up -> -Y in SVG; free air -> +X in SVG).
 *  - Physical imaginary tip P_phys = (-r, +r) relative to nose arc center O = (0, 0).
 *  - Physical vector (P_phys -> O) = (+r, -r) in SVG screen coords.
 *
 * When compensation (G41/G42) is active with tip code T:
 *  - Controller assumes vector v_assumed(T) from P to O.
 *  - Error shift applied to actual tool center O relative to exact compensated path:
 *      shiftSvg = v_assumed(T) - v_phys
 *  - Right T (T=4 on Swiss +Z left; T=3 on Classic +Z right) => shift = (0, 0) (exact 0.000 mm!).
 *  - Any wrong T => exact geometric crash/offset in X and/or Z!
 */

export interface TipCodeAnalysis {
  tip: number;
  /** Assumed point P(T) relative to nose center O in unit-radius SVG coords (dx, dy) */
  assumedPUnitSvg: { x: number; y: number };
  /** Assumed vector (P -> O) in unit-radius SVG coords */
  assumedVecUnitSvg: { x: number; y: number };
  /** Exact tool center shift in unit-radius SVG coords (+x right, +y down into steel!) */
  shiftUnitSvg: { x: number; y: number };
  /** Exact error in mm: radial X error (negative = gouge into diameter) & axial Z error (negative = gouge into face) */
  errXMm: number;
  errZMm: number;
  /** Whether this T matches the active OD turning insert on this machine */
  isCorrect: boolean;
  /** Short Russian role of this FANUC T code */
  roleLabel: string;
  /** Plain beginner-friendly explanation of WHY this T works or fails */
  verdictShort: string;
  /** Compact banner title for 2D/3D HUD */
  bannerTitle: string;
}

/**
 * Canonical FANUC Table (Classic +Z right, +X up):
 *  O -> P(T) in (+Z_right, +Y_svg_down) unit coordinates:
 *   T=0: ( 0,  0)  center O
 *   T=1: (+1, -1)  top-right  (back inner)
 *   T=2: (-1, -1)  top-left   (boring bar)
 *   T=3: (-1, +1)  bottom-left (classic OD turning)
 *   T=4: (+1, +1)  bottom-right (back / Swiss OD turning)
 *   T=5: (+1,  0)  right (back face)
 *   T=6: ( 0, -1)  top (inner groove)
 *   T=7: (-1,  0)  left (front face)
 *   T=8: ( 0, +1)  bottom (OD grooving)
 */
const CLASSIC_P_UNIT_SVG: Record<number, { x: number; y: number }> = {
  0: { x: 0, y: 0 },
  1: { x: 1, y: -1 },
  2: { x: -1, y: -1 },
  3: { x: -1, y: 1 },
  4: { x: 1, y: 1 },
  5: { x: 1, y: 0 },
  6: { x: 0, y: -1 },
  7: { x: -1, y: 0 },
  8: { x: 0, y: 1 },
};

export function analyzeTipCode(tip: number, isSwiss: boolean, radiusMm: number): TipCodeAnalysis {
  const safeTip = Math.max(0, Math.min(8, Math.round(tip)));
  const raw = CLASSIC_P_UNIT_SVG[safeTip] ?? { x: 0, y: 0 };

  // Swiss lathe mirrors +Z (left vs right), so horizontal X_svg component flips
  const assumedPUnitSvg = {
    x: isSwiss ? -raw.x : raw.x,
    y: raw.y,
  };

  // Vector P -> O is negative of O -> P
  const assumedVecUnitSvg = {
    x: -assumedPUnitSvg.x,
    y: -assumedPUnitSvg.y,
  };

  // True physical OD cutter shown on blueprint has P_phys = (-1, +1) => v_phys = (+1, -1)
  const physVec = { x: 1, y: -1 };
  const shiftUnitSvg = {
    x: assumedVecUnitSvg.x - physVec.x,
    y: assumedVecUnitSvg.y - physVec.y,
  };

  // In SVG: +y is DOWN into cylinder (negative X error = gouge), -x is LEFT into face (negative Z error = gouge)
  const errXMm = -shiftUnitSvg.y * radiusMm || 0;
  const errZMm = shiftUnitSvg.x * radiusMm || 0;
  const isCorrect = shiftUnitSvg.x === 0 && shiftUnitSvg.y === 0;

  const rightTip = isSwiss ? 4 : 3;
  const mirrorTip = isSwiss ? 3 : 4;
  const boreTip = isSwiss ? 1 : 2;
  const diagTip = isSwiss ? 2 : 1;
  const frontFaceTip = isSwiss ? 5 : 7;
  const backFaceTip = isSwiss ? 7 : 5;

  let roleLabel = 'Наружный проходной';
  let verdictShort = 'Точно по чертежу (0.000 мм)';
  let bannerTitle = `✓ T=${safeTip}: ТОЧНЫЙ КОНТУР (Δ = 0.000 мм)`;

  if (safeTip === rightTip) {
    roleLabel = 'Наружный проходной ✓';
    verdictShort = 'Вектор P→O совпадает — режет в 0.000';
    bannerTitle = `✓ T=${safeTip}: ТОЧНЫЙ КОНТУР (Δ = 0.000 мм)`;
  } else if (safeTip === 0) {
    roleLabel = 'Центр дуги (T=0)';
    verdictShort = `Центр O поставлен в P → зарез −${radiusMm.toFixed(2)} мм по X и Z`;
    bannerTitle = `✕ T=0 ЗАРЕЗ: центр O в точке P (X −${radiusMm.toFixed(2)}, Z −${radiusMm.toFixed(2)})`;
  } else if (safeTip === mirrorTip) {
    roleLabel = 'Зеркальный проходной';
    verdictShort = `Не та сторона! Сдвиг по Z на −${(2 * radiusMm).toFixed(2)} мм (2R)`;
    bannerTitle = `✕ T=${safeTip} ЗЕРКАЛЬНАЯ ОШИБКА: зарез торца Z на −${(2 * radiusMm).toFixed(2)} мм (2R)`;
  } else if (safeTip === boreTip) {
    roleLabel = 'Расточной (внутренний)';
    verdictShort = `Это код для расточки! Зарез диаметра X на −${(2 * radiusMm).toFixed(2)} мм (2R)`;
    bannerTitle = `✕ T=${safeTip} КОД РАСТОЧКИ: зарез диаметра на −${(2 * radiusMm).toFixed(2)} мм (2R)`;
  } else if (safeTip === diagTip) {
    roleLabel = 'Обратный расточной';
    verdictShort = `Перепутаны обе оси: зарез на −${(2 * radiusMm).toFixed(2)} мм (2R) по X и Z`;
    bannerTitle = `✕ T=${safeTip} ОШИБКА X и Z: зарез на −${(2 * radiusMm).toFixed(2)} мм (2R)`;
  } else if (safeTip === 8) {
    roleLabel = 'Канавочный наружный';
    verdictShort = `Диаметр X точно, но торец Z уйдёт на −${radiusMm.toFixed(2)} мм (R)`;
    bannerTitle = `✕ T=8 КАНАВОЧНЫЙ: X точно, но зарез торца Z на −${radiusMm.toFixed(2)} мм`;
  } else if (safeTip === 6) {
    roleLabel = 'Канавочный внутренний';
    verdictShort = `Внутренний код: зарез X на −${(2 * radiusMm).toFixed(2)} мм и Z на −${radiusMm.toFixed(2)} мм`;
    bannerTitle = `✕ T=6 ВНУТРЕННИЙ: зарез X −${(2 * radiusMm).toFixed(2)}, Z −${radiusMm.toFixed(2)} мм`;
  } else if (safeTip === frontFaceTip) {
    roleLabel = 'Торцовый по центру';
    verdictShort = `Торец Z точно, но диаметр X зарежет на −${radiusMm.toFixed(2)} мм (R)`;
    bannerTitle = `✕ T=${safeTip} ТОРЦОВЫЙ: Z точно, но зарез диаметра X на −${radiusMm.toFixed(2)} мм`;
  } else if (safeTip === backFaceTip) {
    roleLabel = 'Обратный торцовый';
    verdictShort = `Не та сторона: зарез Z на −${(2 * radiusMm).toFixed(2)} мм и X на −${radiusMm.toFixed(2)} мм`;
    bannerTitle = `✕ T=${safeTip} ОБРАТНЫЙ: зарез Z −${(2 * radiusMm).toFixed(2)}, X −${radiusMm.toFixed(2)} мм`;
  }

  return {
    tip: safeTip,
    assumedPUnitSvg,
    assumedVecUnitSvg,
    shiftUnitSvg,
    errXMm,
    errZMm,
    isCorrect,
    roleLabel,
    verdictShort,
    bannerTitle,
  };
}

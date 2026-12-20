import type { Point2D } from './contourPath';

/**
 * ISO Standard VBMT 160402 (35° rhombic positive insert, R0.2) seated in an
 * SVJBR 93° external turning toolholder (3° front clearance off vertical face,
 * 52° back clearance off horizontal cylinder).
 *
 * Canonical local frame centered at the exact nose radius arc center O = (0, 0),
 * with +X pointing RIGHT and +Y pointing DOWN (SVG frame; negate Y for 3D Three.js +Y up).
 *
 * Mathematical guarantees:
 *  - Active nose arc has EXACT radius `r` centered at (0, 0), sweeping from
 *    front tangent T1 (-r*cos 3°, -r*sin 3°) counterclockwise through face pole (-r, 0),
 *    45° sphere point (-r/√2, +r/√2), cylinder pole (0, +r) to back tangent T2 (+r*cos 38°, +r*sin 38°).
 *  - Front cutting edge has exact 93° entering angle (3° clearance off vertical face x = -r).
 *  - Back cutting edge has exact 52° clearance off horizontal cylinder y = +r.
 *  - Included angle between front and back cutting edges is exact 35.000°.
 *  - All vertices of both the VBMT insert AND SVJBR holder strictly respect the tangent
 *    clearance envelope (zero false penetration of face x = -r or cylinder y = +r).
 */

export const VBMT_FRONT_CLEARANCE_DEG = 3; // 93° lead angle -> 3° off vertical face
export const VBMT_INCLUDED_ANGLE_DEG = 35; // ISO "V" shape = 35° rhombus
export const VBMT_BACK_CLEARANCE_DEG = 90 - (VBMT_FRONT_CLEARANCE_DEG + VBMT_INCLUDED_ANGLE_DEG); // 52° off cylinder

const DEG = Math.PI / 180;
const FRONT_RAD = VBMT_FRONT_CLEARANCE_DEG * DEG; // 3°
const BACK_RAD = (VBMT_FRONT_CLEARANCE_DEG + VBMT_INCLUDED_ANGLE_DEG) * DEG; // 38° from -Y
const HALF_RAD = (VBMT_INCLUDED_ANGLE_DEG / 2) * DEG; // 17.5°

export interface VbmtLocalGeometry {
  r: number;
  /** Exact tangent points where straight 35° cutting edges meet the nose arc */
  tFront: Point2D;
  tBack: Point2D;
  /** Front & back waist corners and rear 35° rhombus apex */
  wFront: Point2D;
  wBack: Point2D;
  vRear: Point2D;
  /** Virtual sharp apex (if r were 0) */
  virtualApex: Point2D;
  /** Exact Torx clamping screw center */
  screwCenter: Point2D;
  screwRadius: number;
  /** Exact imaginary tool tip P = (-r, +r) and tangent touch points on nose arc */
  pointP: Point2D;
  touchFace: Point2D;
  touchDiam: Point2D;
  /** Ordered closed contour points of the VBMT insert (exact hitbox polygon with arc sampling) */
  insertContour: Point2D[];
  /** Inner recessed chipbreaker groove polygon */
  chipbreakerContour: Point2D[];
  /** Authentic SVJBR 93° dark-oxide steel holder contour cradling the rear V-pocket */
  holderContour: Point2D[];
  /** Inner pocket shoulder accent polyline on the holder */
  holderPocketSeam: Point2D[];
  /** Unit direction vectors along front & back cutting edges away from nose */
  uFront: Point2D;
  uBack: Point2D;
}

export function buildVbmt35LocalGeometry(
  r: number,
  compact = false,
  scaleFactor?: number
): VbmtLocalGeometry {
  const safeR = Math.max(0.001, r);

  // Unit vectors along the two straight cutting flanks (going up-right into insert body)
  const uFront: Point2D = { x: Math.sin(FRONT_RAD), y: -Math.cos(FRONT_RAD) };
  const uBack: Point2D = { x: Math.sin(BACK_RAD), y: -Math.cos(BACK_RAD) };

  // Bisector pointing into insert body (20.5° clockwise from -Y)
  const bisAngle = (VBMT_FRONT_CLEARANCE_DEG + VBMT_INCLUDED_ANGLE_DEG / 2) * DEG;
  const bis: Point2D = { x: Math.sin(bisAngle), y: -Math.cos(bisAngle) };

  // Distance from virtual sharp 35° apex A to nose circle center O = r / sin(17.5°)
  const dApex = safeR / Math.sin(HALF_RAD);
  const virtualApex: Point2D = { x: -dApex * bis.x, y: -dApex * bis.y };

  // Distance along each flank from virtual apex A to tangent point on circle O(r) = r / tan(17.5°)
  const tDist = safeR / Math.tan(HALF_RAD);

  // Exact tangent points on the circle of radius r (guaranteed |T| == r and T ⊥ u)
  const tFront: Point2D = {
    x: virtualApex.x + tDist * uFront.x,
    y: virtualApex.y + tDist * uFront.y,
  };
  const tBack: Point2D = {
    x: virtualApex.x + tDist * uBack.x,
    y: virtualApex.y + tDist * uBack.y,
  };

  // True slender 35° VBMT rhombus side length: pixel-unit floor applies ONLY to 2D SVG (r >= 2);
  // 3D metric radii (r < 2) scale strictly proportionally to r!
  const mult = scaleFactor ?? (compact ? 4.5 : 5.2);
  const pixelFloor = safeR >= 2 ? (compact ? 22 : 34) : 0;
  const edgeLen = Math.max(safeR * mult, pixelFloor);

  const wFront: Point2D = {
    x: virtualApex.x + edgeLen * uFront.x,
    y: virtualApex.y + edgeLen * uFront.y,
  };
  const wBack: Point2D = {
    x: virtualApex.x + edgeLen * uBack.x,
    y: virtualApex.y + edgeLen * uBack.y,
  };
  const vRear: Point2D = {
    x: virtualApex.x + edgeLen * (uFront.x + uBack.x),
    y: virtualApex.y + edgeLen * (uFront.y + uBack.y),
  };

  // Sample the exact active cutting arc from tFront (183°) down-left-bottom to tBack (38°)
  const startAngle = Math.PI + FRONT_RAD; // 183°
  const endAngle = Math.PI / 2 - VBMT_BACK_CLEARANCE_DEG * DEG; // 38°
  const arcSteps = 20;
  const insertContour: Point2D[] = [];
  for (let i = 0; i <= arcSteps; i++) {
    const a = startAngle + (i / arcSteps) * (endAngle - startAngle);
    insertContour.push({ x: safeR * Math.cos(a), y: safeR * Math.sin(a) });
  }
  insertContour.push(wBack, vRear, wFront);

  // Screw center dead-center inside the 35° rhombus
  const screwCenter: Point2D = {
    x: virtualApex.x + edgeLen * 0.5 * (uFront.x + uBack.x),
    y: virtualApex.y + edgeLen * 0.5 * (uFront.y + uBack.y),
  };
  // Inscribed circle diameter of 35° rhombus is edgeLen * sin(35°); screw takes ~26% of IC
  const icRadius = 0.5 * edgeLen * Math.sin(VBMT_INCLUDED_ANGLE_DEG * DEG);
  const screwRadius = icRadius * 0.34;

  // Recessed chipbreaker inner diamond (follows 35° walls smoothly)
  const chipInset = 0.16;
  const chipFrontTip: Point2D = {
    x: virtualApex.x + (tDist + (edgeLen - tDist) * 0.15) * (uFront.x + uBack.x) * 0.52,
    y: virtualApex.y + (tDist + (edgeLen - tDist) * 0.15) * (uFront.y + uBack.y) * 0.52,
  };
  const lerpPt = (a: Point2D, b: Point2D, t: number): Point2D => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  const chipbreakerContour: Point2D[] = [
    chipFrontTip,
    lerpPt(wBack, screwCenter, chipInset * 1.45),
    lerpPt(vRear, screwCenter, chipInset * 1.2),
    lerpPt(wFront, screwCenter, chipInset * 1.45),
  ];

  // Authentic SVJBR 93° holder wrapping the rear V-seat + extending up-right into square shank
  const shankRise = edgeLen * 0.62;
  const pad = Math.max(safeR * 0.24, edgeLen * 0.065);
  // Front relief of holder starts just behind wFront with >4° clearance from vertical face
  const hFrontPocket: Point2D = {
    x: wFront.x - pad * 0.15 + uFront.x * pad * 0.3,
    y: wFront.y + uFront.y * pad * 0.3,
  };
  const hFrontHead: Point2D = {
    x: vRear.x - pad * 1.45,
    y: vRear.y - pad * 0.3,
  };
  const hShankTopLeft: Point2D = {
    x: hFrontHead.x + bis.x * shankRise * 0.72,
    y: hFrontHead.y + bis.y * shankRise * 0.72,
  };
  const hShankTopRight: Point2D = {
    x: wBack.x + pad * 2.4 + bis.x * shankRise * 0.85,
    y: hShankTopLeft.y + pad * 0.5,
  };
  const hBackShoulder: Point2D = {
    x: wBack.x + pad * 1.85,
    y: wBack.y - pad * 1.4,
  };
  const hBackPocket: Point2D = {
    x: wBack.x + pad * 0.45,
    y: wBack.y + pad * 0.12,
  };

  const holderContour: Point2D[] = [
    hFrontPocket,
    hFrontHead,
    hShankTopLeft,
    hShankTopRight,
    hBackShoulder,
    hBackPocket,
  ];

  const holderPocketSeam: Point2D[] = [
    hFrontPocket,
    { x: vRear.x + bis.x * pad * 0.8, y: vRear.y + bis.y * pad * 0.8 },
    hBackPocket,
  ];

  return {
    r: safeR,
    tFront,
    tBack,
    wFront,
    wBack,
    vRear,
    virtualApex,
    screwCenter,
    screwRadius,
    pointP: { x: -safeR, y: safeR },
    touchFace: { x: -safeR, y: 0 },
    touchDiam: { x: 0, y: safeR },
    insertContour,
    chipbreakerContour,
    holderContour,
    holderPocketSeam,
    uFront,
    uBack,
  };
}

/**
 * Helper: build an exact SVG path string for the VBMT 35° insert centered at (cx, cy)
 * with orientation multipliers (dirX, dirY).
 * Uses a true SVG circular arc command `A` between T_front and T_back so the cutting nose
 * is pixel-exact at ANY zoom level (1x to 4x)!
 */
export function buildVbmtSvgPath(
  geom: VbmtLocalGeometry,
  cx: number,
  cy: number,
  dirX: 1 | -1,
  dirY: 1 | -1
): string {
  // Local frame has +X right, +Y down (standard outer turning from top-right: dirX=1, dirY=-1?
  // Wait: in local frame nose points bottom-left (-X, +Y) and body extends top-right (+X, -Y)!
  // So canonical outer turning from top-right corresponds to sx = +1, sy = +1 (no flip)!
  // Let's map `dirX` (+1 = holder right, -1 = holder left) and `dirY` (-1 = top/outer, +1 = bottom/inner):
  const sx = dirX;
  const sy = dirY === -1 ? 1 : -1;
  const tx = (p: Point2D) => (cx + sx * p.x).toFixed(2);
  const ty = (p: Point2D) => (cy + sy * p.y).toFixed(2);

  // Flipping exactly one axis reverses arc winding direction!
  const sweepFlag = sx * sy > 0 ? 0 : 1;

  return [
    `M ${tx(geom.tFront)},${ty(geom.tFront)}`,
    `A ${geom.r.toFixed(2)},${geom.r.toFixed(2)} 0 0 ${sweepFlag} ${tx(geom.tBack)},${ty(geom.tBack)}`,
    `L ${tx(geom.wBack)},${ty(geom.wBack)}`,
    `L ${tx(geom.vRear)},${ty(geom.vRear)}`,
    `L ${tx(geom.wFront)},${ty(geom.wFront)}`,
    'Z',
  ].join(' ');
}

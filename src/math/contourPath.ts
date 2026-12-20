export interface Point2D {
  x: number;
  y: number;
}

export interface CylinderConeConfig {
  cylX0: number;
  cylX1: number;
  cylY: number;
  coneLen: number;
  angleDeg: number;
  radiusPx: number;
}

export interface SampledToolState {
  /** Exact nose arc center O in SVG coordinates */
  ox: number;
  oy: number;
  /** Imaginary tool tip P = (ox + R, oy + R) in SVG coordinates */
  px: number;
  py: number;
  /** Closest point on the nose arc toward the active surface */
  contactX: number;
  contactY: number;
  /** Active segment of travel */
  segment: 'cylinder' | 'cone';
  /** Signed distance from center O to cylinder line (must be >= R) */
  distToCylinder: number;
  /** Signed distance from center O to cone line (must be >= R) */
  distToCone: number;
  /** Exact normal gap between nose arc and active blueprint surface (>= 0) */
  gapToSurface: number;
}

export interface CylinderConeGeometry {
  v0: Point2D;
  v1: Point2D;
  v2: Point2D;
  /** Outward unit normal to the cone (pointing away from steel) */
  coneNormal: Point2D;
  /** Exact continuous polyline for nose center O in G40 */
  g40CenterPath: Point2D[];
  /** Exact continuous polyline for nose center O in G41/G42 */
  compCenterPath: Point2D[];
  /** Exact SVG path string for the real uncut metal wedge left on the part under G40 */
  g40UncutSvgPath: string;
  /** Exact visual normal gap on cone under G40 (pixels) */
  visGapPx: number;
}

export function distance2D(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Uniform arc-length interpolation along a 2D polyline.
 * Guarantees smooth constant velocity with zero jump across vertices.
 */
export function samplePolylineAt(
  points: Point2D[],
  tInput: number
): { point: Point2D; segmentIndex: number } {
  const t = Math.max(0, Math.min(1, tInput));
  if (points.length === 0) {
    return { point: { x: 0, y: 0 }, segmentIndex: 0 };
  }
  if (points.length === 1) {
    return { point: points[0], segmentIndex: 0 };
  }

  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = distance2D(points[i], points[i + 1]);
    segLengths.push(len);
    total += len;
  }

  if (total < 1e-9) {
    return { point: points[0], segmentIndex: 0 };
  }

  const targetDist = t * total;
  let accum = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i];
    if (accum + len >= targetDist || i === segLengths.length - 1) {
      const localT = len > 1e-9 ? Math.max(0, Math.min(1, (targetDist - accum) / len)) : 0;
      return {
        point: {
          x: points[i].x + (points[i + 1].x - points[i].x) * localT,
          y: points[i].y + (points[i + 1].y - points[i].y) * localT,
        },
        segmentIndex: i,
      };
    }
    accum += len;
  }

  return { point: points[points.length - 1], segmentIndex: segLengths.length - 1 };
}

/**
 * Exact analytic geometry for cylinder -> rising cone at angleDeg (0..89°).
 * Steel lies below y = cylY and below the rising cone line from V1 to V2.
 *
 * Proof of exact G41/G42 corner intersection:
 *   Cylinder offset line: y = cylY - R
 *   Cone offset line: (P - V1)·n2 = R, where n2 = (-sin α, -cos α)
 *   Intersection O_corner = (cylX1 - R·tan(α/2), cylY - R)
 *   - Distance to cylinder = R (exact tangency)
 *   - Distance to cone = R·tan(α/2)·sin α + R·cos α = R·(1 - cos α + cos α) = R (exact tangency)
 *   - Zero jump, zero steel penetration for every t in [0, 1].
 */
export function buildCylinderConeGeometry(cfg: CylinderConeConfig): CylinderConeGeometry {
  const alpha = (Math.max(0, Math.min(89, cfg.angleDeg)) * Math.PI) / 180;
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const tanHalf = Math.tan(alpha / 2);
  const R = cfg.radiusPx;

  const v0: Point2D = { x: cfg.cylX0, y: cfg.cylY };
  const v1: Point2D = { x: cfg.cylX1, y: cfg.cylY };
  const v2: Point2D = {
    x: cfg.cylX1 + cfg.coneLen * cosA,
    y: cfg.cylY - cfg.coneLen * sinA,
  };

  // Outward unit normal to cone (up-left, away from steel)
  const coneNormal: Point2D = { x: -sinA, y: -cosA };

  // G40: P travels (cylX0 + R, cylY) -> V1 -> V2, so O = P + (-R, -R)
  const g40Start: Point2D = { x: cfg.cylX0, y: cfg.cylY - R };
  const g40Corner: Point2D = { x: cfg.cylX1 - R, y: cfg.cylY - R };
  const g40End: Point2D = { x: v2.x - R, y: v2.y - R };

  // G41/G42: O travels tangent to cylinder -> exact bisector intersection -> tangent to cone
  const compStart: Point2D = { x: cfg.cylX0, y: cfg.cylY - R };
  const compCorner: Point2D = { x: cfg.cylX1 - R * tanHalf, y: cfg.cylY - R };
  const compEnd: Point2D = {
    x: v2.x + R * coneNormal.x,
    y: v2.y + R * coneNormal.y,
  };

  const visGapPx = Math.max(0, R * (cosA + sinA - 1));

  // Real physical uncut metal boundary under G40:
  // Along cylinder until (cylX1 - R, cylY), then circular arc of radius R centered at g40Corner
  // up to cone tangent point, then straight line parallel to cone at normal offset visGapPx.
  const arcEndX = g40Corner.x - R * coneNormal.x; // cylX1 - R + R*sinA
  const arcEndY = g40Corner.y - R * coneNormal.y; // cylY - R + R*cosA
  const realConeEndX = g40End.x - R * coneNormal.x;
  const realConeEndY = g40End.y - R * coneNormal.y;

  const g40UncutSvgPath =
    alpha > 0.001
      ? [
          `M ${g40Corner.x.toFixed(2)} ${cfg.cylY.toFixed(2)}`,
          `A ${R.toFixed(2)} ${R.toFixed(2)} 0 0 0 ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`,
          `L ${realConeEndX.toFixed(2)} ${realConeEndY.toFixed(2)}`,
          `L ${v2.x.toFixed(2)} ${v2.y.toFixed(2)}`,
          `L ${v1.x.toFixed(2)} ${v1.y.toFixed(2)}`,
          'Z',
        ].join(' ')
      : '';

  return {
    v0,
    v1,
    v2,
    coneNormal,
    g40CenterPath: [g40Start, g40Corner, g40End],
    compCenterPath: [compStart, compCorner, compEnd],
    g40UncutSvgPath,
    visGapPx,
  };
}

export function sampleCylinderConeTool(
  cfg: CylinderConeConfig,
  t: number,
  compEnabled: boolean
): SampledToolState {
  const geom = buildCylinderConeGeometry(cfg);
  const R = cfg.radiusPx;
  const path = compEnabled ? geom.compCenterPath : geom.g40CenterPath;
  const { point: O, segmentIndex } = samplePolylineAt(path, t);

  const segment: 'cylinder' | 'cone' = segmentIndex === 0 ? 'cylinder' : 'cone';

  // Exact signed distances from center O to cylinder line and cone line
  const distToCylinder = cfg.cylY - O.y;
  const distToCone =
    (O.x - geom.v1.x) * geom.coneNormal.x + (O.y - geom.v1.y) * geom.coneNormal.y;

  // Point on nose circle facing the active surface
  const contactX = segment === 'cylinder' ? O.x : O.x - R * geom.coneNormal.x;
  const contactY = segment === 'cylinder' ? O.y + R : O.y - R * geom.coneNormal.y;

  const gapToSurface = Math.max(0, (segment === 'cylinder' ? distToCylinder : distToCone) - R);

  return {
    ox: O.x,
    oy: O.y,
    px: O.x + R,
    py: O.y + R,
    contactX,
    contactY,
    segment,
    distToCylinder,
    distToCone,
    gapToSurface,
  };
}

/**
 * Progressive G40 rising-cone uncut metal wedge strictly behind the cutter!
 * Returns empty string while cutter is still on the flat cylinder before corner (cylX1 - R).
 */
export function buildProgressiveRisingG40UncutSvgPath(
  cfg: CylinderConeConfig,
  progress: number
): string {
  const alpha = (Math.max(0, Math.min(89, cfg.angleDeg)) * Math.PI) / 180;
  if (alpha <= 0.001) return '';

  const geom = buildCylinderConeGeometry(cfg);
  const R = cfg.radiusPx;
  const { point: O, segmentIndex } = samplePolylineAt(geom.g40CenterPath, progress);
  if (segmentIndex === 0) return '';

  const g40Corner = geom.g40CenterPath[1];
  const g40End = geom.g40CenterPath[2];
  const coneSegLen = Math.max(1e-6, distance2D(g40Corner, g40End));
  const sweptDist = Math.max(0, Math.min(coneSegLen, distance2D(g40Corner, O)));
  const frac = sweptDist / coneSegLen;
  if (frac < 0.015) return '';

  const arcEndX = g40Corner.x - R * geom.coneNormal.x;
  const arcEndY = g40Corner.y - R * geom.coneNormal.y;
  const curCutX = O.x - R * geom.coneNormal.x;
  const curCutY = O.y - R * geom.coneNormal.y;
  const curNomX = geom.v1.x + (geom.v2.x - geom.v1.x) * frac;
  const curNomY = geom.v1.y + (geom.v2.y - geom.v1.y) * frac;

  return [
    `M ${g40Corner.x.toFixed(2)} ${cfg.cylY.toFixed(2)}`,
    `A ${R.toFixed(2)} ${R.toFixed(2)} 0 0 0 ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`,
    `L ${curCutX.toFixed(2)} ${curCutY.toFixed(2)}`,
    `L ${curNomX.toFixed(2)} ${curNomY.toFixed(2)}`,
    `L ${geom.v1.x.toFixed(2)} ${geom.v1.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}


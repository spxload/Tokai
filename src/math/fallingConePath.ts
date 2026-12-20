import { samplePolylineAt, type CylinderConeConfig, type Point2D } from './contourPath';

export interface FallingConeGeometry {
  v0: Point2D;
  v1: Point2D;
  v2: Point2D;
  coneNormal: Point2D;
  g40CenterPath: Point2D[];
  compCenterPath: Point2D[];
  g40GougeSvgPath: string;
  overcutRatio: number;
}

export interface SampledFallingTool {
  ox: number;
  oy: number;
  px: number;
  py: number;
  contactX: number;
  contactY: number;
  segment: 'cylinder' | 'cone';
  penetrationPx: number;
}

/**
 * Exact analytic geometry for cylinder -> descending outer taper / back-chamfer.
 * Under G40, point P = (O.x + R, O.y + R) follows the contour so the nose circle
 * penetrates INTO the steel by R * (1 - cos α + sin α) (real overcut / зарез!).
 * Under G41/G42, the nose center O rolls around corner v1 at exact distance R (zero gouge).
 */
export function buildFallingConeGeometry(cfg: CylinderConeConfig): FallingConeGeometry {
  const alpha = (Math.max(0, Math.min(45, cfg.angleDeg)) * Math.PI) / 180;
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const R = cfg.radiusPx;

  const v0: Point2D = { x: cfg.cylX0, y: cfg.cylY };
  const v1: Point2D = { x: cfg.cylX1, y: cfg.cylY };
  const v2: Point2D = {
    x: cfg.cylX1 + cfg.coneLen * cosA,
    y: cfg.cylY + cfg.coneLen * sinA,
  };

  // Outward unit normal to descending taper (pointing up-right, into air)
  const coneNormal: Point2D = { x: sinA, y: -cosA };

  // G40: P walks v0 -> v1 -> v2, so O = P + (-R, -R)
  const g40Start: Point2D = { x: cfg.cylX0, y: cfg.cylY - R };
  const g40Corner: Point2D = { x: cfg.cylX1 - R, y: cfg.cylY - R };
  const g40End: Point2D = { x: v2.x - R, y: v2.y - R };

  // G41/G42: O glides along cylinder to (v1.x, v1.y - R), rolls on circular arc of radius R around v1,
  // then glides along exact offset line v1 + R*n -> v2 + R*n (strictly outside steel!)
  const compCenterPath: Point2D[] = [
    { x: cfg.cylX0, y: cfg.cylY - R },
    { x: v1.x, y: v1.y - R },
  ];
  const arcSteps = 12;
  for (let i = 1; i <= arcSteps; i++) {
    const theta = (alpha * i) / arcSteps;
    compCenterPath.push({
      x: v1.x + R * Math.sin(theta),
      y: v1.y - R * Math.cos(theta),
    });
  }
  compCenterPath.push({
    x: v2.x + R * coneNormal.x,
    y: v2.y + R * coneNormal.y,
  });

  const overcutRatio = Math.max(0, 1 - cosA + sinA);
  const overcutPx = R * overcutRatio;

  // Red gouged metal strip inside steel under G40
  const gougeStart: Point2D = {
    x: v1.x - overcutPx * coneNormal.x,
    y: v1.y - overcutPx * coneNormal.y,
  };
  const gougeEnd: Point2D = {
    x: v2.x - overcutPx * coneNormal.x,
    y: v2.y - overcutPx * coneNormal.y,
  };

  const g40GougeSvgPath =
    alpha > 0.001
      ? [
          `M ${v1.x.toFixed(2)} ${v1.y.toFixed(2)}`,
          `L ${v2.x.toFixed(2)} ${v2.y.toFixed(2)}`,
          `L ${gougeEnd.x.toFixed(2)} ${gougeEnd.y.toFixed(2)}`,
          `L ${gougeStart.x.toFixed(2)} ${gougeStart.y.toFixed(2)}`,
          'Z',
        ].join(' ')
      : '';

  return {
    v0,
    v1,
    v2,
    coneNormal,
    g40CenterPath: [g40Start, g40Corner, g40End],
    compCenterPath,
    g40GougeSvgPath,
    overcutRatio,
  };
}

function distToSegment(p: Point2D, a: Point2D, b: Point2D): { dist: number; closest: Point2D } {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len2 = vx * vx + vy * vy;
  const u = len2 > 1e-9 ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2)) : 0;
  const closest = { x: a.x + u * vx, y: a.y + u * vy };
  return { dist: Math.hypot(p.x - closest.x, p.y - closest.y), closest };
}

export function sampleFallingConeTool(
  cfg: CylinderConeConfig,
  tInput: number,
  compEnabled: boolean
): SampledFallingTool {
  const geom = buildFallingConeGeometry(cfg);
  const R = cfg.radiusPx;
  const t = Math.max(0, Math.min(1, tInput));
  const alpha = (Math.max(0, Math.min(45, cfg.angleDeg)) * Math.PI) / 180;

  let O: Point2D;
  let onCyl = false;

  if (!compEnabled) {
    const res = samplePolylineAt(geom.g40CenterPath, t);
    O = res.point;
    onCyl = res.segmentIndex === 0;
  } else {
    // Exact piecewise-analytic traversal: straight cyl -> exact circular arc -> straight cone
    const cylLen = geom.v1.x - geom.v0.x;
    const arcLen = R * alpha;
    const coneLen = cfg.coneLen;
    const total = cylLen + arcLen + coneLen;
    const s = t * total;

    if (s <= cylLen) {
      O = { x: geom.v0.x + s, y: geom.v0.y - R };
      onCyl = true;
    } else if (s <= cylLen + arcLen && alpha > 1e-6) {
      const theta = ((s - cylLen) / arcLen) * alpha;
      O = {
        x: geom.v1.x + R * Math.sin(theta),
        y: geom.v1.y - R * Math.cos(theta),
      };
    } else {
      const d = s - cylLen - arcLen;
      O = {
        x: geom.v1.x + R * geom.coneNormal.x + d * Math.cos(alpha),
        y: geom.v1.y + R * geom.coneNormal.y + d * Math.sin(alpha),
      };
    }
  }

  const dCyl = distToSegment(O, geom.v0, geom.v1);
  const dCone = distToSegment(O, geom.v1, geom.v2);
  const nearest = dCyl.dist <= dCone.dist ? dCyl : dCone;
  const penetrationPx = Math.max(0, R - nearest.dist);

  return {
    ox: O.x,
    oy: O.y,
    px: O.x + R,
    py: O.y + R,
    contactX: nearest.closest.x,
    contactY: nearest.closest.y,
    segment: onCyl ? 'cylinder' : 'cone',
    penetrationPx,
  };
}

export interface FallingCutProfile2DResult {
  /** Physically carved steel polygon (with nose gouge actually cut out of the workpiece!) */
  actualSteelPolygon: string;
  /** Progressive red-hatched gouged metal sliver strictly behind the cutter (null if no gouge yet) */
  gougedSvgPath: string | null;
  /** Maximum gouge depth carved so far (px) */
  maxGougeDepthPx: number;
}

/**
 * Physically carves the descending-cone steel workpiece behind the cutter nose arc!
 * Under G40 (compEnabled=false), the nose circle scoops into the corner & descending ramp
 * progressively as progress increases — never painting a static gouge strip ahead of the tool.
 */
export function buildFallingCutProfile2D(
  cfg: CylinderConeConfig,
  progress: number,
  compEnabled: boolean,
  bottomY = 252,
  rightEndX = 440
): FallingCutProfile2DResult {
  const geom = buildFallingConeGeometry(cfg);
  const R = cfg.radiusPx;
  const alpha = (Math.max(0, Math.min(45, cfg.angleDeg)) * Math.PI) / 180;
  const t = Math.max(0, Math.min(1, progress));

  // Nominal top surface Y(x) (smaller Y = higher up, larger Y = deeper into steel)
  const nomYAt = (x: number): number => {
    if (x <= geom.v1.x) return geom.v0.y;
    if (x >= geom.v2.x) return geom.v2.y;
    const u = (x - geom.v1.x) / Math.max(1e-6, geom.v2.x - geom.v1.x);
    return geom.v1.y + u * (geom.v2.y - geom.v1.y);
  };

  // Sample dense monotonic X stations across v0.x .. rightEndX
  const stations = 92;
  const xs: number[] = [];
  for (let i = 0; i <= stations; i++) {
    xs.push(geom.v0.x + ((rightEndX - geom.v0.x) * i) / stations);
  }

  // Swept nose centers along [0 .. t] when gouging (G40 & alpha > 0)
  const sweptCenters: Point2D[] = [];
  if (!compEnabled && alpha > 0.001 && t > 0.002) {
    const sweepSteps = Math.max(8, Math.round(t * 48));
    for (let i = 0; i <= sweepSteps; i++) {
      const sp = (i / sweepSteps) * t;
      sweptCenters.push(samplePolylineAt(geom.g40CenterPath, sp).point);
    }
  }

  const samples: Array<{ x: number; yNom: number; yActual: number }> = [];
  let maxGougeDepthPx = 0;

  for (const x of xs) {
    const yNom = nomYAt(x);
    let yActual = yNom;

    if (sweptCenters.length > 0) {
      for (const c of sweptCenters) {
        const dx = x - c.x;
        if (Math.abs(dx) < R) {
          const noseBottomY = c.y + Math.sqrt(Math.max(0, R * R - dx * dx));
          if (noseBottomY > yActual) {
            yActual = Math.min(bottomY - 6, noseBottomY);
          }
        }
      }
    }

    maxGougeDepthPx = Math.max(maxGougeDepthPx, yActual - yNom);
    samples.push({ x, yNom, yActual });
  }

  const steelPts: string[] = [
    `${geom.v0.x.toFixed(1)},${bottomY}`,
    ...samples.map((s) => `${s.x.toFixed(1)},${s.yActual.toFixed(1)}`),
    `${rightEndX.toFixed(1)},${bottomY}`,
  ];
  const actualSteelPolygon = steelPts.join(' ');

  let gougedSvgPath: string | null = null;
  if (maxGougeDepthPx > 0.5) {
    let firstIdx = -1;
    let lastIdx = -1;
    for (let i = 0; i < samples.length; i++) {
      if (samples[i].yActual - samples[i].yNom > 0.25) {
        if (firstIdx === -1) firstIdx = i;
        lastIdx = i;
      }
    }
    if (firstIdx !== -1 && lastIdx >= firstIdx) {
      const sIdx = Math.max(0, firstIdx - 1);
      const eIdx = Math.min(samples.length - 1, lastIdx + 1);
      const pts: string[] = [];
      for (let i = sIdx; i <= eIdx; i++) {
        pts.push(`${samples[i].x.toFixed(1)},${samples[i].yNom.toFixed(1)}`);
      }
      for (let i = eIdx; i >= sIdx; i--) {
        pts.push(`${samples[i].x.toFixed(1)},${samples[i].yActual.toFixed(1)}`);
      }
      if (pts.length >= 3) {
        gougedSvgPath = `M ${pts.join(' L ')} Z`;
      }
    }
  }

  return {
    actualSteelPolygon,
    gougedSvgPath,
    maxGougeDepthPx,
  };
}


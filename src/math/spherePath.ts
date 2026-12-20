import type { Point2D } from './contourPath';

export interface SphereContourConfig {
  /** Center of the convex quarter-sphere arc (in SVG coordinates, Y downward) */
  arcCx: number;
  arcCy: number;
  /** Visual radius of the convex sphere in SVG px */
  sphereR: number;
  /** Length of horizontal cylinder extending left of arcCx in SVG px */
  cylLen: number;
  /** Visual nose radius of the VBMT insert in SVG px */
  noseR: number;
  /** Physical insert nose radius in mm (e.g. 0.20) for exact dimensional readouts */
  noseRadiusMm: number;
}

export interface SphereToolSample {
  /** Nose radius circle center O (cx, cy) in SVG coordinates */
  ox: number;
  oy: number;
  /** Imaginary tool tip P (px, py) in SVG coordinates */
  px: number;
  py: number;
  /** Actual cutting contact point on the golden insert nose arc in SVG coordinates */
  contactX: number;
  contactY: number;
  /** Nominal blueprint point at this parameter */
  nomX: number;
  nomY: number;
  /** Active contact angle along the nose arc in degrees: 0° = front face, 45° = mid-sphere, 90° = cylinder bottom */
  contactAngleDeg: number;
  /** Outward unit normal at this contour point (nx, ny in SVG coords) */
  nx: number;
  ny: number;
  /** Exact normal undercut thickness in mm (0 under G41/G42; smooth R*(cos θ + sin θ - 1) under G40) */
  errorNormalMm: number;
  /** Equivalent diametral error in mm (2 * radial projection) */
  errorDiamMm: number;
  /** Active segment name */
  segment: 'sphere' | 'cylinder';
}

export interface SphereGeometry {
  /** Nominal blueprint contour polyline (face -> quarter-sphere -> cylinder) */
  nominalPoints: Point2D[];
  /** Actual cut envelope polyline under G40 (smooth crescent, ZERO stair-steps!) */
  g40CutPoints: Point2D[];
  /** Closed SVG path for the red-hatched G40 uncut crescent zone */
  g40CrescentSvgPath: string;
  /** Peak normal error at 45° in mm: R * (sqrt(2) - 1) */
  peakNormalErrorMm: number;
  /** Peak diametral error at 45° in mm: 2 * R * (sqrt(2) - 1) */
  peakDiamErrorMm: number;
  /** Exact SVG coordinates of the 45° peak dimension callout (nominal -> G40 cut) */
  peakNomPt: Point2D;
  peakG40Pt: Point2D;
}

/**
 * Exact analytical normal undercut at sphere angle theta (0 = face, pi/2 = cylinder)
 * under uncompensated G40: Δ_n(θ) = R · (cos θ + sin θ − 1).
 * Strictly 0 at θ = 0° and θ = 90°, smoothly peaking at θ = 45° with R·(√2 − 1) ≈ 0.4142·R.
 */
export function computeSphereG40NormalErrorMm(noseRadiusMm: number, thetaRad: number): number {
  const clamped = Math.max(0, Math.min(Math.PI / 2, thetaRad));
  const val = noseRadiusMm * (Math.cos(clamped) + Math.sin(clamped) - 1);
  return Math.max(0, val);
}

/**
 * Sample the convex quarter-sphere + horizontal cylinder contour at progress in [0, 1].
 *   progress ∈ [0.00 .. 0.65]: quarter-sphere from θ = 0° (face) to θ = 90° (top tangent)
 *   progress ∈ [0.65 .. 1.00]: horizontal cylinder moving left along -X(screen)
 *
 * Notice: ZERO discontinuous jumps between sphere and cylinder under both G40 and G41/G42!
 */
export function sampleSphereContourTool(
  cfg: SphereContourConfig,
  progress: number,
  mode: 'g40' | 'comp-ok' | 'comp-t0'
): SphereToolSample {
  const t = Math.max(0, Math.min(1, progress));
  const sphereFrac = 0.65;
  const r = cfg.noseR;

  let nomX: number;
  let nomY: number;
  let theta: number;
  let segment: 'sphere' | 'cylinder';

  if (t <= sphereFrac) {
    segment = 'sphere';
    const u = t / sphereFrac;
    theta = u * (Math.PI / 2);
    nomX = cfg.arcCx + cfg.sphereR * Math.cos(theta);
    nomY = cfg.arcCy - cfg.sphereR * Math.sin(theta);
  } else {
    segment = 'cylinder';
    theta = Math.PI / 2;
    const u = (t - sphereFrac) / (1 - sphereFrac);
    nomX = cfg.arcCx - u * cfg.cylLen;
    nomY = cfg.arcCy - cfg.sphereR;
  }

  // Outward unit normal in SVG coords (Y downward): at θ=0 -> (+1, 0), at θ=90° -> (0, -1)
  const nx = Math.cos(theta);
  const ny = -Math.sin(theta);
  const contactAngleDeg = (theta * 180) / Math.PI;

  if (mode === 'comp-ok') {
    // G41/G42: Nose center O sits exactly r along outward normal -> cutting edge is strictly tangent!
    const ox = nomX + r * nx;
    const oy = nomY + r * ny;
    return {
      ox,
      oy,
      px: ox - r,
      py: oy + r,
      contactX: nomX,
      contactY: nomY,
      nomX,
      nomY,
      contactAngleDeg,
      nx,
      ny,
      errorNormalMm: 0,
      errorDiamMm: 0,
      segment,
    };
  }

  if (mode === 'comp-t0') {
    // G41/G42 with forgotten T=0: CNC places nose center O directly on nominal contour -> gouges by -R!
    return {
      ox: nomX,
      oy: nomY,
      px: nomX,
      py: nomY,
      contactX: nomX - r * nx,
      contactY: nomY - r * ny,
      nomX,
      nomY,
      contactAngleDeg,
      nx,
      ny,
      errorNormalMm: -cfg.noseRadiusMm,
      errorDiamMm: -2 * cfg.noseRadiusMm,
      segment,
    };
  }

  // G40 (uncompensated): Imaginary tip P travels along nominal contour; O = P + (+r, -r) continuously!
  // Actual envelope cut point on the insert arc is E_g40(θ) = O - r * n(θ):
  //   - On cylinder (θ=90°): E_g40 = (nomX + r, nomY) -> exact height nomY (0.000 mm diameter error!)
  //   - On face (θ=0°): E_g40 = (nomX, nomY - r) -> exact Z face (0.000 mm face error!)
  //   - On sphere (0°..90°): smoothly lifts off nominal arc by Δ_n(θ) = r*(cos θ + sin θ - 1)!
  const px = nomX;
  const py = nomY;
  const ox = px + r;
  const oy = py - r;
  const contactX = ox - r * nx;
  const contactY = oy - r * ny;
  const errorNormalMm = segment === 'sphere' ? computeSphereG40NormalErrorMm(cfg.noseRadiusMm, theta) : 0;
  const errorDiamMm = errorNormalMm * 2;

  return {
    ox,
    oy,
    px,
    py,
    contactX,
    contactY,
    nomX,
    nomY,
    contactAngleDeg,
    nx,
    ny,
    errorNormalMm,
    errorDiamMm,
    segment,
  };
}

/**
 * Build exact nominal arc polyline, smooth G40 cut envelope polyline, and closed crescent SVG path.
 */
export function buildSphereContourGeometry(cfg: SphereContourConfig): SphereGeometry {
  const samples = 40;
  const nominalPoints: Point2D[] = [];
  const g40CutPoints: Point2D[] = [];

  for (let i = 0; i <= samples; i++) {
    const theta = (i / samples) * (Math.PI / 2);
    const nx = Math.cos(theta);
    const ny = -Math.sin(theta);
    const nomX = cfg.arcCx + cfg.sphereR * nx;
    const nomY = cfg.arcCy + cfg.sphereR * ny;
    nominalPoints.push({ x: nomX, y: nomY });

    // Smooth G40 envelope: E_g40(θ) = P_nom(θ) + r*(1 - cos θ, -(1 - sin θ))
    const cutX = nomX + cfg.noseR * (1 - Math.cos(theta));
    const cutY = nomY - cfg.noseR * (1 - Math.sin(theta));
    g40CutPoints.push({ x: cutX, y: cutY });
  }

  // Append left horizontal cylinder end
  const cylEndX = cfg.arcCx - cfg.cylLen;
  const cylY = cfg.arcCy - cfg.sphereR;
  nominalPoints.push({ x: cylEndX, y: cylY });
  g40CutPoints.push({ x: cylEndX, y: cylY });

  // Build closed crescent SVG path around the quarter-sphere (i = 0..samples)
  const forward = g40CutPoints
    .slice(0, samples + 1)
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const backward = nominalPoints
    .slice(0, samples + 1)
    .reverse()
    .map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const g40CrescentSvgPath = `${forward} ${backward} Z`;

  const peakTheta = Math.PI / 4;
  const peakNormalErrorMm = computeSphereG40NormalErrorMm(cfg.noseRadiusMm, peakTheta);
  const peakDiamErrorMm = peakNormalErrorMm * 2;
  const peakNomPt = {
    x: cfg.arcCx + cfg.sphereR * Math.SQRT1_2,
    y: cfg.arcCy - cfg.sphereR * Math.SQRT1_2,
  };
  const peakG40Pt = {
    x: peakNomPt.x + cfg.noseR * (1 - Math.SQRT1_2),
    y: peakNomPt.y - cfg.noseR * (1 - Math.SQRT1_2),
  };

  return {
    nominalPoints,
    g40CutPoints,
    g40CrescentSvgPath,
    peakNormalErrorMm,
    peakDiamErrorMm,
    peakNomPt,
    peakG40Pt,
  };
}

/**
 * Progressive G40 undercut crescent strictly behind the cutter (0 .. current theta(progress)).
 * Returns empty string before the cutter starts sweeping the sphere so undercut never appears in advance!
 */
export function buildProgressiveSphereG40CrescentSvgPath(
  cfg: SphereContourConfig,
  progress: number
): string {
  const t = Math.max(0, Math.min(1, progress));
  const sphereFrac = 0.65;
  const maxTheta = t >= sphereFrac ? Math.PI / 2 : (t / sphereFrac) * (Math.PI / 2);
  if (maxTheta < 0.03) return '';

  const steps = Math.max(4, Math.round((maxTheta / (Math.PI / 2)) * 36));
  const cutPts: Point2D[] = [];
  const nomPts: Point2D[] = [];

  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * maxTheta;
    const nx = Math.cos(theta);
    const ny = -Math.sin(theta);
    const nomX = cfg.arcCx + cfg.sphereR * nx;
    const nomY = cfg.arcCy + cfg.sphereR * ny;
    nomPts.push({ x: nomX, y: nomY });
    cutPts.push({
      x: nomX + cfg.noseR * (1 - Math.cos(theta)),
      y: nomY - cfg.noseR * (1 - Math.sin(theta)),
    });
  }

  const forward = cutPts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const backward = nomPts
    .reverse()
    .map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  return `${forward} ${backward} Z`;
}


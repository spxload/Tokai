/**
 * Physically accurate progressive lathe material removal profile for 2D & 3D!
 *
 * When a wrong virtual tip code T (0..8) shifts the cutter into the workpiece
 * (shiftX < 0 and/or shiftY > 0 in 2D SVG coords), the cutter REALLY carves away
 * the spinning steel shaft behind its nose arc, leaving:
 *  1) `actualShaftPolygon` — the physically carved/reduced steel workpiece
 *  2) `gougedMetalPolygons` — the exact removed-steel zones (top & mirrored bottom)
 *     between the translucent nominal blueprint ghost contour and the carved steel!
 */

export interface CutShaftProfile2DParams {
  cylLeftX: number;
  arcCx: number;
  arcCy: number;
  sphereR: number;
  noseR: number;
  /** Active cutter nose center O (already shifted by tip code error) */
  actOx: number;
  actOy: number;
  /** Active contact X on the shifted path */
  actContactX: number;
  /** Shift of cutter relative to exact zero-error compensated path (+x right, +y down into steel) */
  shiftPxX: number;
  shiftPxY: number;
  /** Progress along contour [0..1] */
  progress: number;
  /** True only when compensation is active with a wrong tip code T */
  isGouging: boolean;
}

export interface CutShaftProfile2DResult {
  /** Closed SVG polygon string of the actually machined steel shaft (top + bottom symmetric around arcCy) */
  actualShaftPolygon: string;
  /** Upper carved-away gouge zone SVG path (between nominal outline and carved steel), or null if no gouge */
  gougedUpperSvgPath: string | null;
  /** Lower mirrored carved-away gouge zone SVG path (spinning shaft symmetry), or null if no gouge */
  gougedLowerSvgPath: string | null;
  /** Sampled radii along the shaft for unit tests & verification */
  samples: Array<{ x: number; rNom: number; rActual: number }>;
  /** Maximum gouge depth (in px) carved into the steel */
  maxGougeDepthPx: number;
}

function nominalRadiusAt(x: number, arcCx: number, sphereR: number): number {
  if (x <= arcCx) return sphereR;
  const dx = x - arcCx;
  if (dx >= sphereR) return 0;
  return Math.sqrt(Math.max(0, sphereR * sphereR - dx * dx));
}

function shiftedRadiusAt(
  x: number,
  arcCx: number,
  sphereR: number,
  shiftX: number,
  shiftY: number
): number {
  const shiftedCx = arcCx + shiftX;
  const baseR =
    x <= shiftedCx
      ? sphereR
      : x >= shiftedCx + sphereR
      ? 0
      : Math.sqrt(Math.max(0, sphereR * sphereR - (x - shiftedCx) * (x - shiftedCx)));
  return Math.max(0, baseR - shiftY);
}

/**
 * Computes the exact upper/lower radial profile rActual(x) along the spinning shaft
 * after the cutter has swept from progress = 0 up to the current position.
 */
export function buildActualCutProfile2D(params: CutShaftProfile2DParams): CutShaftProfile2DResult {
  const {
    cylLeftX,
    arcCx,
    arcCy,
    sphereR,
    noseR,
    actOx,
    actOy,
    actContactX,
    shiftPxX,
    shiftPxY,
    progress,
    isGouging,
  } = params;

  const rightTipX = arcCx + sphereR;

  // Build dense monotonic X stations: uniform on cylinder + cosine-packed on spherical nose for crisp curvature
  const xs: number[] = [];
  const cylSteps = 34;
  for (let i = 0; i < cylSteps; i++) {
    xs.push(cylLeftX + ((arcCx - cylLeftX) * i) / cylSteps);
  }
  const sphereSteps = 44;
  for (let i = 0; i <= sphereSteps; i++) {
    const th = (Math.PI / 2) * (1 - i / sphereSteps); // pi/2 -> 0
    xs.push(arcCx + sphereR * Math.cos(th));
  }

  const samples: Array<{ x: number; rNom: number; rActual: number }> = [];
  let maxGougeDepthPx = 0;

  const hasActiveCut = isGouging && (shiftPxX < -0.05 || shiftPxY > 0.05);

  for (const x of xs) {
    const rNom = nominalRadiusAt(x, arcCx, sphereR);
    let rActual = rNom;

    if (hasActiveCut) {
      // 1) Everywhere to the RIGHT of the cutter's current contact X has already been swept by the pass (0 -> progress)
      if (progress > 0.002 && x >= actContactX - 0.5) {
        const rShifted = shiftedRadiusAt(x, arcCx, sphereR, shiftPxX, shiftPxY);
        rActual = Math.min(rActual, rShifted);
      }

      // 2) Right at the cutter's current circular nose arc (even at progress = 0!), the round nose physically scoops steel!
      const dxNose = x - actOx;
      if (Math.abs(dxNose) < noseR) {
        const noseBottomY = actOy + Math.sqrt(Math.max(0, noseR * noseR - dxNose * dxNose));
        const rNose = Math.max(0, arcCy - noseBottomY);
        rActual = Math.min(rActual, rNose);
      }

      // 3) If the nose arc has pushed left of the right face even at progress = 0 (e.g. T=3 facing gouge),
      // any thin sliver strictly to the right of actOx where the tool body sits below nominal is also shaved off!
      if (x >= actOx && actOy < arcCy) {
        const rBodyClear = Math.max(0, arcCy - (actOy + noseR));
        if (progress <= 0.002 && x > actOx + noseR) {
          rActual = Math.min(rActual, shiftedRadiusAt(x, arcCx, sphereR, shiftPxX, shiftPxY));
        } else if (x >= actContactX) {
          rActual = Math.min(rActual, Math.max(rBodyClear, shiftedRadiusAt(x, arcCx, sphereR, shiftPxX, shiftPxY)));
        }
      }
    }

    rActual = Math.max(0, Math.min(rNom, rActual));
    maxGougeDepthPx = Math.max(maxGougeDepthPx, rNom - rActual);
    samples.push({ x, rNom, rActual });
  }

  // Trim trailing zero-radius stations except the first zero point so the carved face is crisp and clean
  const trimmedShaft: Array<{ x: number; rActual: number }> = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (s.rActual > 0.15) {
      trimmedShaft.push({ x: s.x, rActual: s.rActual });
    } else {
      trimmedShaft.push({ x: s.x, rActual: 0 });
      break;
    }
  }
  if (trimmedShaft.length < 2) {
    trimmedShaft.push({ x: rightTipX, rActual: 0 });
  }

  // Build closed symmetric actual steel shaft polygon (top left->right, then bottom right->left)
  const polyPts: string[] = [];
  for (const pt of trimmedShaft) {
    polyPts.push(`${pt.x.toFixed(1)},${(arcCy - pt.rActual).toFixed(1)}`);
  }
  for (let i = trimmedShaft.length - 1; i >= 0; i--) {
    const pt = trimmedShaft[i];
    polyPts.push(`${pt.x.toFixed(1)},${(arcCy + pt.rActual).toFixed(1)}`);
  }
  const actualShaftPolygon = polyPts.join(' ');

  // Build upper & lower gouged-metal difference polygons strictly over the active carved span
  // (zero degenerate backtracking tails, zero duplicate consecutive vertices -> crisp SVG fill & stroke)
  let gougedUpperSvgPath: string | null = null;
  let gougedLowerSvgPath: string | null = null;

  if (maxGougeDepthPx > 0.6) {
    let firstIdx = -1;
    let lastIdx = -1;
    for (let i = 0; i < samples.length; i++) {
      if (samples[i].rNom - samples[i].rActual > 0.25) {
        if (firstIdx === -1) firstIdx = i;
        lastIdx = i;
      }
    }

    if (firstIdx !== -1 && lastIdx >= firstIdx) {
      const startIdx = Math.max(0, firstIdx - 1);
      const endIdx = Math.min(samples.length - 1, lastIdx + 1);

      const pushUnique = (arr: string[], x: number, y: number) => {
        const pt = `${x.toFixed(1)},${y.toFixed(1)}`;
        if (arr.length === 0 || arr[arr.length - 1] !== pt) {
          arr.push(pt);
        }
      };

      const upperPts: string[] = [];
      const lowerPts: string[] = [];

      for (let i = startIdx; i <= endIdx; i++) {
        const s = samples[i];
        pushUnique(upperPts, s.x, arcCy - s.rNom);
        pushUnique(lowerPts, s.x, arcCy + s.rNom);
      }
      for (let i = endIdx; i >= startIdx; i--) {
        const s = samples[i];
        pushUnique(upperPts, s.x, arcCy - s.rActual);
        pushUnique(lowerPts, s.x, arcCy + s.rActual);
      }

      if (upperPts.length > 2 && upperPts[upperPts.length - 1] === upperPts[0]) upperPts.pop();
      if (lowerPts.length > 2 && lowerPts[lowerPts.length - 1] === lowerPts[0]) lowerPts.pop();

      if (upperPts.length >= 3) {
        gougedUpperSvgPath = `M ${upperPts.join(' L ')} Z`;
      }
      if (lowerPts.length >= 3) {
        gougedLowerSvgPath = `M ${lowerPts.join(' L ')} Z`;
      }
    }
  }

  return {
    actualShaftPolygon,
    gougedUpperSvgPath,
    gougedLowerSvgPath,
    samples,
    maxGougeDepthPx,
  };
}

export interface CutLathe3DParams {
  sphereR: number;
  noseR: number;
  isSwiss: boolean;
  /** Active tool center O in canonical (+X right free nose, +Y up) coordinates */
  canonOx: number;
  canonOy: number;
  canonContactX: number;
  /** Canonical shift (+x right, +y UP; gouge means shiftX < 0 or shiftY < 0) */
  canonShiftX: number;
  canonShiftY: number;
  progress: number;
  isGouging: boolean;
}

/**
 * Generates exact 3D LatheGeometry profile pairs `{ r, u }` (where `u` is axial coordinate
 * matching LatheUnit3D: free nose on LEFT `-1.0` for Swiss, RIGHT `+1.0` for Classic)
 * representing the physically carved steel shaft!
 */
export function buildActualCutLatheProfile3D(
  params: CutLathe3DParams
): Array<{ r: number; u: number }> {
  const {
    sphereR,
    noseR,
    isSwiss,
    canonOx,
    canonOy,
    canonContactX,
    canonShiftX,
    canonShiftY,
    progress,
    isGouging,
  } = params;

  const arcCx = 1.0 - sphereR;
  const shiftSvgY = -canonShiftY; // convert +Y-up to +Y-down (positive = gouge deeper into radius)
  const hasActiveCut = isGouging && (canonShiftX < -0.001 || shiftSvgY > 0.001);

  // Build dense monotonic canonical axial coordinates x in [-1.0 .. +1.0]
  const xs: number[] = [];
  const cylSteps = 22;
  for (let i = 0; i < cylSteps; i++) {
    xs.push(-1.0 + ((arcCx + 1.0) * i) / cylSteps);
  }
  const sphereSteps = 32;
  for (let i = 0; i <= sphereSteps; i++) {
    const th = (Math.PI / 2) * (1 - i / sphereSteps);
    xs.push(arcCx + sphereR * Math.cos(th));
  }

  const pts: Array<{ r: number; u: number }> = [];

  // Unified orientation for both Classic and Swiss: holding unit LEFT (-1.0), free nose RIGHT (+1.0),
  // matching 2D blueprint & +Z arrow direction without contradicting feed direction!
  void isSwiss;
  pts.push({ r: 0, u: -1.0 });

  for (const x of xs) {
    const rNom = nominalRadiusAt(x, arcCx, sphereR);
    let rActual = rNom;

    if (hasActiveCut) {
      if (progress > 0.002 && x >= canonContactX - 0.005) {
        const rShifted = shiftedRadiusAt(x, arcCx, sphereR, canonShiftX, shiftSvgY);
        rActual = Math.min(rActual, rShifted);
      }

      const dxNose = x - canonOx;
      if (Math.abs(dxNose) < noseR) {
        const rNose = Math.max(0, canonOy - Math.sqrt(Math.max(0, noseR * noseR - dxNose * dxNose)));
        rActual = Math.min(rActual, rNose);
      }

      if (x >= canonOx && canonOy > 0) {
        if (progress <= 0.002 && x > canonOx + noseR) {
          rActual = Math.min(rActual, shiftedRadiusAt(x, arcCx, sphereR, canonShiftX, shiftSvgY));
        } else if (x >= canonContactX) {
          const rBodyClear = Math.max(0, canonOy - noseR);
          rActual = Math.min(rActual, Math.max(rBodyClear, shiftedRadiusAt(x, arcCx, sphereR, canonShiftX, shiftSvgY)));
        }
      }
    }

    rActual = Math.max(0, Math.min(rNom, rActual));
    if (rActual > 0.003) {
      pts.push({ r: rActual, u: x });
    } else {
      pts.push({ r: 0, u: x });
      break;
    }
  }

  // Ensure closed right tip
  if (pts[pts.length - 1].r > 0.003) {
    pts.push({ r: 0, u: 1.0 });
  }

  return pts;
}

export interface ConeCut3DParams {
  profileMode: 'rising' | 'falling';
  angleDeg: number;
  noseR: number;
  progress: number;
  compEnabled: boolean;
}

export interface ConeCut3DResult {
  ox: number;
  oy: number;
  px: number;
  py: number;
  contactX: number;
  contactY: number;
  /** Actually carved steel Lathe profile {r, u} (u in [-1.0 .. +1.0], cutting RIGHT -> LEFT!) */
  actualShaftProfile: Array<{ r: number; u: number }>;
  /** Nominal blueprint Lathe profile {r, u} */
  nominalShaftProfile: Array<{ r: number; u: number }>;
  /** Progressive G40 error shell {r, u} strictly behind cutter (empty when compEnabled or before corner) */
  errorShellProfile: Array<{ r: number; u: number }>;
  /** Raw unremoved stock shell ahead of cutter */
  stockShellProfile: Array<{ r: number; u: number }>;
  /** Swept toolpath centerline points */
  toolpathPoints: Array<{ x: number; y: number }>;
}

/**
 * Exact 3D rising/falling cone cutting math in unified lathe frame:
 *   - Holding unit on LEFT (u = -1.0), free face on RIGHT (u = +1.0)
 *   - Cutter feeds RIGHT -> LEFT (u = +1.0 -> -0.95):
 *     - Cylinder segment: u = +1.0 -> +0.15
 *     - Taper segment:    u = +0.15 -> -0.65 (rising: rSmall -> rLarge; falling: rLarge -> rSmall)
 *     - End land:         u = -0.65 -> -1.0
 */
export function buildConeCut3D(params: ConeCut3DParams): ConeCut3DResult {
  const { profileMode, angleDeg, noseR: R, compEnabled } = params;
  const t = Math.max(0, Math.min(1, params.progress));
  const alpha = (Math.max(0, Math.min(45, angleDeg)) * Math.PI) / 180;
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const tanHalf = Math.tan(alpha / 2);

  const u0 = 1.0;
  const u1 = 0.2;
  const coneRun = 0.85;
  const u2 = u1 - coneRun * cosA;
  const uEnd = -1.0;

  const isRising = profileMode === 'rising';
  const rStart = isRising ? 0.34 : 0.62;
  const rDrop = Math.min(0.32, coneRun * sinA);
  const rEnd = isRising ? rStart + rDrop : Math.max(0.24, rStart - rDrop);
  const effSlope = Math.atan2(Math.abs(rEnd - rStart), Math.max(1e-4, u1 - u2));
  const cosE = Math.cos(effSlope);
  const sinE = Math.sin(effSlope);

  const nomRAt = (u: number): number => {
    if (u >= u1) return rStart;
    if (u <= u2) return rEnd;
    const f = (u1 - u) / Math.max(1e-6, u1 - u2);
    return rStart + f * (rEnd - rStart);
  };

  // Outward unit normal in (u right, r up) plane
  // Rising (r increases as u goes left): normal points up-right (+sinE, +cosE)
  // Falling (r decreases as u goes left): normal points up-left (-sinE, +cosE)
  const nx = isRising ? sinE : -sinE;
  const ny = cosE;

  // Build centerline path O(s) moving RIGHT -> LEFT (physical tip P = (O.x - R, O.y - R) for RIGHT->LEFT OD tool!)
  const pathPts: Array<{ x: number; y: number }> = [];
  if (!compEnabled) {
    // G40: P walks (u0, rStart) -> (u1, rStart) -> (u2, rEnd) -> (uEnd+0.12, rEnd), so O = P + (+R, +R)
    pathPts.push(
      { x: u0 + R, y: rStart + R },
      { x: u1 + R, y: rStart + R },
      { x: u2 + R, y: rEnd + R },
      { x: uEnd + 0.12 + R, y: rEnd + R }
    );
  } else if (isRising) {
    // G41/G42 rising cone: exact bisector intersection at inner corner u1
    pathPts.push(
      { x: u0, y: rStart + R },
      { x: u1 + R * tanHalf, y: rStart + R },
      { x: u2 + R * nx, y: rEnd + R * ny },
      { x: uEnd + 0.12, y: rEnd + R }
    );
  } else {
    // G41/G42 falling cone: roll around outer corner u1 by arc of radius R
    pathPts.push({ x: u0, y: rStart + R }, { x: u1, y: rStart + R });
    const arcN = 8;
    for (let i = 1; i <= arcN; i++) {
      const th = (effSlope * i) / arcN;
      pathPts.push({ x: u1 - R * Math.sin(th), y: rStart + R * Math.cos(th) });
    }
    pathPts.push({ x: u2 + R * nx, y: rEnd + R * ny }, { x: uEnd + 0.12, y: rEnd + R });
  }

  // Uniform arc-length sampling along pathPts
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < pathPts.length - 1; i++) {
    const l = Math.hypot(pathPts[i + 1].x - pathPts[i].x, pathPts[i + 1].y - pathPts[i].y);
    segLens.push(l);
    totalLen += l;
  }
  const samplePath = (frac: number): { x: number; y: number } => {
    const target = Math.max(0, Math.min(1, frac)) * totalLen;
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      if (acc + segLens[i] >= target || i === segLens.length - 1) {
        const lt = segLens[i] > 1e-6 ? (target - acc) / segLens[i] : 0;
        return {
          x: pathPts[i].x + (pathPts[i + 1].x - pathPts[i].x) * lt,
          y: pathPts[i].y + (pathPts[i + 1].y - pathPts[i].y) * lt,
        };
      }
      acc += segLens[i];
    }
    return pathPts[pathPts.length - 1];
  };

  const curO = samplePath(t);
  const ox = curO.x;
  const oy = curO.y;
  const px = ox - R;
  const py = oy - R;

  // Determine contact point on nose arc
  const onCone = ox < u1 + R && ox > u2 - R;
  const contactX = onCone ? ox - R * nx : ox;
  const contactY = onCone ? oy - R * ny : oy - R;

  // Build dense axial stations from uEnd (-1.0) to u0 (+1.0)
  const us: number[] = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    us.push(uEnd + ((u0 - uEnd) * i) / N);
  }

  const nominalShaftProfile: Array<{ r: number; u: number }> = [
    { r: 0, u: uEnd },
    ...us.map((u) => ({ r: nomRAt(u), u })),
    { r: 0, u: u0 },
  ];

  // Swept nose centers behind cutter for real falling-cone gouge carving
  const sweptO: Array<{ x: number; y: number }> = [];
  const sweepSamples = Math.max(6, Math.round(t * 40));
  for (let i = 0; i <= sweepSamples; i++) {
    sweptO.push(samplePath((i / sweepSamples) * t));
  }

  const actualRAt = (u: number): number => {
    const rNom = nomRAt(u);
    if (compEnabled || isRising || alpha < 0.005 || t < 0.01) return rNom;
    let rAct = rNom;
    for (const c of sweptO) {
      const du = u - c.x;
      if (Math.abs(du) < R) {
        const rNose = Math.max(0.05, c.y - Math.sqrt(Math.max(0, R * R - du * du)));
        if (rNose < rAct) rAct = rNose;
      }
    }
    return rAct;
  };

  const actualShaftProfile: Array<{ r: number; u: number }> = [
    { r: 0, u: uEnd },
    ...us.map((u) => ({ r: actualRAt(u), u })),
    { r: 0, u: u0 },
  ];

  // Progressive G40 error shell strictly behind the cutter (u >= contactX)
  const errorShellProfile: Array<{ r: number; u: number }> = [];
  if (!compEnabled && alpha > 0.005 && t > 0.02) {
    if (isRising) {
      const uncutPts: Array<{ r: number; u: number }> = [];
      const nomPts: Array<{ r: number; u: number }> = [];
      const uncutDeltaR = (R * Math.max(0, cosE + sinE - 1)) / Math.max(0.3, cosE);
      for (const u of us) {
        if (u <= u1 && u >= Math.max(u2, contactX)) {
          const rN = nomRAt(u);
          uncutPts.push({ r: rN + uncutDeltaR, u });
          nomPts.push({ r: rN, u });
        }
      }
      if (uncutPts.length >= 2) {
        errorShellProfile.push(...uncutPts, ...nomPts.reverse());
      }
    } else {
      // Falling cone: red shell fills the carved-away gouge zone between rActual and rNominal
      const nomPts: Array<{ r: number; u: number }> = [];
      const actPts: Array<{ r: number; u: number }> = [];
      for (const u of us) {
        const rN = nomRAt(u);
        const rA = actualRAt(u);
        if (rN - rA > 0.004) {
          nomPts.push({ r: rN + 0.002, u });
          actPts.push({ r: rA, u });
        }
      }
      if (nomPts.length >= 2) {
        errorShellProfile.push(...nomPts, ...actPts.reverse());
      }
    }
  }

  // Raw unremoved stock ahead of cutter (left of contactX)
  const stockR = Math.max(rStart, rEnd) + 0.09;
  const stockRightU = Math.max(uEnd + 0.04, Math.min(u0, contactX));
  const stockShellProfile: Array<{ r: number; u: number }> = [];
  if (stockRightU > uEnd + 0.05) {
    const innerPts: Array<{ r: number; u: number }> = [];
    for (const u of us) {
      if (u <= stockRightU) innerPts.push({ r: nomRAt(u), u });
    }
    if (innerPts.length >= 2) {
      stockShellProfile.push(
        { r: stockR, u: uEnd },
        { r: stockR, u: stockRightU },
        ...innerPts.reverse()
      );
    }
  }

  return {
    ox,
    oy,
    px,
    py,
    contactX,
    contactY,
    actualShaftProfile,
    nominalShaftProfile,
    errorShellProfile,
    stockShellProfile,
    toolpathPoints: sweptO,
  };
}


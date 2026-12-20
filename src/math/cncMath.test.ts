import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mirrorTipAcrossZ,
  resolveCompensationPolarity,
  computeTwoEdgeOffsets,
} from './kinematics';
import { analyzeTipCode } from './tipVector';
import {
  computeTaperUndercut,
  resolveStartupType,
  evaluateLookAheadRule,
  evaluateInterferenceCheck,
} from './radiusComp';
import {
  solveDirectProgFormat2,
  resolveChamferDirectMode,
} from './directProg';
import {
  simulateG71Passes,
  computeCssRpm,
} from './cyclesAndCss';
import {
  buildCylinderConeGeometry,
  sampleCylinderConeTool,
} from './contourPath';
import { buildVbmt35LocalGeometry } from './vbmtGeometry';
import {
  buildFallingConeGeometry,
  sampleFallingConeTool,
} from './fallingConePath';
import {
  buildSphereContourGeometry,
  computeSphereG40NormalErrorMm,
  sampleSphereContourTool,
} from './spherePath';

test('kinematics mirrors Swiss lathe vs chuck lathe accurately', () => {
  assert.equal(mirrorTipAcrossZ(4), 3);
  assert.equal(mirrorTipAcrossZ(3), 4);

  const swiss = resolveCompensationPolarity({
    zAxisDirection: -1,
    negativeRadiusOffset: false,
    crossedCenter: false,
  });
  assert.equal(swiss.effectiveCode, 'G41');
  assert.equal(swiss.effectiveTip, 4);

  const chuck = resolveCompensationPolarity({
    zAxisDirection: 1,
    negativeRadiusOffset: false,
    crossedCenter: false,
  });
  assert.equal(chuck.effectiveCode, 'G42');
  assert.equal(chuck.effectiveTip, 3);

  // Negative R flips G41 back to G42
  const negR = resolveCompensationPolarity({
    zAxisDirection: -1,
    negativeRadiusOffset: true,
    crossedCenter: false,
  });
  assert.equal(negR.effectiveCode, 'G42');

  const twoEdge = computeTwoEdgeOffsets(0, 0.5, 0.05, -1);
  assert.equal(twoEdge.leftTip, 4);
  assert.equal(twoEdge.rightTip, 3);
  assert.equal(twoEdge.rightOffsetZ, 0.5);
});

test('radius undercut is exactly 0 on cylinder/face and matches analytic formula on 22.5° cone', () => {
  const cyl = computeTaperUndercut(0.05, 0);
  assert.equal(cyl.normalUndercutMm, 0);
  assert.equal(cyl.diameterErrorMm, 0);

  const face = computeTaperUndercut(0.05, 90);
  assert.equal(face.normalUndercutMm, 0);

  const cone225 = computeTaperUndercut(0.05, 22.5);
  assert.ok(Math.abs(cone225.normalUndercutMm - 0.015328) < 0.0001);
  assert.ok(Math.abs(cone225.diameterErrorMm - 0.033182) < 0.0001);
});

test('startup types A/B/C, look-ahead (N-3)>=M, and 90°-270° collision sector', () => {
  assert.equal(resolveStartupType(0, 0).type, 'A');
  assert.equal(resolveStartupType(0, 0).standaloneG41MovesTool, false);
  assert.equal(resolveStartupType(0, 1).type, 'B');
  assert.equal(resolveStartupType(1, 0).type, 'C');
  assert.equal(resolveStartupType(1, 0).standaloneG41MovesTool, true);

  assert.equal(evaluateLookAheadRule(3, 0).isValid, true);
  assert.equal(evaluateLookAheadRule(3, 2).isValid, false);
  assert.equal(evaluateLookAheadRule(6, 3).isValid, true);

  assert.equal(
    evaluateInterferenceCheck({ angleDeg: 180, cnvBit: 0, cncBit: 0, cavBit: 0 }).outcome,
    'alarm-ps0041'
  );
  assert.equal(
    evaluateInterferenceCheck({ angleDeg: 180, cnvBit: 0, cncBit: 1, cavBit: 0 }).outcome,
    'ok'
  );
  assert.equal(
    evaluateInterferenceCheck({ angleDeg: 180, cnvBit: 0, cncBit: 1, cavBit: 1 }).outcome,
    'avoided'
  );
  assert.equal(
    evaluateInterferenceCheck({ angleDeg: 45, cnvBit: 0, cncBit: 0, cavBit: 0 }).outcome,
    'ok'
  );
});

test('direct programming Format 2 matches manual worked example Z2 = 3.4688', () => {
  const res = solveDirectProgFormat2({
    x1Diameter: 2.25,
    x3Diameter: 2.98,
    z3: 4.35,
    angleDeg: 22.5,
    chamferC: 0.05,
  });
  assert.ok(Math.abs(res.deltaRadiusMm - 0.365) < 1e-6);
  assert.ok(Math.abs(res.deltaZMm - 0.8812) < 0.0001);
  assert.ok(Math.abs(res.z2BreakPoint - 3.4688) < 0.0001);
  assert.equal(res.chamferAlarmPS0055, false);

  const variantA = resolveChamferDirectMode({
    p8134_2_ccr: 1,
    p8137_2_ndd: 0,
    p3453_0_crd: 1,
    p3405_4_ccr: 0,
  });
  assert.equal(variantA.activeFunction, 'direct-programming');
  assert.equal(variantA.worksInMdi, false);

  const variantB = resolveChamferDirectMode({
    p8134_2_ccr: 1,
    p8137_2_ndd: 0,
    p3453_0_crd: 0,
    p3405_4_ccr: 1,
  });
  assert.equal(variantB.activeFunction, 'chamfer-rounding');
  assert.equal(variantB.worksInMdi, true);
});

test('G71 passes, NT1=1 silent error trap, and G96 CSS table values', () => {
  const badComp = simulateG71Passes({
    stockDiameter: 3.2,
    depthOfCutRadius: 0.2,
    retractE: 0.1,
    allowanceU: 0.1,
    allowanceW: 0.02,
    type: 'I',
    hasPocket: false,
    compInsideProfile: true,
    nt1Bit: 0,
    nt2Bit: 0,
    noseRadiusMm: 0.05,
  });
  assert.equal(badComp.alarmCode, 'PS0325');

  const nt1Trap = simulateG71Passes({
    stockDiameter: 3.2,
    depthOfCutRadius: 0.2,
    retractE: 0.1,
    allowanceU: 0.1,
    allowanceW: 0.02,
    type: 'I',
    hasPocket: false,
    compInsideProfile: true,
    nt1Bit: 1,
    nt2Bit: 0,
    noseRadiusMm: 0.05,
  });
  assert.equal(nt1Trap.alarmCode, undefined);
  assert.ok(nt1Trap.nt1SilentDiameterErrorMm > 0.03);

  // Check manual CSS table at V=100 m/min: Ø6 ~ 5305, Ø2 ~ 15915, Ø1 ~ 31831
  const d6 = computeCssRpm({
    diameterMm: 6,
    surfaceSpeedMMin: 100,
    g50MaxRpm: 4000,
    param3772MaxRpm: 6000,
    sscEnabled: true,
    mode: 'G96',
    g97ConstantRpm: 3000,
  });
  assert.ok(Math.abs(d6.requiredRpm - 5305) < 10);
  assert.equal(d6.actualRpm, 4000);
  assert.equal(d6.clampedByCeiling, true);

  const d1 = computeCssRpm({
    diameterMm: 1,
    surfaceSpeedMMin: 100,
    g50MaxRpm: 4000,
    param3772MaxRpm: 6000,
    sscEnabled: true,
    mode: 'G96',
    g97ConstantRpm: 3000,
  });
  assert.ok(Math.abs(d1.requiredRpm - 31831) < 10);
});

test('contourPath guarantees zero steel penetration, C0 corner continuity, and exact G40 undercut', () => {
  const angles = [0, 15, 22.5, 30, 45];
  const radii = [20, 32, 42];

  for (const angleDeg of angles) {
    for (const radiusPx of radii) {
      const cfg = {
        cylX0: 96,
        cylX1: 248,
        cylY: 196,
        coneLen: 205,
        angleDeg,
        radiusPx,
      };
      const geom = buildCylinderConeGeometry(cfg);

      for (const compEnabled of [false, true]) {
        let prev = sampleCylinderConeTool(cfg, 0, compEnabled);
        for (let i = 1; i <= 200; i++) {
          const t = i / 200;
          const cur = sampleCylinderConeTool(cfg, t, compEnabled);

          // 1. NEVER penetrates cylinder or cone steel!
          assert.ok(
            cur.distToCylinder >= radiusPx - 1e-6,
            `Cylinder penetration at angle=${angleDeg}, R=${radiusPx}, comp=${compEnabled}, t=${t}`
          );
          assert.ok(
            cur.distToCone >= radiusPx - 1e-6,
            `Cone penetration at angle=${angleDeg}, R=${radiusPx}, comp=${compEnabled}, t=${t}`
          );

          // 2. Smooth uniform velocity (no jump at cylinder->cone corner!)
          const stepDist = Math.hypot(cur.ox - prev.ox, cur.oy - prev.oy);
          assert.ok(
            stepDist < 4.0,
            `Discontinuous jump (${stepDist}) at angle=${angleDeg}, comp=${compEnabled}, t=${t}`
          );

          // 3. Exact surface contact in G41/G42, exact analytic gap in G40
          if (compEnabled) {
            assert.ok(cur.gapToSurface < 1e-6, `Expected zero gap in comp mode, got ${cur.gapToSurface}`);
          } else if (cur.segment === 'cone' && angleDeg > 0) {
            assert.ok(
              Math.abs(cur.gapToSurface - geom.visGapPx) < 1e-6,
              `Expected G40 cone gap=${geom.visGapPx}, got ${cur.gapToSurface}`
            );
          }

          prev = cur;
        }
      }
    }
  }
});

test('fallingConePath proves real G40 overcut and exact zero-penetration G41/G42 roll-around', () => {
  const cfg = {
    cylX0: 96,
    cylX1: 244,
    cylY: 122,
    coneLen: 180,
    angleDeg: 22.5,
    radiusPx: 30,
  };
  const geom = buildFallingConeGeometry(cfg);
  // Exact overcut ratio for 22.5° is 1 - cos(22.5°) + sin(22.5°) ≈ 0.4588
  assert.ok(Math.abs(geom.overcutRatio - 0.4588) < 0.001);

  // Under G40 on the descending slope, tool penetrates into steel
  const g40Mid = sampleFallingConeTool(cfg, 0.75, false);
  assert.ok(g40Mid.penetrationPx > 13, `Expected G40 gouge > 13px, got ${g40Mid.penetrationPx}`);

  // Under G41/G42, zero penetration across the entire pass [0, 1]
  for (let i = 0; i <= 100; i++) {
    const compTool = sampleFallingConeTool(cfg, i / 100, true);
    assert.ok(
      compTool.penetrationPx < 1e-6,
      `Compensated falling cone penetrated steel by ${compTool.penetrationPx} at t=${i / 100}`
    );
  }
});

test('spherePath guarantees exact R*(sqrt(2)-1) peak undercut at 45°, 0 at boundaries, and step-free continuity', () => {
  const rMm = 0.2;
  assert.ok(Math.abs(computeSphereG40NormalErrorMm(rMm, 0)) < 1e-9, 'Face 0° must have 0 error');
  assert.ok(Math.abs(computeSphereG40NormalErrorMm(rMm, Math.PI / 2)) < 1e-9, 'Cylinder 90° must have 0 error');
  const peak = computeSphereG40NormalErrorMm(rMm, Math.PI / 4);
  assert.ok(Math.abs(peak - rMm * (Math.SQRT2 - 1)) < 1e-6, `45° peak must equal R*(sqrt(2)-1), got ${peak}`);

  const cfg = { arcCx: 250, arcCy: 170, sphereR: 72, cylLen: 120, noseR: 22, noseRadiusMm: rMm };
  const geom = buildSphereContourGeometry(cfg);
  assert.ok(geom.g40CrescentSvgPath.startsWith('M '), 'Crescent SVG path must be generated');

  // Verify step-free continuity across sphere->cylinder junction (t=0.65)
  const b40 = sampleSphereContourTool(cfg, 0.649, 'g40');
  const a40 = sampleSphereContourTool(cfg, 0.651, 'g40');
  assert.ok(Math.hypot(a40.ox - b40.ox, a40.oy - b40.oy) < 2.0, 'G40 must have zero stair-step jump');

  const b41 = sampleSphereContourTool(cfg, 0.649, 'comp-ok');
  const a41 = sampleSphereContourTool(cfg, 0.651, 'comp-ok');
  assert.ok(Math.hypot(a41.ox - b41.ox, a41.oy - b41.oy) < 2.0, 'G41 must have zero stair-step jump');

  // Verify contact angle smoothly rolls 0° -> 45° -> 90°
  const s0 = sampleSphereContourTool(cfg, 0, 'comp-ok');
  const s45 = sampleSphereContourTool(cfg, 0.325, 'comp-ok');
  const s90 = sampleSphereContourTool(cfg, 0.65, 'comp-ok');
  assert.ok(Math.abs(s0.contactAngleDeg - 0) < 1e-6);
  assert.ok(Math.abs(s45.contactAngleDeg - 45) < 1e-6);
  assert.ok(Math.abs(s90.contactAngleDeg - 90) < 1e-6);
  assert.equal(s45.errorNormalMm, 0);
});

test('vbmtGeometry guarantees exact ISO 35° rhombus, 93° lead angle, C1 tangent arc, and zero-penetration hitbox', () => {
  for (const r of [0.11, 12, 18]) {
    const g = buildVbmt35LocalGeometry(r, false);

    // 1. Exact radius & orthogonality at both tangent points T_front and T_back
    assert.ok(Math.abs(Math.hypot(g.tFront.x, g.tFront.y) - r) < 1e-9, 'T_front must lie on exact circle r');
    assert.ok(Math.abs(Math.hypot(g.tBack.x, g.tBack.y) - r) < 1e-9, 'T_back must lie on exact circle r');
    assert.ok(Math.abs(g.tFront.x * g.uFront.x + g.tFront.y * g.uFront.y) < 1e-9, 'Front flank must be tangent');
    assert.ok(Math.abs(g.tBack.x * g.uBack.x + g.tBack.y * g.uBack.y) < 1e-9, 'Back flank must be tangent');

    // 2. Exact 35.000° included angle between flanks
    const dot = g.uFront.x * g.uBack.x + g.uFront.y * g.uBack.y;
    const includedDeg = (Math.acos(dot) * 180) / Math.PI;
    assert.ok(Math.abs(includedDeg - 35) < 1e-6, `Expected 35° included angle, got ${includedDeg}`);

    // 3. Exact Point P intersection of vertical face tangent x=-r and horizontal cylinder tangent y=+r
    assert.equal(g.pointP.x, -r);
    assert.equal(g.pointP.y, r);
    assert.equal(g.touchFace.x, -r);
    assert.equal(g.touchDiam.y, r);

    // 4. Every vertex of insertContour AND holderContour must strictly clear vertical face (x >= -r) and cylinder (y <= +r)
    for (const pt of [...g.insertContour, ...g.holderContour]) {
      assert.ok(pt.x >= -r - 1e-6, `Tool penetrated vertical face: x=${pt.x} < -${r}`);
      assert.ok(pt.y <= r + 1e-6, `Tool penetrated horizontal cylinder: y=${pt.y} > +${r}`);
    }
  }

  // 5. Sweep the full insert+holder contour around a convex quarter-sphere in G41/G42 -> ZERO steel penetration!
  const cfg = { arcCx: 250, arcCy: 170, sphereR: 72, cylLen: 120, noseR: 15, noseRadiusMm: 0.2 };
  const vbmt = buildVbmt35LocalGeometry(cfg.noseR, false);
  for (let i = 0; i <= 36; i++) {
    const sample = sampleSphereContourTool(cfg, (i / 36) * 0.65, 'comp-ok');
    for (const lp of [...vbmt.insertContour, ...vbmt.holderContour]) {
      const wx = sample.ox + lp.x;
      const wy = sample.oy + lp.y;
      // Check against quarter-sphere steel region (wx >= arcCx && wy <= arcCy)
      if (wx >= cfg.arcCx && wy <= cfg.arcCy) {
        const dist = Math.hypot(wx - cfg.arcCx, wy - cfg.arcCy);
        assert.ok(
          dist >= cfg.sphereR - 1e-4,
          `VBMT/SVJBR penetrated sphere steel at step ${i}: dist=${dist.toFixed(4)} < sphereR=${cfg.sphereR}`
        );
      }
      // Check against cylinder top steel region (wx <= arcCx)
      if (wx <= cfg.arcCx) {
        assert.ok(
          wy <= cfg.arcCy - cfg.sphereR + 1e-4,
          `VBMT/SVJBR penetrated cylinder steel at step ${i}: wy=${wy.toFixed(4)} > cylY=${cfg.arcCy - cfg.sphereR}`
        );
      }
    }
  }

  // 6. Metric 3D scale (r = 0.11) must scale purely proportionally without 2D pixel floors
  const vbmt3D = buildVbmt35LocalGeometry(0.11, false, 6.8);
  const maxSpan3D = Math.max(...vbmt3D.insertContour.map((p) => Math.hypot(p.x, p.y)));
  assert.ok(maxSpan3D > 0.5 && maxSpan3D < 2.0, `Expected metric 3D insert span ~1.1, got ${maxSpan3D}`);
});

test('tipVector analyzes all FANUC T=0..8 codes accurately for Sowin Swiss (+Z left) and Classic (+Z right)', () => {
  // Sowin SZ-205E2: T=4 is exact 0.000; T=3 is mirrored Z (-2R); T=1 is boring (-2R in X); T=0 is (-R, -R); T=8 is (0 in X, -R in Z)
  const sw4 = analyzeTipCode(4, true, 0.2);
  assert.equal(sw4.isCorrect, true);
  assert.equal(sw4.errXMm, 0);
  assert.equal(sw4.errZMm, 0);

  const sw3 = analyzeTipCode(3, true, 0.2);
  assert.equal(sw3.isCorrect, false);
  assert.ok(Math.abs(sw3.errXMm) < 1e-9);
  assert.ok(Math.abs(sw3.errZMm - (-0.4)) < 1e-9);

  const sw1 = analyzeTipCode(1, true, 0.2);
  assert.ok(Math.abs(sw1.errXMm - (-0.4)) < 1e-9);
  assert.ok(Math.abs(sw1.errZMm) < 1e-9);

  const sw0 = analyzeTipCode(0, true, 0.2);
  assert.ok(Math.abs(sw0.errXMm - (-0.2)) < 1e-9);
  assert.ok(Math.abs(sw0.errZMm - (-0.2)) < 1e-9);

  const sw8 = analyzeTipCode(8, true, 0.2);
  assert.ok(Math.abs(sw8.errXMm) < 1e-9);
  assert.ok(Math.abs(sw8.errZMm - (-0.2)) < 1e-9);

  // Classic chuck lathe: T=3 is exact 0.000; T=4 is mirrored Z (-2R); T=2 is boring (-2R in X)
  const cl3 = analyzeTipCode(3, false, 0.2);
  assert.equal(cl3.isCorrect, true);
  const cl4 = analyzeTipCode(4, false, 0.2);
  assert.ok(Math.abs(cl4.errZMm - (-0.4)) < 1e-9);
  const cl2 = analyzeTipCode(2, false, 0.2);
  assert.ok(Math.abs(cl2.errXMm - (-0.4)) < 1e-9);
});

test('cutProfile carves steel progressively behind cutter on wrong T while leaving exact T untouched', async () => {
  const { buildActualCutProfile2D, buildActualCutLatheProfile3D } = await import('./cutProfile');

  // Exact T=4 (no gouge): actual radius equals nominal everywhere
  const clean = buildActualCutProfile2D({
    cylLeftX: 86,
    arcCx: 256,
    arcCy: 172,
    sphereR: 62,
    noseR: 12.6,
    actOx: 256 + 62 * Math.SQRT1_2 + 12.6 * Math.SQRT1_2,
    actOy: 172 - 62 * Math.SQRT1_2 - 12.6 * Math.SQRT1_2,
    actContactX: 256 + 62 * Math.SQRT1_2,
    shiftPxX: 0,
    shiftPxY: 0,
    progress: 0.325,
    isGouging: false,
  });
  assert.equal(clean.maxGougeDepthPx, 0);
  assert.equal(clean.gougedUpperSvgPath, null);

  // Wrong T=3 (mirror shift -2R in Z): physically shaves right nose of sphere and creates gouge overlay!
  const t3 = buildActualCutProfile2D({
    cylLeftX: 86,
    arcCx: 256,
    arcCy: 172,
    sphereR: 62,
    noseR: 12.6,
    actOx: 256 + 62 * Math.SQRT1_2 + 12.6 * Math.SQRT1_2 - 25.2,
    actOy: 172 - 62 * Math.SQRT1_2 - 12.6 * Math.SQRT1_2,
    actContactX: 256 + 62 * Math.SQRT1_2 - 25.2,
    shiftPxX: -25.2,
    shiftPxY: 0,
    progress: 0.325,
    isGouging: true,
  });
  assert.ok(t3.maxGougeDepthPx > 12, `Expected substantial gouge depth, got ${t3.maxGougeDepthPx}`);
  assert.ok(t3.gougedUpperSvgPath !== null);
  const pathPts = t3.gougedUpperSvgPath.replace(/^M\s+|\s+Z$/g, '').split(/\s+L\s+/);
  for (let i = 1; i < pathPts.length; i++) {
    assert.notEqual(pathPts[i], pathPts[i - 1], `Duplicate consecutive vertex at index ${i}: ${pathPts[i]}`);
  }
  assert.equal(t3.samples[t3.samples.length - 1].rActual, 0);

  // 3D lathe profile for Swiss T=3 remains closed at both ends and carves right nose shorter than +1.0
  const latheSwissT3 = buildActualCutLatheProfile3D({
    sphereR: 0.56,
    noseR: 0.11,
    isSwiss: true,
    canonOx: 0.44 + 0.56 * Math.SQRT1_2 + 0.11 * Math.SQRT1_2 - 0.22,
    canonOy: 0.56 * Math.SQRT1_2 + 0.11 * Math.SQRT1_2,
    canonContactX: 0.44 + 0.56 * Math.SQRT1_2 - 0.22,
    canonShiftX: -0.22,
    canonShiftY: 0,
    progress: 0.35,
    isGouging: true,
  });
  assert.equal(latheSwissT3[0].r, 0);
  assert.equal(latheSwissT3[latheSwissT3.length - 1].r, 0);
  const maxU = Math.max(...latheSwissT3.map((p) => p.u));
  assert.ok(maxU < 0.95, `Expected shaved right nose u < 0.95, got ${maxU}`);
});

test('progressive G40 undercut and falling-cone steel carving grow strictly behind cutter', async () => {
  const { buildProgressiveSphereG40CrescentSvgPath } = await import('./spherePath');
  const { buildProgressiveRisingG40UncutSvgPath } = await import('./contourPath');
  const { buildFallingCutProfile2D } = await import('./fallingConePath');
  const { buildConeCut3D } = await import('./cutProfile');

  // 1. Progressive sphere G40 crescent: empty at start, closed path once cutter sweeps sphere
  const sphereCfg = { arcCx: 256, arcCy: 172, sphereR: 62, cylLen: 158, noseR: 14, noseRadiusMm: 0.2 };
  assert.equal(buildProgressiveSphereG40CrescentSvgPath(sphereCfg, 0), '');
  const midCrescent = buildProgressiveSphereG40CrescentSvgPath(sphereCfg, 0.5);
  assert.ok(midCrescent.startsWith('M ') && midCrescent.endsWith('Z'));

  // 2. Progressive rising cone G40 uncut wedge: empty on flat cylinder, non-empty on cone
  const risingCfg = { cylX0: 76, cylX1: 238, cylY: 196, coneLen: 204, angleDeg: 22.5, radiusPx: 26 };
  assert.equal(buildProgressiveRisingG40UncutSvgPath(risingCfg, 0.1), '');
  const midRising = buildProgressiveRisingG40UncutSvgPath(risingCfg, 0.8);
  assert.ok(midRising.startsWith('M ') && midRising.endsWith('Z'));

  // 3. Falling cone 2D real carving: zero gouge with comp or at start; real gouge under G40 on slope
  const fallingCfg = { cylX0: 76, cylX1: 238, cylY: 120, coneLen: 196, angleDeg: 22.5, radiusPx: 26 };
  const fComp = buildFallingCutProfile2D(fallingCfg, 0.85, true);
  assert.equal(fComp.maxGougeDepthPx, 0);
  assert.equal(fComp.gougedSvgPath, null);

  const fG40Start = buildFallingCutProfile2D(fallingCfg, 0.1, false);
  assert.equal(fG40Start.maxGougeDepthPx, 0);

  const fG40Mid = buildFallingCutProfile2D(fallingCfg, 0.85, false);
  assert.ok(fG40Mid.maxGougeDepthPx > 8, `Expected falling G40 gouge > 8px, got ${fG40Mid.maxGougeDepthPx}`);
  assert.ok(fG40Mid.gougedSvgPath !== null && fG40Mid.gougedSvgPath.startsWith('M ') && fG40Mid.gougedSvgPath.endsWith('Z'));

  // 4. 3D Cone cut profiles (rising & falling): falling G40 carves actual shaft radius below nominal
  const c3dFallingG40 = buildConeCut3D({
    profileMode: 'falling',
    angleDeg: 22.5,
    noseR: 0.11,
    progress: 0.82,
    compEnabled: false,
  });
  assert.ok(c3dFallingG40.errorShellProfile.length > 4, 'Falling G40 3D must produce gouge shell');
  const minActualMid = Math.min(...c3dFallingG40.actualShaftProfile.filter((p) => p.u > -0.2 && p.u < 0.1).map((p) => p.r));
  const minNomMid = Math.min(...c3dFallingG40.nominalShaftProfile.filter((p) => p.u > -0.2 && p.u < 0.1).map((p) => p.r));
  assert.ok(minActualMid < minNomMid - 0.01, `Expected 3D falling shaft carved below nominal (${minActualMid} vs ${minNomMid})`);

  const c3dFallingComp = buildConeCut3D({
    profileMode: 'falling',
    angleDeg: 22.5,
    noseR: 0.11,
    progress: 0.82,
    compEnabled: true,
  });
  assert.equal(c3dFallingComp.errorShellProfile.length, 0);
});

test('FANUC T=1 and T=2 coordinate signs match B-64694RU-1 Fig. 5.2.2(a)', async () => {
  const { TOOL_TIP_VECTORS } = await import('./kinematics');
  const t1 = TOOL_TIP_VECTORS.find((v) => v.tipNumber === 1);
  const t2 = TOOL_TIP_VECTORS.find((v) => v.tipNumber === 2);
  assert.deepEqual({ dx: t1?.dx, dz: t1?.dz }, { dx: 1, dz: 1 });
  assert.deepEqual({ dx: t2?.dx, dz: t2?.dz }, { dx: 1, dz: -1 });
});




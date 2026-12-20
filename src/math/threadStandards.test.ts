import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMetricThread,
  calcTrapezoidalGeometry,
  calcWhitworthConstants,
  roundToR40Microns,
} from './threadStandards.ts';

test('R40 rounding matches ISO 965-1 preferred series steps', () => {
  assert.equal(roundToR40Microns(176.85), 180);
  assert.equal(roundToR40Microns(206.1), 212);
  assert.equal(roundToR40Microns(233.3), 236);
  assert.equal(roundToR40Microns(230), 236);
  assert.equal(roundToR40Microns(268.9), 265);
  assert.equal(roundToR40Microns(305.5), 300);
});

test('ISO 965-1 M6x1 (6g / 6H) matches official standard tables to ±0.001 mm', () => {
  const m6 = calculateMetricThread(6, 1.0, '6g', '6H');
  assert.equal(m6.extMajor.max, 5.974);
  assert.equal(m6.extMajor.min, 5.794);
  assert.equal(m6.extPitch.max, 5.324);
  assert.equal(m6.extMinorRounded.max, 4.747);

  assert.equal(m6.intPitch.min, 5.35);
  assert.equal(m6.intPitch.max, 5.5);
  assert.equal(m6.intMinor.min, 4.917);
  assert.equal(m6.intMinor.max, 5.153);
  assert.ok(m6.tapDrillCutMm >= m6.intMinor.min && m6.tapDrillCutMm <= m6.intMinor.max);
  assert.ok(m6.tapDrillFormMm > m6.tapDrillCutMm);
});

test('ISO 965-1 M8x1.25 and M10x1.5 (6g / 6H) match official standard tables', () => {
  const m8 = calculateMetricThread(8, 1.25, '6g', '6H');
  assert.equal(m8.extMajor.max, 7.972);
  assert.equal(m8.extMajor.min, 7.76);
  assert.equal(m8.intPitch.min, 7.188);
  assert.equal(m8.intPitch.max, 7.348);
  assert.equal(m8.intMinor.min, 6.647);
  assert.equal(m8.intMinor.max, 6.912);

  const m10 = calculateMetricThread(10, 1.5, '6g', '6H');
  assert.equal(m10.extMajor.max, 9.968);
  assert.equal(m10.extMajor.min, 9.732);
  assert.equal(m10.intPitch.min, 9.026);
  assert.equal(m10.intPitch.max, 9.206);
  assert.equal(m10.intMinor.min, 8.376);
  assert.equal(m10.intMinor.max, 8.676);
});

test('Tolerance classes 6h, 4h, 6e, 8g, 5H, 6G preserve strict ordering & clearance invariants', () => {
  const t6h = calculateMetricThread(10, 1.5, '6h', '6H');
  const t4h = calculateMetricThread(10, 1.5, '4h', '5H');
  const t6g = calculateMetricThread(10, 1.5, '6g', '6H');
  const t6e = calculateMetricThread(10, 1.5, '6e', '6G');
  const t8g = calculateMetricThread(10, 1.5, '8g', '7H');

  // 6h and 4h have zero fundamental deviation (es = 0)
  assert.equal(t6h.extMajor.max, 10.0);
  assert.equal(t4h.extMajor.max, 10.0);
  // 4h is strictly tighter than 6h, which is tighter than 8g
  assert.ok(t4h.extPitch.tolUm < t6h.extPitch.tolUm);
  assert.ok(t6h.extPitch.tolUm < t8g.extPitch.tolUm);
  // 6e has larger clearance than 6g, and 6G shifts internal thread positive (EI > 0)
  assert.ok(t6e.extMajor.max < t6g.extMajor.max);
  assert.ok(t6e.intMinor.min > t6g.intMinor.min);
  // Rounded root minor d3 is always smaller than flat root minor d1
  assert.ok(t6g.extMinorRounded.nom < t6g.extMinorFlat.nom);
  // 3-wire measurement M is strictly larger than pitch diameter d2
  assert.ok(t6g.threeWireOverMaxMm > t6g.extPitch.max);
});

test('Whitworth G (55°) and Trapezoidal Tr (30°) constants match ISO 228-1 and ISO 2901', () => {
  const gHalf = calcWhitworthConstants(14);
  assert.equal(gHalf.P, 1.814);
  assert.equal(gHalf.h, 1.162);
  assert.equal(gHalf.r, 0.249);

  const tr20 = calcTrapezoidalGeometry(20, 4);
  assert.equal(tr20.ac, 0.25);
  assert.equal(tr20.d2, 18);
  assert.equal(tr20.D1, 16);
  assert.equal(tr20.d3, 15.5);
  assert.equal(tr20.D4, 20.5);
});

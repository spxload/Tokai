import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCncContext } from '../contextResolver';
import { buildRadiusInteractiveLesson } from './buildRadiusLesson';

test('Classic lathe lesson has zero Swiss/Sowin leakage, top-to-bottom structure, and clean PWE separation', () => {
  const ctx = resolveCncContext('fanuc-0i-tf-plus', 'standard-chuck-lathe');
  const lesson = buildRadiusInteractiveLesson(ctx);

  assert.equal(lesson.steps.length, 7);
  assert.equal(ctx.machine.kindLabel, 'Классический токарный станок');
  assert.equal(ctx.machine.oemLabel, 'Базовая схема FANUC');
  assert.ok(!ctx.machine.shortName.includes('+Z→'), 'Awkward (+Z→) label must not appear');

  const fullText = JSON.stringify(lesson);

  // Zero Swiss/Sowin leakage
  assert.equal(/Sowin|SZ-205|продольн|люнет|T0404/i.test(fullText), false, 'Classic lathe lesson leaked Swiss terms!');
  // Bogus parameter 5008#4 OFS must be completely gone
  assert.equal(/5008#4\s*OFS/i.test(fullText), false, 'Bogus 5008#4 OFS must not exist!');

  // 100% Zero-Loss: key PWE parameters exist in setter drawers
  assert.ok(fullText.includes('5009#5'), 'Must preserve 5009#5 TIP in setter drawer');
  assert.ok(fullText.includes('5003#0'), 'Must preserve 5003#0 SUP in setter drawer');
  assert.ok(fullText.includes('5008#3'), 'Must preserve 5008#3 CNV in setter drawer');
  assert.ok(fullText.includes('5010'), 'Must preserve 5010 in setter drawer');
  assert.ok(fullText.includes('19625'), 'Must preserve 19625 in setter drawer');

  // Main operator intro (whyItMatters + summaryCards + compareStrip) must stay structured & clean of raw PWE bit codes
  for (const step of lesson.steps) {
    assert.ok(step.whyItMatters.length >= 1, `Step ${step.stepNumber} must have lead explanation BEFORE stage`);
    assert.equal(step.summaryCards.length, 3, `Step ${step.stepNumber} must have 3 structured summaryCards`);
    assert.ok(step.compareStrip.leftMetric && step.compareStrip.rightMetric, `Step ${step.stepNumber} must have compareStrip`);
    assert.ok(step.tryPrompt.length > 10, `Step ${step.stepNumber} must have tryPrompt above stage`);
    assert.ok(step.manualDetails.whenToOpen.length > 10, `Step ${step.stepNumber} must explain when to open PWE drawer`);
    const introText = [
      ...step.whyItMatters,
      ...step.summaryCards.map((c) => `${c.label} ${c.headline} ${c.detail}`),
      step.compareStrip.leftNote,
      step.compareStrip.rightNote,
    ].join(' ');
    assert.equal(
      /5009#5|5003#0|5008#3|19607|19625/.test(introText),
      false,
      `Step ${step.stepNumber} main cards leaked raw PWE parameter codes!`
    );
    for (const ex of step.examples) {
      assert.ok(ex.visualId, `Example ${ex.id} must have a visualId`);
    }
  }

  assert.ok(fullText.includes('G42'), 'Classic lathe must use G42');
  assert.ok(fullText.includes('T = 3'), 'Classic lathe must use T = 3');
  assert.ok(fullText.includes('R0.2'), 'Classic lathe small-part demo must use R0.20');
  assert.ok(fullText.includes('Ø8'), 'Classic lathe small-part demo must be within Ø1-10mm');
  assert.ok(fullText.includes('0.1327'), 'Must compute exact ΔX = 0.1327 mm for R0.20 on 22.5° cone');
  // Step 7 must activate G42 in air BEFORE Z0 (Z0.2)
  assert.ok(fullText.includes('Z0.2'), 'Classic Step 7 must complete startup block in air before Z0');
});

test('Sowin SZ-205E2 lesson adapts all copy, G-code, air lead-in Z-0.2, and quizzes to Swiss +Z left', () => {
  const ctx = resolveCncContext('fanuc-0i-tf-plus', 'sowin-sz-205e2');
  const lesson = buildRadiusInteractiveLesson(ctx);

  const fullText = JSON.stringify(lesson);
  assert.ok(fullText.includes('Sowin SZ-205E2'));
  assert.ok(fullText.includes('G41'));
  assert.ok(fullText.includes('T = 4'));
  assert.ok(fullText.includes('0.0332'), 'Must compute exact ΔX = 0.0332 mm for R0.05 on 22.5° cone');
  assert.ok(fullText.includes('Z-0.2'), 'Swiss Step 7 must complete startup block in air before Z0 (Z-0.2)');
  assert.equal(/T0101|Ø8\.0|Z-6\.656/i.test(fullText), false, 'Swiss lesson leaked classic lathe numbers!');
});

test('Controller revision notes adapt dynamically between 0i-TF Plus, 0i-TF, and 0i-TD', () => {
  const plusLesson = buildRadiusInteractiveLesson(resolveCncContext('fanuc-0i-tf-plus', 'sowin-sz-205e2'));
  const tfLesson = buildRadiusInteractiveLesson(resolveCncContext('fanuc-0i-tf', 'sowin-sz-205e2'));
  const tdLesson = buildRadiusInteractiveLesson(resolveCncContext('fanuc-0i-td', 'sowin-sz-205e2'));

  assert.ok(plusLesson.steps[0].manualDetails.controllerNote.includes('B-64694RU-1/01'));
  assert.ok(tfLesson.steps[0].manualDetails.controllerNote.includes('B-64610EN/01'));
  assert.ok(tdLesson.steps[0].manualDetails.controllerNote.includes('0i-TD'));
});

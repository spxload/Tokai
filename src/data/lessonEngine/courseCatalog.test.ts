import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCncContext } from '../contextResolver';
import { buildInteractiveCourseCatalog, getInteractiveLessonById } from './courseCatalog';

test('Course catalog is ordered logically: 01 Machine Intro -> 02 Radius Comp -> 03 Direct Programming', () => {
  const ctx = resolveCncContext('fanuc-0i-tf-plus', 'sowin-sz-205e2');
  const catalog = buildInteractiveCourseCatalog(ctx);

  assert.equal(catalog.length, 3);
  assert.deepEqual(
    catalog.map((l) => [l.orderNumber, l.id]),
    [
      ['01', 'lesson-01-kinematics'],
      ['02', 'interactive-radius-comp'],
      ['03', 'lesson-03-direct-prog'],
    ]
  );
  assert.equal(catalog[0].steps.length, 4);
  assert.equal(catalog[1].steps.length, 7);
  assert.equal(catalog[2].steps.length, 4);
});

test('Lesson 01 (Kinematics) preserves 100% of verified FANUC manual details and quotes', () => {
  const ctx = resolveCncContext('fanuc-0i-tf-plus', 'sowin-sz-205e2');
  const lesson = getInteractiveLessonById(ctx, 'lesson-01-kinematics');
  const full = JSON.stringify(lesson);

  // Key formulas, params, citations, quote
  assert.ok(full.includes('OFR = OFGR + OFWR'), 'Must include OFR = OFGR + OFWR formula');
  assert.ok(full.includes('5009#5'), 'Must include 5009#5 TIP');
  assert.ok(full.includes('5002#7'), 'Must include 5002#7 WNP');
  assert.ok(full.includes('8136#6'), 'Must include 8136#6 NGW');
  assert.ok(full.includes('8136#7'), 'Must include 8136#7 NCR');
  assert.ok(full.includes('рис. 5.2.2 (a)'), 'Must cite Fig. 5.2.2 (a)');
  assert.ok(full.includes('рис. 5.2.4 (g)'), 'Must cite Fig. 5.2.4 (g)');
  assert.ok(full.includes('T0111') && full.includes('T0112'), 'Must include two-edge T0111/T0112');
  assert.ok(
    full.includes('вектор в конечной точке блока рассчитывается с использованием величины коррекции'),
    'Must preserve verbatim FANUC p. 157 quote'
  );
  assert.ok(full.includes('G71'), 'Must state G71 restriction for two-edge switch');

  // Verify classic lathe has no Sowin leakage
  const classicCtx = resolveCncContext('fanuc-0i-tf-plus', 'standard-chuck-lathe');
  const classicLesson = getInteractiveLessonById(classicCtx, 'lesson-01-kinematics');
  const classicStep4 = JSON.stringify(classicLesson.steps[3]);
  assert.equal(/Sowin/i.test(classicStep4), false, 'Classic Lesson 01 Step 4 must not leak Sowin note');
});

test('Lesson 03 (Direct Programming) preserves all 8 formats, CRD/CCR bits, PS0050-PS0055, and honest burr tag', () => {
  const ctx = resolveCncContext('fanuc-0i-tf-plus', 'sowin-sz-205e2');
  const lesson = getInteractiveLessonById(ctx, 'lesson-03-direct-prog');
  const full = JSON.stringify(lesson);

  assert.ok(full.includes('3453#0'), 'Must include 3453#0 CRD');
  assert.ok(full.includes('SETTING'), 'Must note CRD is toggleable in SETTING without PWE');
  assert.ok(full.includes('3405#4'), 'Must include 3405#4 CCR');
  assert.ok(full.includes('3405#5'), 'Must include 3405#5 DDP');
  assert.ok(full.includes('8134#2') && full.includes('8137#2'), 'Must include option bits 8134#2 and 8137#2');
  assert.ok(full.includes('1031'), 'Must include parameter 1031');
  assert.ok(full.includes('19607#2'), 'Must include 19607#2 CCC');
  assert.ok(full.includes('3.4688'), 'Must compute exact Z2 = 3.4688 mm for Sowin Format 2');

  for (const alarm of ['PS0050', 'PS0051', 'PS0052', 'PS0053', 'PS0054', 'PS0055', 'PS0041']) {
    assert.ok(full.includes(alarm), `Must include alarm ${alarm}`);
  }

  // Burr step must explicitly be marked shop-technology outside FANUC PDFs
  const burrStep = lesson.steps[2];
  assert.equal(burrStep.sourceBadge, 'shop-technology');
  assert.ok(JSON.stringify(burrStep).includes('вне документации FANUC'));

  // All 8 formats of Table 4.9(a) must exist in Step 2 manual table
  const formatsTable = lesson.steps[1].manualDetails.tables?.[0];
  assert.ok(formatsTable, 'Step 2 must include Table 4.9(a)');
  assert.equal(formatsTable.rows.length, 8, 'Table 4.9(a) must list all 8 formats');
});

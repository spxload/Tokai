import type { ResolvedContext } from '../../types/cnc';
import type { InteractiveLesson, LessonId } from './types';
import { buildKinematicsInteractiveLesson } from './buildKinematicsLesson';
import { buildRadiusInteractiveLesson } from './buildRadiusLesson';
import { buildDirectProgInteractiveLesson } from './buildDirectProgLesson';

export interface CourseRoadmapCard {
  num: string;
  block: string;
  title: string;
  desc: string;
  statusLabel: string;
  verifiedDataReady: boolean;
}

/**
 * Builds the logically ordered list of open interactive lessons:
 *  01 — Machine kinematics, +X/+Z axes, Swiss mirror, OFFSET (OFR=OFGR+OFWR), 8 tips, two edges
 *  02 — Tool nose radius compensation (G41 / G42 / G40)
 *  03 — Chamfering, corner R & direct drawing dimension programming (,A, ,C, ,R)
 */
export function buildInteractiveCourseCatalog(ctx: ResolvedContext): InteractiveLesson[] {
  return [
    buildKinematicsInteractiveLesson(ctx),
    buildRadiusInteractiveLesson(ctx),
    buildDirectProgInteractiveLesson(ctx),
  ];
}

export function getInteractiveLessonById(
  ctx: ResolvedContext,
  lessonId: LessonId
): InteractiveLesson {
  const catalog = buildInteractiveCourseCatalog(ctx);
  return catalog.find((l) => l.id === lessonId) ?? catalog[0];
}

export const COURSE_ROADMAP_NEXT: CourseRoadmapCard[] = [
  {
    num: '04',
    block: 'Блок III · Циклы',
    title: 'Черновые и чистовые циклы (G70–G73)',
    desc: 'G71 Типы I/II (W0 в кадре ns), модальность 5132–5137, допуск 5145, запреты в P…Q и опасная ловушка 5106#2 NT1=1.',
    statusLabel: 'PDF сверен · следующий урок',
    verifiedDataReady: true,
  },
  {
    num: '05',
    block: 'Блок III · Режимы',
    title: 'Постоянная скорость резания (G96/G97) и потолок G50 S',
    desc: 'Формула n = 1000·V/(πD), упор в потолок на Ø1–6 мм, правило M03/M04, проверка в MDI и параметры 8133#0, 3770, 3772.',
    statusLabel: 'PDF сверен · в очереди',
    verifiedDataReady: true,
  },
  {
    num: '06',
    block: 'Блок IV · Практика',
    title: 'Сквозной разбор готовой программы детали (TOREC + KONTUR)',
    desc: 'Сборка всех правил на реальной детали Ø2.25 → конус 45° → Ø2.98 с 14-шаговым чек-листом перед пуском.',
    statusLabel: 'PDF сверен · в очереди',
    verifiedDataReady: true,
  },
  {
    num: '07',
    block: 'Блок I · Ожидает PDF',
    title: 'Базовые ходы G00–G03 (I/K, R), X/Z vs U/W и системы координат G50 / G54–G59',
    desc: 'Модуль не заполняется «из головы» — будет собран после постраничной вычитки соответствующих глав B-64694RU-1/01.',
    statusLabel: 'Ожидает вычитки PDF',
    verifiedDataReady: false,
  },
  {
    num: '08',
    block: 'Блок III–IV · Ожидает PDF',
    title: 'Канавки G74/G75, сверление G83, резьба G32/G92/G76 и макросы B',
    desc: 'Точные форматы и параметры 5130–5143 переносятся строго после проверки первоисточника PDF.',
    statusLabel: 'Ожидает вычитки PDF',
    verifiedDataReady: false,
  },
];

import type { LessonModule } from '../../types/cnc';
import { MODULE_01_KINEMATICS } from './module01Kinematics';
import { MODULE_04_RADIUS_COMP } from './module04RadiusComp';
import { MODULE_05_DIRECT_PROG } from './module05DirectProg';
import { MODULE_06_CYCLES } from './module06Cycles';
import { MODULE_07_CSS } from './module07Css';
import { MODULE_12_FULL_PART } from './module12FullPart';
import { ROADMAP_STAGE2_MODULES } from './roadmapModules';

const [m02, m03, m08, m09, m10, m11] = ROADMAP_STAGE2_MODULES;

export const ALL_MODULES: LessonModule[] = [
  MODULE_01_KINEMATICS,
  m02,
  m03,
  MODULE_04_RADIUS_COMP,
  MODULE_05_DIRECT_PROG,
  MODULE_06_CYCLES,
  MODULE_07_CSS,
  m08,
  m09,
  m10,
  m11,
  MODULE_12_FULL_PART,
];

export const STAGE1_INTERACTIVE_MODULES: LessonModule[] = ALL_MODULES.filter(
  (m) => m.status === 'complete'
);

export function getModuleById(id: string): LessonModule {
  return ALL_MODULES.find((m) => m.id === id) ?? MODULE_04_RADIUS_COMP;
}

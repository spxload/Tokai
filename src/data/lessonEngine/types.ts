import type { ManualCitation } from '../../types/cnc';

export type StageType =
  | 'orientation'
  | 'undercut'
  | 'g41-rule'
  | 'startup'
  | 'look-ahead'
  | 'collision'
  | 'program-play'
  | 'axes-mirror'
  | 'offset-table'
  | 'eight-tips'
  | 'two-edges'
  | 'direct-two-funcs'
  | 'direct-formats'
  | 'direct-burr'
  | 'direct-alarms';

export type ExampleVisualId =
  | 'tip-g40-ok'
  | 'tip-normal'
  | 'tip-zero-error'
  | 'undercut-cyl'
  | 'undercut-cone'
  | 'undercut-overcut'
  | 'g41-outer'
  | 'g41-inner'
  | 'g41-neg-r'
  | 'startup-air'
  | 'startup-on-part'
  | 'startup-arc-alarm'
  | 'lookahead-crash'
  | 'lookahead-safe'
  | 'collision-groove'
  | 'collision-microstep'
  | 'collision-cnv-danger'
  | 'prog-clean-air'
  | 'prog-g40-wall'
  | 'kinematics-generic'
  | 'direct-generic';

export interface StagePreset {
  /** Unique token incremented on click so re-applying the same preset always triggers */
  nonce?: number;
  tip?: number;
  touchStep?: 'face' | 'diam' | 'pointP';
  orientationMode?: 'g40' | 'comp-ok' | 'comp-t0';
  undercutMode?: 'rising' | 'falling';
  compActive?: boolean;
  angleDeg?: number;
  radiusMm?: number;
  progress?: number;
  isInner?: boolean;
  isFrontTurret?: boolean;
  negativeR?: boolean;
  safeMode?: boolean;
  startupStyle?: 'direct' | 'detour';
  param19625?: number;
  nonMotionCount?: number;
  collisionScenario?: 'groove' | 'microstep';
  filterMicro?: boolean;
  protectionOff?: boolean;
  programStepIdx?: number;
  /** Lesson 1 & 3 interactive preset controls */
  zDir?: 1 | -1;
  crossedCenter?: boolean;
  tipParamOn?: boolean;
  wnpWearSource?: boolean;
  ofgrMm?: number;
  ofwrMm?: number;
  edgeSwitchMode?: 'in-motion' | 'standalone' | 'in-g71';
  directBitVariant?: 'A' | 'B' | 'off';
  directFormatNum?: number;
  burrSequence?: 'bad-cyl-first' | 'good-chamfer-first';
  cccRoundCorner?: boolean;
  strokeMm?: number;
  chamferMm?: number;
  innerCornerCheck?: boolean;
}

export interface StepSummaryCard {
  label: string;
  headline: string;
  detail: string;
  metric?: string;
  tone: 'neutral' | 'good' | 'warn';
}

export interface StepCompareStrip {
  leftLabel: string;
  leftMetric: string;
  leftNote: string;
  leftTone: 'neutral' | 'warn';
  rightLabel: string;
  rightMetric: string;
  rightNote: string;
  rightTone: 'good' | 'neutral';
}

export interface ComparisonCardRow {
  param: string;
  left: string;
  right: string;
  leftTone?: 'neutral' | 'warn';
  rightTone?: 'good' | 'neutral';
}

export interface ComparisonCardSpec {
  title: string;
  leftHeader: string;
  rightHeader: string;
  rows: ComparisonCardRow[];
}

export interface ShopExample {
  id: string;
  label: string;
  visualId: ExampleVisualId;
  situation: string;
  code?: string;
  takeaway: string;
  kind: 'good' | 'bad' | 'compare';
  stagePreset?: StagePreset;
}

export interface StepQuizOption {
  id: string;
  label: string;
}

export interface StepQuiz {
  id: string;
  question: string;
  hint?: string;
  options: StepQuizOption[];
  correctId: string;
  correctFeedback: string;
  wrongFeedback: string;
}

export interface ManualDetailTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface SetterParameter {
  id: string;
  meaning: string;
  /** Plain-language guidance on when a setter should actually change this PWE parameter */
  whenToTouch?: string;
  /** Whether modifying it requires PWE=1 (write-protected) */
  pweProtected?: boolean;
}

export interface ManualQuote {
  text: string;
  source: string;
}

export interface ManualDetails {
  summary: string;
  whenToOpen: string;
  controllerNote: string;
  parameters: SetterParameter[];
  alarms?: { code: string; meaning: string }[];
  tables?: ManualDetailTable[];
  quote?: ManualQuote;
  citations: ManualCitation[];
}

export interface LessonStep {
  id: string;
  stepNumber: number;
  kicker: string;
  title: string;
  /** Explicit tag when a step covers shop technology outside official FANUC PDFs */
  sourceBadge?: 'fanuc-manual' | 'shop-technology';
  /** Optional custom 4-row comparison table docked in the right cockpit column */
  comparisonCard?: ComparisonCardSpec;
  /** Short 1-line lead summary shown directly under the step title */
  whyItMatters: string[];
  /** Structured 3-column scannable grid replacing prose walls */
  summaryCards: StepSummaryCard[];
  /** Side-by-side 2-column metric comparison strip */
  compareStrip: StepCompareStrip;
  /** Concise 1-line guide shown right ABOVE the stage so the user never clicks blind */
  tryPrompt: string;
  stageType: StageType;
  /** Crisp rule shown directly below the stage */
  keyInsight: string;
  examples: ShopExample[];
  quiz: StepQuiz;
  manualDetails: ManualDetails;
}

export type LessonId =
  | 'lesson-01-kinematics'
  | 'interactive-radius-comp'
  | 'lesson-03-direct-prog';

export interface InteractiveLesson {
  id: LessonId;
  orderNumber: string;
  blockLabel: string;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  machineSummary: string;
  controllerSummary: string;
  manualSourceLabel: string;
  steps: LessonStep[];
}


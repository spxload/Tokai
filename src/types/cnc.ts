export type ControllerId = 'fanuc-0i-tf-plus' | 'fanuc-0i-tf' | 'fanuc-0i-td';
export type MachineId = 'sowin-sz-205e2' | 'standard-chuck-lathe';
export type ManualId = 'B-64694RU-1/01' | 'B-64694RU/01' | 'B-64700RU/01';
export type AppView = 'map' | 'lesson' | 'reference' | 'checklist';
export type CoverageStatus = 'complete' | 'partial' | 'awaiting-pdf';

export interface ManualCitation {
  manualId: ManualId;
  section?: string;
  figureOrTable?: string;
  printedPage: string;
  /** Offset applied to printedPage for active controller if exact offset is confirmed */
  note?: string;
}

export interface ControllerManualMeta {
  id: ManualId;
  title: string;
  pdfOffset: number | null;
  verifiedInStage1: boolean;
}

export interface ControllerRevision {
  id: ControllerId;
  familyId: 'fanuc-0i-lathe';
  name: string;
  shortName: string;
  summary: string;
  manuals: Record<ManualId, ControllerManualMeta>;
  revisionNotes: string[];
  parameterDeltas: Record<string, string>;
}

export interface MachineOemOverride {
  target: string;
  fanucDefault: string;
  machineBehavior: string;
  sourceNote: string;
}

export interface MachineDemoParams {
  workpieceKind: string;
  clampLabel: string;
  clampSide: 'left' | 'right';
  zPlusWord: 'влево' | 'вправо';
  cutDirectionLabel: string;
  cutDirectionSign: '+Z' | '−Z';
  oppositeComp: 'G41' | 'G42';
  toolCode: string;
  stockDiameterMm: number;
  smallDiameterMm: number;
  largeDiameterMm: number;
  safeApproachZ: string;
  faceZ: string;
  cylEndZ: string;
  coneEndZ: string;
  partEndZ: string;
  finishFeed: string;
  spindleSetup: string;
  chamferSize: string;
}

export type MachineKind = 'swiss-lathe' | 'chuck-lathe';

export interface MachineProfile {
  id: MachineId;
  machineKind: MachineKind;
  /** General machine category (e.g. "Автомат продольного точения" or "Классический токарный станок") */
  kindLabel: string;
  /** Specific OEM model or base FANUC standard profile */
  oemLabel: string;
  name: string;
  shortName: string;
  typeLabel: string;
  /** +1 means +Z points right (classic chuck lathe), -1 means +Z points left (Swiss lathe) */
  zAxisDirection: 1 | -1;
  cuttingDirectionZ: 1 | -1;
  primaryTipNumber: number;
  mirrorTipNumber: number;
  outerContourComp: 'G41' | 'G42';
  insertWidthMm: number;
  defaultNoseRadiusMm: number;
  directProgCommaSyntax: boolean;
  maxSpindleRpm: number;
  description: string;
  demo: MachineDemoParams;
  oemOverrides: MachineOemOverride[];
}

export interface ResolvedContext {
  controller: ControllerRevision;
  machine: MachineProfile;
  formatCitation: (citation: ManualCitation) => string;
}

export interface ParameterDef {
  id: string;
  number: string;
  bit?: string;
  symbol?: string;
  category: 'radius-comp' | 'chamfer-direct' | 'cycles' | 'css';
  title: string;
  value0?: string;
  value1?: string;
  numericMeaning?: string;
  oemOrPracticalNote?: string;
  oemAutoConfigured?: boolean;
  citation: ManualCitation;
}

export interface BitSetPreset {
  id: string;
  group: 'collision' | 'chamfer-vs-direct' | 'cycle-comp' | 'startup-type';
  title: string;
  subtitle?: string;
  warning?: boolean;
  bits: Record<string, string>;
  behavior: string;
  tradeoff: string;
}

export interface AlarmDef {
  code: string;
  category: 'radius-comp' | 'chamfer-direct' | 'cycles';
  cause: string;
  action: string;
  citation: ManualCitation;
}

export interface CodeExample {
  title: string;
  kind: 'good' | 'bad' | 'neutral';
  code: string;
  explanation?: string;
}

export interface LessonTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface LessonSubsection {
  id: string;
  code: string;
  title: string;
  summary: string;
  paragraphs: string[];
  quote?: { text: string; source: string };
  sourceTag?: 'manual' | 'technology' | 'unverified';
  bullets?: string[];
  tables?: LessonTable[];
  codeExamples?: CodeExample[];
  relatedParamIds?: string[];
  relatedAlarmCodes?: string[];
  citations?: ManualCitation[];
}

export interface ExerciseItem {
  id: string;
  prompt: string;
  codeLines?: string[];
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
  alarmCode?: string;
  citation?: ManualCitation;
}

export type SimulatorId =
  | 'kinematics'
  | 'radius-comp'
  | 'direct-prog'
  | 'cycles-g71'
  | 'css-g96'
  | 'full-part';

export interface LessonModule {
  id: string;
  number: string;
  block: 'I' | 'II' | 'III' | 'IV';
  blockTitle: string;
  title: string;
  shortTitle: string;
  status: CoverageStatus;
  stageLabel: string;
  manualsCovered: ManualId[];
  sourceSectionsLabel: string;
  summary: string;
  simulatorId?: SimulatorId;
  subsections: LessonSubsection[];
  exercises: ExerciseItem[];
}

export interface ChecklistStep {
  step: number;
  parameter: string;
  expectedValue: string;
  ifDifferent: string;
  relatedParamIds?: string[];
}

export interface PageMapEntry {
  manualId: ManualId;
  topic: string;
  sectionOrFigure?: string;
  printedPage: string;
  pdfPage: string;
}

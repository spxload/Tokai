/**
 * Standard thread catalogs:
 *  - Metric ISO 261 / GOST 24705 (M1 .. M64, coarse + fine pitches)
 *  - Cylindrical Pipe G (ISO 228-1 / GOST 6357, 55°)
 *  - Trapezoidal Tr (ISO 2901 / GOST 24737, 30°)
 *  - Unified Inch UNC / UNF (ASME B1.1, 60°)
 *  - Taper Pipe R/Rc (GOST 6211, 55°, 1:16) & NPT (ASME B1.20.1, 60°, 1:16)
 *  - Profile constants & formulas sheet
 */

export interface MetricCatalogEntry {
  d: number;
  coarsePitch: number;
  finePitches: number[];
  swissCommon?: boolean;
}

export const METRIC_THREAD_CATALOG: MetricCatalogEntry[] = [
  { d: 1, coarsePitch: 0.25, finePitches: [0.2], swissCommon: true },
  { d: 1.2, coarsePitch: 0.25, finePitches: [0.2], swissCommon: true },
  { d: 1.4, coarsePitch: 0.3, finePitches: [0.2], swissCommon: true },
  { d: 1.6, coarsePitch: 0.35, finePitches: [0.2], swissCommon: true },
  { d: 1.8, coarsePitch: 0.35, finePitches: [0.2], swissCommon: true },
  { d: 2, coarsePitch: 0.4, finePitches: [0.25], swissCommon: true },
  { d: 2.2, coarsePitch: 0.45, finePitches: [0.25], swissCommon: true },
  { d: 2.5, coarsePitch: 0.45, finePitches: [0.35], swissCommon: true },
  { d: 3, coarsePitch: 0.5, finePitches: [0.35], swissCommon: true },
  { d: 3.5, coarsePitch: 0.6, finePitches: [0.35], swissCommon: true },
  { d: 4, coarsePitch: 0.7, finePitches: [0.5], swissCommon: true },
  { d: 4.5, coarsePitch: 0.75, finePitches: [0.5], swissCommon: true },
  { d: 5, coarsePitch: 0.8, finePitches: [0.5], swissCommon: true },
  { d: 6, coarsePitch: 1.0, finePitches: [0.75, 0.5], swissCommon: true },
  { d: 7, coarsePitch: 1.0, finePitches: [0.75, 0.5], swissCommon: true },
  { d: 8, coarsePitch: 1.25, finePitches: [1.0, 0.75, 0.5], swissCommon: true },
  { d: 9, coarsePitch: 1.25, finePitches: [1.0, 0.75], swissCommon: true },
  { d: 10, coarsePitch: 1.5, finePitches: [1.25, 1.0, 0.75, 0.5], swissCommon: true },
  { d: 11, coarsePitch: 1.5, finePitches: [1.0, 0.75] },
  { d: 12, coarsePitch: 1.75, finePitches: [1.5, 1.25, 1.0, 0.75] },
  { d: 14, coarsePitch: 2.0, finePitches: [1.5, 1.25, 1.0, 0.75] },
  { d: 16, coarsePitch: 2.0, finePitches: [1.5, 1.0, 0.75] },
  { d: 18, coarsePitch: 2.5, finePitches: [2.0, 1.5, 1.0] },
  { d: 20, coarsePitch: 2.5, finePitches: [2.0, 1.5, 1.0] },
  { d: 22, coarsePitch: 2.5, finePitches: [2.0, 1.5, 1.0] },
  { d: 24, coarsePitch: 3.0, finePitches: [2.0, 1.5, 1.0] },
  { d: 27, coarsePitch: 3.0, finePitches: [2.0, 1.5, 1.0] },
  { d: 30, coarsePitch: 3.5, finePitches: [3.0, 2.0, 1.5, 1.0] },
  { d: 33, coarsePitch: 3.5, finePitches: [3.0, 2.0, 1.5] },
  { d: 36, coarsePitch: 4.0, finePitches: [3.0, 2.0, 1.5] },
  { d: 39, coarsePitch: 4.0, finePitches: [3.0, 2.0, 1.5] },
  { d: 42, coarsePitch: 4.5, finePitches: [3.0, 2.0, 1.5] },
  { d: 45, coarsePitch: 4.5, finePitches: [3.0, 2.0, 1.5] },
  { d: 48, coarsePitch: 5.0, finePitches: [3.0, 2.0, 1.5] },
  { d: 52, coarsePitch: 5.0, finePitches: [4.0, 3.0, 2.0, 1.5] },
  { d: 56, coarsePitch: 5.5, finePitches: [4.0, 3.0, 2.0, 1.5] },
  { d: 60, coarsePitch: 5.5, finePitches: [4.0, 3.0, 2.0, 1.5] },
  { d: 64, coarsePitch: 6.0, finePitches: [4.0, 3.0, 2.0] },
];

export interface PipeGEntry {
  size: string;
  tpi: number;
  pitchMm: number;
  dMajor: number;
  dPitch: number;
  dMinor: number;
  drillMm: number;
  tolPitchAMm: number; // Class A external pitch tolerance (negative from nom)
  tolPitchBMm: number; // Class B external pitch tolerance
  tolMinorIntMm: number; // Internal D1 tolerance (+ from nom)
}

export const PIPE_G_CATALOG: PipeGEntry[] = [
  { size: 'G 1/16', tpi: 28, pitchMm: 0.907, dMajor: 7.723, dPitch: 7.142, dMinor: 6.561, drillMm: 6.8, tolPitchAMm: 0.107, tolPitchBMm: 0.214, tolMinorIntMm: 0.282 },
  { size: 'G 1/8', tpi: 28, pitchMm: 0.907, dMajor: 9.728, dPitch: 9.147, dMinor: 8.566, drillMm: 8.8, tolPitchAMm: 0.107, tolPitchBMm: 0.214, tolMinorIntMm: 0.282 },
  { size: 'G 1/4', tpi: 19, pitchMm: 1.337, dMajor: 13.157, dPitch: 12.301, dMinor: 11.445, drillMm: 11.8, tolPitchAMm: 0.125, tolPitchBMm: 0.250, tolMinorIntMm: 0.445 },
  { size: 'G 3/8', tpi: 19, pitchMm: 1.337, dMajor: 16.662, dPitch: 15.806, dMinor: 14.950, drillMm: 15.25, tolPitchAMm: 0.125, tolPitchBMm: 0.250, tolMinorIntMm: 0.445 },
  { size: 'G 1/2', tpi: 14, pitchMm: 1.814, dMajor: 20.955, dPitch: 19.793, dMinor: 18.631, drillMm: 19.0, tolPitchAMm: 0.142, tolPitchBMm: 0.284, tolMinorIntMm: 0.541 },
  { size: 'G 5/8', tpi: 14, pitchMm: 1.814, dMajor: 22.911, dPitch: 21.749, dMinor: 20.587, drillMm: 21.0, tolPitchAMm: 0.142, tolPitchBMm: 0.284, tolMinorIntMm: 0.541 },
  { size: 'G 3/4', tpi: 14, pitchMm: 1.814, dMajor: 26.441, dPitch: 25.279, dMinor: 24.117, drillMm: 24.5, tolPitchAMm: 0.142, tolPitchBMm: 0.284, tolMinorIntMm: 0.541 },
  { size: 'G 1', tpi: 11, pitchMm: 2.309, dMajor: 33.249, dPitch: 31.770, dMinor: 30.291, drillMm: 30.75, tolPitchAMm: 0.180, tolPitchBMm: 0.360, tolMinorIntMm: 0.640 },
  { size: 'G 1 1/4', tpi: 11, pitchMm: 2.309, dMajor: 41.910, dPitch: 40.431, dMinor: 38.952, drillMm: 39.5, tolPitchAMm: 0.180, tolPitchBMm: 0.360, tolMinorIntMm: 0.640 },
  { size: 'G 1 1/2', tpi: 11, pitchMm: 2.309, dMajor: 47.803, dPitch: 46.324, dMinor: 44.845, drillMm: 45.25, tolPitchAMm: 0.180, tolPitchBMm: 0.360, tolMinorIntMm: 0.640 },
  { size: 'G 2', tpi: 11, pitchMm: 2.309, dMajor: 59.614, dPitch: 58.135, dMinor: 56.656, drillMm: 57.0, tolPitchAMm: 0.180, tolPitchBMm: 0.360, tolMinorIntMm: 0.640 },
];

export interface TrapezoidalEntry {
  d: number;
  pitches: number[];
}

export const TRAPEZOIDAL_CATALOG: TrapezoidalEntry[] = [
  { d: 8, pitches: [1.5] },
  { d: 10, pitches: [2, 1.5] },
  { d: 12, pitches: [3, 2] },
  { d: 14, pitches: [3, 2] },
  { d: 16, pitches: [4, 2] },
  { d: 18, pitches: [4, 2] },
  { d: 20, pitches: [4, 2] },
  { d: 22, pitches: [5, 3] },
  { d: 24, pitches: [5, 3] },
  { d: 28, pitches: [5, 3] },
  { d: 30, pitches: [6, 3] },
  { d: 32, pitches: [6, 3] },
  { d: 36, pitches: [6, 3] },
  { d: 40, pitches: [7, 3] },
  { d: 44, pitches: [7, 3] },
  { d: 48, pitches: [8, 3] },
  { d: 50, pitches: [8, 3] },
  { d: 60, pitches: [9, 3] },
];

export interface UnifiedInchEntry {
  designation: string;
  series: 'UNC' | 'UNF';
  tpi: number;
  dMajorMm: number;
  pitchMm: number;
  dPitchMm: number;
  dMinorIntMinMm: number;
  dMinorIntMaxMm: number;
  drillMm: number;
}

export const UNIFIED_INCH_CATALOG: UnifiedInchEntry[] = [
  { designation: '#4-40', series: 'UNC', tpi: 40, dMajorMm: 2.845, pitchMm: 0.635, dPitchMm: 2.433, dMinorIntMinMm: 2.156, dMinorIntMaxMm: 2.385, drillMm: 2.3 },
  { designation: '#6-32', series: 'UNC', tpi: 32, dMajorMm: 3.505, pitchMm: 0.794, dPitchMm: 2.990, dMinorIntMinMm: 2.642, dMinorIntMaxMm: 2.896, drillMm: 2.8 },
  { designation: '#8-32', series: 'UNC', tpi: 32, dMajorMm: 4.166, pitchMm: 0.794, dPitchMm: 3.650, dMinorIntMinMm: 3.302, dMinorIntMaxMm: 3.531, drillMm: 3.4 },
  { designation: '#10-24', series: 'UNC', tpi: 24, dMajorMm: 4.826, pitchMm: 1.058, dPitchMm: 4.138, dMinorIntMinMm: 3.683, dMinorIntMaxMm: 3.962, drillMm: 3.8 },
  { designation: '#10-32', series: 'UNF', tpi: 32, dMajorMm: 4.826, pitchMm: 0.794, dPitchMm: 4.310, dMinorIntMinMm: 3.962, dMinorIntMaxMm: 4.166, drillMm: 4.1 },
  { designation: '1/4"-20', series: 'UNC', tpi: 20, dMajorMm: 6.350, pitchMm: 1.270, dPitchMm: 5.524, dMinorIntMinMm: 4.978, dMinorIntMaxMm: 5.258, drillMm: 5.1 },
  { designation: '1/4"-28', series: 'UNF', tpi: 28, dMajorMm: 6.350, pitchMm: 0.907, dPitchMm: 5.761, dMinorIntMinMm: 5.359, dMinorIntMaxMm: 5.588, drillMm: 5.5 },
  { designation: '5/16"-18', series: 'UNC', tpi: 18, dMajorMm: 7.938, pitchMm: 1.411, dPitchMm: 7.021, dMinorIntMinMm: 6.401, dMinorIntMaxMm: 6.731, drillMm: 6.6 },
  { designation: '5/16"-24', series: 'UNF', tpi: 24, dMajorMm: 7.938, pitchMm: 1.058, dPitchMm: 7.249, dMinorIntMinMm: 6.782, dMinorIntMaxMm: 7.036, drillMm: 6.9 },
  { designation: '3/8"-16', series: 'UNC', tpi: 16, dMajorMm: 9.525, pitchMm: 1.588, dPitchMm: 8.494, dMinorIntMinMm: 7.798, dMinorIntMaxMm: 8.153, drillMm: 8.0 },
  { designation: '3/8"-24', series: 'UNF', tpi: 24, dMajorMm: 9.525, pitchMm: 1.058, dPitchMm: 8.837, dMinorIntMinMm: 8.382, dMinorIntMaxMm: 8.636, drillMm: 8.5 },
  { designation: '7/16"-14', series: 'UNC', tpi: 14, dMajorMm: 11.113, pitchMm: 1.814, dPitchMm: 9.934, dMinorIntMinMm: 9.144, dMinorIntMaxMm: 9.550, drillMm: 9.4 },
  { designation: '1/2"-13', series: 'UNC', tpi: 13, dMajorMm: 12.700, pitchMm: 1.954, dPitchMm: 11.430, dMinorIntMinMm: 10.592, dMinorIntMaxMm: 11.024, drillMm: 10.8 },
  { designation: '1/2"-20', series: 'UNF', tpi: 20, dMajorMm: 12.700, pitchMm: 1.270, dPitchMm: 11.875, dMinorIntMinMm: 11.328, dMinorIntMaxMm: 11.608, drillMm: 11.5 },
  { designation: '5/8"-11', series: 'UNC', tpi: 11, dMajorMm: 15.875, pitchMm: 2.309, dPitchMm: 14.376, dMinorIntMinMm: 13.386, dMinorIntMaxMm: 13.868, drillMm: 13.5 },
  { designation: '3/4"-10', series: 'UNC', tpi: 10, dMajorMm: 19.050, pitchMm: 2.540, dPitchMm: 17.399, dMinorIntMinMm: 16.307, dMinorIntMaxMm: 16.840, drillMm: 16.5 },
  { designation: '1"-8', series: 'UNC', tpi: 8, dMajorMm: 25.400, pitchMm: 3.175, dPitchMm: 23.338, dMinorIntMinMm: 21.971, dMinorIntMaxMm: 22.606, drillMm: 22.25 },
];

export interface TaperPipeEntry {
  size: string;
  standard: 'R / Rc (55°)' | 'NPT (60°)';
  tpi: number;
  pitchMm: number;
  dGaugePlaneMm: number;
  gaugePlaneLenMm: number;
  drillMm: number;
  taperNote: string;
}

export const TAPER_PIPE_CATALOG: TaperPipeEntry[] = [
  { size: 'R 1/8', standard: 'R / Rc (55°)', tpi: 28, pitchMm: 0.907, dGaugePlaneMm: 9.728, gaugePlaneLenMm: 4.0, drillMm: 8.4, taperNote: 'Конусность 1:16 (φ = 1°47\'24")' },
  { size: 'R 1/4', standard: 'R / Rc (55°)', tpi: 19, pitchMm: 1.337, dGaugePlaneMm: 13.157, gaugePlaneLenMm: 6.0, drillMm: 11.2, taperNote: 'Конусность 1:16 (φ = 1°47\'24")' },
  { size: 'R 3/8', standard: 'R / Rc (55°)', tpi: 19, pitchMm: 1.337, dGaugePlaneMm: 16.662, gaugePlaneLenMm: 6.4, drillMm: 14.75, taperNote: 'Конусность 1:16 (φ = 1°47\'24")' },
  { size: 'R 1/2', standard: 'R / Rc (55°)', tpi: 14, pitchMm: 1.814, dGaugePlaneMm: 20.955, gaugePlaneLenMm: 8.2, drillMm: 18.25, taperNote: 'Конусность 1:16 (φ = 1°47\'24")' },
  { size: 'R 3/4', standard: 'R / Rc (55°)', tpi: 14, pitchMm: 1.814, dGaugePlaneMm: 26.441, gaugePlaneLenMm: 9.5, drillMm: 23.75, taperNote: 'Конусность 1:16 (φ = 1°47\'24")' },
  { size: 'R 1', standard: 'R / Rc (55°)', tpi: 11, pitchMm: 2.309, dGaugePlaneMm: 33.249, gaugePlaneLenMm: 10.4, drillMm: 29.75, taperNote: 'Конусность 1:16 (φ = 1°47\'24")' },
  { size: '1/8" NPT', standard: 'NPT (60°)', tpi: 27, pitchMm: 0.941, dGaugePlaneMm: 10.287, gaugePlaneLenMm: 4.10, drillMm: 8.5, taperNote: '1:16 (0.75"/фут), угол 60°, K=0.8·P' },
  { size: '1/4" NPT', standard: 'NPT (60°)', tpi: 18, pitchMm: 1.411, dGaugePlaneMm: 13.716, gaugePlaneLenMm: 5.79, drillMm: 11.1, taperNote: '1:16, герметизация по виткам' },
  { size: '3/8" NPT', standard: 'NPT (60°)', tpi: 18, pitchMm: 1.411, dGaugePlaneMm: 17.145, gaugePlaneLenMm: 6.10, drillMm: 14.5, taperNote: '1:16, герметизация по виткам' },
  { size: '1/2" NPT', standard: 'NPT (60°)', tpi: 14, pitchMm: 1.814, dGaugePlaneMm: 21.336, gaugePlaneLenMm: 8.13, drillMm: 18.0, taperNote: '1:16, герметизация по виткам' },
  { size: '3/4" NPT', standard: 'NPT (60°)', tpi: 14, pitchMm: 1.814, dGaugePlaneMm: 26.670, gaugePlaneLenMm: 8.61, drillMm: 23.25, taperNote: '1:16, герметизация по виткам' },
  { size: '1" NPT', standard: 'NPT (60°)', tpi: 11.5, pitchMm: 2.209, dGaugePlaneMm: 33.401, gaugePlaneLenMm: 10.16, drillMm: 29.0, taperNote: '1:16, герметизация по виткам' },
];

export interface ThreadFormulaRow {
  symbol: string;
  name: string;
  formula: string;
  constant: string;
  note: string;
}

export const THREAD_FORMULAS_SHEET: {
  group: string;
  standard: string;
  rows: ThreadFormulaRow[];
}[] = [
  {
    group: 'Метрическая резьба (60°) — профиль с закруглением и без',
    standard: 'ISO 68-1 · ГОСТ 24705-2004',
    rows: [
      { symbol: 'H', name: 'Высота исходного треугольника', formula: '(√3 / 2) · P', constant: '0.866025 · P', note: 'Теоретический острый треугольник 60°' },
      { symbol: 'H₁', name: 'Рабочая высота профиля (без закругления)', formula: '(5 / 8) · H', constant: '0.541266 · P', note: 'Перекрытие болта и гайки по плоским срезам H/8 и H/4' },
      { symbol: 'h₃', name: 'Глубина профиля болта (с закруглением)', formula: '(17 / 24) · H', constant: '0.613435 · P', note: 'Полная высота резьбы вала до дна скруглённой впадины (для ЧПУ G76)' },
      { symbol: 'Rₘᵢₙ', name: 'Минимальный радиус закругления впадины', formula: 'H / 6', constant: '0.144338 · P', note: 'Снижает концентрацию напряжений (обязателен по ISO 965-1)' },
      { symbol: 'd₂ = D₂', name: 'Номинальный средний диаметр', formula: 'd − (3 / 4) · H', constant: 'd − 0.649519 · P', note: 'Основной контролируемый размер (калибр / 3 проволочки)' },
      { symbol: 'd₁ = D₁', name: 'Внутренний диаметр гайки / плоский вала', formula: 'd − 2 · H₁', constant: 'd − 1.082532 · P', note: 'Минимальный внутренний диаметр отверстия гайки D1_min (при H)' },
      { symbol: 'd₃', name: 'Внутренний диаметр болта с закруглением', formula: 'd − 2 · h₃', constant: 'd − 1.226869 · P', note: 'Диаметр по дну впадины вала (меньше d1 на 0.1443·P по диаметру!)' },
      { symbol: 'd_св (метчик)', name: 'Сверло под режущий метчик', formula: '≈ d − P (внутри D₁)', constant: 'D₁_min … D₁_max', note: 'Даёт ~75% высоты профиля; в вязких сталях ближе к D₁_max' },
      { symbol: 'd_св (раскат.)', name: 'Сверло под бесстружечный раскатник', formula: 'd − 0.48 · P', constant: '≈ d − 0.5 · P', note: 'Металл выдавливается внутрь, поэтому отверстие больше чем под метчик!' },
      { symbol: 'd_w / M', name: 'Контроль по 3 проволочкам (60°)', formula: 'd_w = P / (2·cos30°); M = d₂ + 3·d_w − 0.866025·P', constant: 'd_w = 0.57735 · P', note: 'Наилучшая проволочка касается боковых сторон точно на d₂' },
    ],
  },
  {
    group: 'Допуски и основные отклонения метрической резьбы',
    standard: 'ISO 965-1 · ГОСТ 16093-2004 (в мкм, P и d в мм)',
    rows: [
      { symbol: 'es (h / g / f / e)', name: 'Основное отклонение наружной резьбы', formula: 'h=0; g=−(15+11P); f=−(30+11P); e=−(50+11P)', constant: 'Отрицат. (≤ 0)', note: 'Сдвигает всё поле допуска болта в минус от номинала (зазор)' },
      { symbol: 'EI (H / G)', name: 'Основное отклонение внутренней резьбы', formula: 'H=0; G=+(15+11P)', constant: 'Положит. (≥ 0)', note: 'Сдвигает всё поле допуска гайки в плюс от номинала' },
      { symbol: 'Td (6)', name: 'Допуск наружного диаметра болта d', formula: '180 · P^(2/3) − 3.15 / √P', constant: 'Степени 4(×0.63), 6(×1), 8(×1.6)', note: 'Степеней 5 и 7 для наружного диаметра d в ISO 965-1 не существует' },
      { symbol: 'Td₂ (6)', name: 'Допуск среднего диаметра болта d₂', formula: '90 · P^0.4 · d_ср^0.1', constant: 'Степени 3..9 (ряд R40)', note: 'd_ср — среднее геометрическое границ интервала диаметров (1.4; 2.8; 5.6; 11.2...)' },
      { symbol: 'TD₂', name: 'Допуск среднего диаметра гайки D₂', formula: 'k · Td₂(6)', constant: '4H=0.85, 5H=1.06, 6H=1.32, 7H=1.70, 8H=2.12', note: 'Внутреннюю резьбу тяжелее резать, поэтому допуск D₂ шире на +32% (6H vs 6g)' },
      { symbol: 'TD₁ (6)', name: 'Допуск внутреннего диаметра гайки D₁', formula: '433P − 190P^1.22 (P≤0.8) · 230P^0.7 (P≥1)', constant: 'Степени 4(×0.63)..8(×1.6)', note: 'Задаёт верхний предел сверления/расточки отверстия под резьбу' },
    ],
  },
  {
    group: 'Трубная (55°), Трапецеидальная (30°) и Дюймовая (60°)',
    standard: 'ISO 228-1 · ISO 2901 · ASME B1.1',
    rows: [
      { symbol: 'P (дюймы)', name: 'Перевод ниток на дюйм (TPI) в шаг (мм)', formula: '25.4 / TPI', constant: 'мм / оборот', note: 'Например, 14 TPI → 25.4 / 14 = 1.814 мм (для G 1/2 и 1/2" NPT)' },
      { symbol: 'G (55°)', name: 'Трубная цилиндрическая (Витворт)', formula: 'H = 0.96049·P · h = 0.64033·P · r = 0.13733·P', constant: 'Угол 55°, вершина и впадина скруглены', note: 'd₂ = d − 0.64033·P; d₁ = d − 1.28065·P' },
      { symbol: 'Tr (30°)', name: 'Трапецеидальная ходовая резьба', formula: 'H₁ = 0.5·P · h₃ = 0.5·P + ac · d₂ = d − 0.5·P', constant: 'ac = 0.15 / 0.25 / 0.5 / 1.0 мм', note: 'D₁ = d − P; d₃ = d − 2·(0.5·P + ac); D₄ = d + 2·ac' },
      { symbol: 'R / NPT', name: 'Конические трубные резьбы (1:16)', formula: 'ΔD / L = 1 / 16 = 0.0625', constant: 'Угол уклона φ = 1°47\'24"', note: 'На ЧПУ FANUC G76 задаётся конусность R = ±(L · 1/32) на радиус!' },
    ],
  },
];

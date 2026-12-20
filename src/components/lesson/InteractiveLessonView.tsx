import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Code2,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { LessonId, StagePreset } from '../../data/lessonEngine/types';
import type { ViewportTheme3D } from '../../App';
import { getInteractiveLessonById } from '../../data/lessonEngine/courseCatalog';
import { StageRouter } from '../stages/StageRouter';
import { BookIconSvg, SketchbookFooterVignette } from '../stages/DraftingPatterns';
import { StepQuizCard } from './StepQuizCard';
import { VisualRuleCards } from './VisualRuleCards';

interface Props {
  ctx: ResolvedContext;
  lessonId: LessonId;
  stepIndex: number;
  onChangeStep: (idx: number) => void;
  solvedQuizIds: string[];
  onSolveQuiz: (quizId: string) => void;
  onBackToCourse: () => void;
  onJumpToReference: (query: string) => void;
  theme3D: ViewportTheme3D;
  onChangeTheme3D: (theme: ViewportTheme3D) => void;
}

type LowerTabId = 'examples' | 'quiz' | 'pwe';

/**
 * Generates an inline plain-Russian beginner callout for any ISO G-code line
 * so novices can read real CNC programs at a glance without memorizing G-codes.
 */
function explainGCodeLine(rawLine: string, isBad: boolean): string | null {
  const line = rawLine.trim();
  if (!line || line.startsWith('(') || /\([А-Яа-яЁё]/.test(line)) return null;
  if (/,A[\d.-]+/.test(line) && /,C[\d.-]+/.test(line)) return 'угол + фаска одним кадром';
  if (/,A[\d.-]+/.test(line) && /,R[\d.-]+/.test(line)) return 'угол + радиус одним кадром';
  if (/,A[\d.-]+/.test(line)) return 'прямая под углом (половина конуса)';
  if (/,C[\d.-]+/.test(line)) return 'фаска прямого программирования';
  if (/,R[\d.-]+/.test(line)) return isBad ? 'отдельный ,R не существует!' : 'скругление угла';
  if (/\bG71\b/.test(line)) return 'черновой продольный цикл G71';
  if (/\bG41\b/.test(line)) return 'вкл. коррекцию СЛЕВА';
  if (/\bG42\b/.test(line)) return 'вкл. коррекцию СПРАВА';
  if (/\bG40\b/.test(line)) return isBad ? 'отмена на детали!' : 'отмена коррекции в воздухе';
  if (/\bM08\b/.test(line)) return isBad ? 'пустой кадр СОЖ внутри!' : 'вкл. СОЖ до контура';
  if (/\bM09\b/.test(line)) return 'выкл. СОЖ после отвода';
  if (/\bG04\b/.test(line)) return isBad ? 'пауза ослепляет буфер!' : 'выдержка (пауза)';
  if (/\bG02\b|\bG03\b/.test(line)) return isBad ? 'пуск на дуге → PS0034!' : 'круговая дуга (сфера/радиус)';
  if (/\bT\d{4}\b/.test(line)) return 'резец + таблица R и T';
  if (/\bG96\b|\bG50\b|\bG97\b/.test(line)) return 'обороты шпинделя';
  if (/\bG00\b/.test(line)) return 'быстрый подвод / отвод в воздухе';
  if (/\bG01\b/.test(line) && /X/.test(line) && /Z/.test(line)) return 'рабочая подача по конусу/фаске';
  if (/\bG01\b/.test(line) && /Z/.test(line)) return 'продольное точение по Z';
  if (/\bG01\b/.test(line) && /X/.test(line)) return 'подрезка торца / выход по X';
  if (/^[XZ]-?\d/.test(line)) return 'следующий отрезок контура';
  return null;
}

export function InteractiveLessonView({
  ctx,
  lessonId,
  stepIndex,
  onChangeStep,
  solvedQuizIds,
  onSolveQuiz,
  onBackToCourse,
  onJumpToReference,
  theme3D,
  onChangeTheme3D,
}: Props) {
  const lesson = getInteractiveLessonById(ctx, lessonId);
  const safeIdx = Math.max(0, Math.min(lesson.steps.length - 1, stepIndex));
  const step = lesson.steps[safeIdx];
  const [lowerTab, setLowerTab] = useState<LowerTabId>('examples');
  const [activeExampleIdx, setActiveExampleIdx] = useState(0);
  const [stagePreset, setStagePreset] = useState<StagePreset | undefined>(undefined);
  const stageTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveExampleIdx(0);
    setStagePreset(undefined);
    setLowerTab('examples');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lessonId, safeIdx]);

  const activeExample = step.examples[activeExampleIdx] ?? step.examples[0];
  const isFirst = safeIdx === 0;
  const isLast = safeIdx === lesson.steps.length - 1;
  const contextKey = `${ctx.controller.id}:${ctx.machine.id}`;
  const comp = ctx.machine.outerContourComp;
  const isQuizSolved = solvedQuizIds.includes(step.quiz.id);

  const handleApplyToStage = (preset: StagePreset | undefined) => {
    if (!preset) return;
    setStagePreset({ ...preset, nonce: Date.now() });
    stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const totalSteps = lesson.steps.length;

  // 826 1-to-1 4-Row Comparison Table passed straight into the right cockpit column
  const comparisonTable = step.comparisonCard ? (
    <div className="drafting-card rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-[#8f8778] bg-[#ebe4d4]/55">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1c1e1a] min-w-0">
          <BookIconSvg className="w-4 h-4 text-[#1c1e1a] shrink-0" />
          <span className="leading-snug">{step.comparisonCard.title}</span>
        </div>
        <span className="text-[10.5px] font-mono font-semibold text-[#5b584f] whitespace-nowrap shrink-0 tabular-nums">
          Шаг {step.stepNumber}/{totalSteps}
        </span>
      </div>

      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#8f8778]">
            <th className="py-1.5 px-2.5 font-bold text-[#1f211d] bg-[#e6dfd0]/55 w-[34%]">
              Пункт
            </th>
            <th className="py-1.5 px-2 font-mono font-extrabold text-[#1f211d] bg-[#d6d0c2]/65 text-center border-l border-[#8f8778] w-[33%]">
              {step.comparisonCard.leftHeader}
            </th>
            <th className="py-1.5 px-2 font-mono font-extrabold text-[#14532d] bg-[#a7e8b6]/75 text-center border-l border-[#8f8778] w-[33%]">
              {step.comparisonCard.rightHeader}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#b8b0a0] tabular-nums">
          {step.comparisonCard.rows.map((row) => (
            <tr key={row.param}>
              <td className="py-1.5 px-2.5 font-semibold text-[#2d2c27] leading-snug">
                {row.param}
              </td>
              <td
                className={`py-1.5 px-2 text-center text-[11px] border-l border-[#b8b0a0] leading-snug ${
                  row.leftTone === 'warn' ? 'font-bold text-[#b91c1c]' : 'font-medium text-[#2d2c27]'
                }`}
              >
                {row.left}
              </td>
              <td
                className={`py-1.5 px-2 text-center text-[11px] border-l border-[#b8b0a0] leading-snug ${
                  row.rightTone === 'good' ? 'font-bold text-[#146c32]' : 'font-medium text-[#2d2c27]'
                }`}
              >
                {row.right}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <div className="drafting-card rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-[#8f8778] bg-[#ebe4d4]/55">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1c1e1a]">
          <BookIconSvg className="w-4 h-4 text-[#1c1e1a] shrink-0" />
          <span>
            Сравнение команд <span className="text-[#096c80]">G40</span> и{' '}
            <span className="text-[#146c32]">{comp}</span>
          </span>
        </div>
        <span className="text-[10.5px] font-mono font-semibold text-[#5b584f] whitespace-nowrap shrink-0 tabular-nums">
          Шаг {step.stepNumber}/{totalSteps}
        </span>
      </div>

      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#8f8778]">
            <th className="py-1.5 px-2.5 font-bold text-[#1f211d] bg-[#e6dfd0]/55 w-[37%]">
              Параметр
            </th>
            <th className="py-1.5 px-2 font-mono font-extrabold text-[#1f211d] bg-[#d6d0c2]/65 text-center border-l border-[#8f8778] w-[28%]">
              G40
            </th>
            <th className="py-1.5 px-2 font-mono font-extrabold text-[#14532d] bg-[#a7e8b6]/75 text-center border-l border-[#8f8778] w-[35%]">
              {comp}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#b8b0a0] tabular-nums">
          <tr>
            <td className="py-1.5 px-2.5 font-semibold text-[#2d2c27]">Смещение траектории</td>
            <td className="py-1.5 px-2 text-center text-[11px] font-medium text-[#2d2c27] border-l border-[#b8b0a0]">
              Нет
            </td>
            <td className="py-1.5 px-2 text-center text-[11px] font-bold text-[#146c32] border-l border-[#b8b0a0]">
              {comp === 'G41' ? 'Слева от контура' : 'Справа от контура'}
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-2.5 font-semibold text-[#2d2c27]">Учёт радиуса R</td>
            <td className="py-1.5 px-2 text-center border-l border-[#b8b0a0]">
              <X className="w-3.5 h-3.5 text-[#1f211d] inline-block" aria-label="Нет" />
            </td>
            <td className="py-1.5 px-2 text-center border-l border-[#b8b0a0] font-mono text-[11px] font-bold text-[#146c32]">
              <Check className="w-3.5 h-3.5 inline-block mr-0.5 stroke-[2.5]" />
              (R{ctx.machine.defaultNoseRadiusMm})
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-2.5 font-semibold text-[#2d2c27]">Фактический контур</td>
            <td className="py-1.5 px-2 text-center border-l border-[#b8b0a0]">
              <span
                className="inline-block w-14 h-[3px] rounded-full bg-[#757166] align-middle"
                aria-label="Смещение без компенсации"
              />
            </td>
            <td className="py-1.5 px-2 text-center border-l border-[#b8b0a0]">
              <span
                className="inline-block w-14 h-[3px] rounded-full bg-[#16a34a] align-middle"
                aria-label="Точный контур по чертежу"
              />
            </td>
          </tr>
          <tr>
            <td className="py-1.5 px-2.5 font-semibold text-[#2d2c27]">Назначение</td>
            <td className="py-1.5 px-2 text-center border-l border-[#b8b0a0] leading-tight">
              <div className="text-[10.5px] font-medium text-[#2d2c27]">Без компенсации</div>
              <div
                className={`font-mono text-[10px] font-bold mt-0.5 ${
                  step.compareStrip.leftTone === 'warn' ? 'text-[#b91c1c]' : 'text-[#5b584f]'
                }`}
              >
                {step.compareStrip.leftMetric}
              </div>
            </td>
            <td className="py-1.5 px-2 text-center border-l border-[#b8b0a0] leading-tight">
              <div className="text-[10.5px] font-bold text-[#146c32]">Компенсация радиуса</div>
              <div className="font-mono text-[10px] font-bold text-[#14532d] mt-0.5">
                {step.compareStrip.rightMetric}
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto w-full min-w-0 space-y-3 pb-4 overflow-x-clip">
      {/* COMPACT 826 HEADER */}
      <header className="space-y-1.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center justify-between sm:justify-start gap-2 min-w-0 sm:flex-1">
            <button
              type="button"
              onClick={onBackToCourse}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#46453e] hover:text-[#1f211d] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Курс · Урок {lesson.orderNumber}
            </button>
            <span className="hidden sm:inline text-[#9a9282] shrink-0" aria-hidden="true">/</span>
            <h1 className="hidden sm:block text-lg font-extrabold text-[#1f211d] tracking-tight leading-snug">
              {step.stepNumber}. {step.title}
            </h1>

            {/* Mobile inline badges next to back link */}
            <div className="flex sm:hidden items-center gap-1.5 font-mono text-[11px] font-bold tabular-nums shrink-0">
              <span className="px-2 py-0.5 rounded-md bg-[#baf3fc]/75 border border-[#0ea5c6] text-[#094754]">
                R{ctx.machine.defaultNoseRadiusMm}
              </span>
              <span className="text-[#9a9282]" aria-hidden="true">|</span>
              <span className="px-2 py-0.5 rounded-md bg-[#faf6ec]/60 border border-[#7c7566] text-[#1f211d]">
                T={ctx.machine.primaryTipNumber}
              </span>
              <span className="text-[#9a9282]" aria-hidden="true">|</span>
              <span className="px-2 py-0.5 rounded-md bg-[#bbf7d0]/75 border border-[#16a34a] text-[#14532d]">
                {comp}
              </span>
            </div>
          </div>

          {/* Mobile full-width heading (clean 2 lines, never squeezed!) */}
          <h1 className="sm:hidden text-[15px] font-extrabold text-[#1f211d] tracking-tight leading-snug">
            {step.stepNumber}. {step.title}
          </h1>

          {/* Desktop right-aligned badges */}
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[11px] font-bold tabular-nums shrink-0">
            <span className="px-2 py-0.5 rounded-md bg-[#baf3fc]/75 border border-[#0ea5c6] text-[#094754]">
              R{ctx.machine.defaultNoseRadiusMm}
            </span>
            <span className="text-[#9a9282]" aria-hidden="true">|</span>
            <span className="px-2 py-0.5 rounded-md bg-[#faf6ec]/60 border border-[#7c7566] text-[#1f211d]">
              T={ctx.machine.primaryTipNumber}
            </span>
            <span className="text-[#9a9282]" aria-hidden="true">|</span>
            <span className="px-2 py-0.5 rounded-md bg-[#bbf7d0]/75 border border-[#16a34a] text-[#14532d]">
              {comp}
            </span>
          </div>
        </div>

        {/* Dynamic N-step horizontal selector */}
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}
          role="tablist"
          aria-label="Шаги урока"
        >
          {lesson.steps.map((s, idx) => {
            const solved = solvedQuizIds.includes(s.quiz.id);
            const current = idx === safeIdx;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={current}
                aria-label={`Шаг ${s.stepNumber}: ${s.title}`}
                onClick={() => onChangeStep(idx)}
                className={`h-6 rounded-md text-[11px] font-mono font-bold transition-colors cursor-pointer flex items-center justify-center border ${
                  current
                    ? 'bg-[#baf3fc]/85 text-[#094754] border-[#0ea5c6]'
                    : solved
                    ? 'bg-[#dcfce7]/75 text-[#14532d] border-[#6cb87e] hover:border-[#16a34a]'
                    : 'bg-[#faf6ec]/45 text-[#4e4d46] border-[#9a9282] hover:border-[#5b584f]'
                }`}
              >
                {solved && !current ? <Check className="w-3.5 h-3.5" /> : `0${s.stepNumber}`}
              </button>
            );
          })}
        </div>
      </header>

      {/* 1. PEDAGOGICAL FIRST: 3-STEP VISUAL STORYBOARD ABOVE THE BLUEPRINT! */}
      <VisualRuleCards stageType={step.stageType} ctx={ctx} />

      {/* 2. INTERACTIVE BLUEPRINT & CONTROL COCKPIT (try what you just saw!) */}
      <div ref={stageTopRef} className="scroll-mt-16 min-w-0">
        <StageRouter
          stageType={step.stageType}
          ctx={ctx}
          preset={stagePreset}
          theme3D={theme3D}
          onChangeTheme3D={onChangeTheme3D}
          comparisonTable={comparisonTable}
        />
      </div>

      {/* 3. STREAMLINED 3-TAB PRACTICE DOCK: Examples + Inline G-Code Callouts | Quiz | Setter PWE */}
      <section className="drafting-card rounded-xl overflow-hidden min-w-0">
        <div
          className="grid grid-cols-3 border-b border-[#8f8778] bg-[#ebe4d4]/55 divide-x divide-[#8f8778]"
          role="tablist"
          aria-label="Практика и справочник шага"
        >
          <button
            type="button"
            role="tab"
            aria-selected={lowerTab === 'examples'}
            onClick={() => setLowerTab('examples')}
            className={`px-2 sm:px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              lowerTab === 'examples'
                ? 'bg-[#a6edf7]/75 text-[#053642]'
                : 'text-[#3f3e38] hover:bg-[#e5dfd0]/60'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 shrink-0" />
            <span>Код программы (ISO)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={lowerTab === 'quiz'}
            onClick={() => setLowerTab('quiz')}
            className={`px-2 sm:px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              lowerTab === 'quiz'
                ? 'bg-[#a6edf7]/75 text-[#053642]'
                : 'text-[#3f3e38] hover:bg-[#e5dfd0]/60'
            }`}
          >
            <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isQuizSolved ? 'text-[#16a34a]' : ''}`} />
            <span>Проверка {isQuizSolved ? '✓' : '(1)'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={lowerTab === 'pwe'}
            onClick={() => setLowerTab('pwe')}
            className={`px-2 sm:px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              lowerTab === 'pwe'
                ? 'bg-[#a6edf7]/75 text-[#053642]'
                : 'text-[#3f3e38] hover:bg-[#e5dfd0]/60'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span>Наладчику (PWE / PDF)</span>
          </button>
        </div>

        {/* TAB 1: VISUAL CAD SCHEMATIC + ANNOTATED BEGINNER-FRIENDLY ISO G-CODE */}
        {lowerTab === 'examples' && (
          <div className="p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {step.examples.map((ex, i) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setActiveExampleIdx(i)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                      i === activeExampleIdx
                        ? 'bg-[#baf3fc]/80 text-[#094754] border-[#0ea5c6]'
                        : 'bg-[#faf6ec]/50 text-[#3f3e38] border-[#8f8778] hover:border-[#4e4d46]'
                    }`}
                  >
                    {i + 1}. {ex.label}
                  </button>
                ))}
              </div>
              {activeExample?.stagePreset && (
                <button
                  type="button"
                  onClick={() => handleApplyToStage(activeExample.stagePreset)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#00b4d2] hover:bg-[#009cb8] text-white border border-[#007c94] text-xs font-bold transition-colors cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" /> Показать на чертеже
                </button>
              )}
            </div>

            {activeExample && (
              <div className="space-y-2">
                {activeExample.code ? (
                  <div className="rounded-lg border border-[#8a8273] bg-[#fdfaf3]/75 overflow-hidden">
                    <div className="px-3 py-1.5 border-b border-[#9a9282] bg-[#efe9dc]/70 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10.5px] font-mono font-bold text-[#35342f]">
                      <span className="min-w-0">Программа (ISO · {ctx.machine.shortName})</span>
                      <span
                        className={`whitespace-nowrap shrink-0 ${
                          activeExample.kind === 'bad'
                            ? 'text-[#b91c1c]'
                            : activeExample.kind === 'good'
                            ? 'text-[#146c32]'
                            : 'text-[#92400e]'
                        }`}
                      >
                        {activeExample.kind === 'good'
                          ? '✓ Безопасный код'
                          : activeExample.kind === 'bad'
                          ? '✕ Ошибка / брак'
                          : '⚠ Особый режим'}
                      </span>
                    </div>
                    <div className="divide-y divide-[#ded6c5] font-mono text-xs">
                      {activeExample.code.split('\n').map((line, idx) => {
                        const isKeyLine = /\b(G41|G42|G40|M08|G04)\b/.test(line);
                        const callout = explainGCodeLine(line, activeExample.kind === 'bad');
                        const highlightClass = isKeyLine
                          ? activeExample.kind === 'bad'
                            ? 'bg-[#fee2e2]/70 text-[#7f1d1d] font-bold'
                            : 'bg-[#dcfce7]/70 text-[#14532d] font-bold'
                          : 'text-[#1f211d]';
                        return (
                          <div
                            key={idx}
                            className={`flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4 px-3 py-1.5 ${highlightClass}`}
                          >
                            <div className="flex items-baseline gap-2.5 min-w-0">
                              <span className="text-[10.5px] text-[#7c7566] w-4 text-right select-none shrink-0">
                                {idx + 1}
                              </span>
                              <span className="whitespace-pre-wrap break-words leading-snug min-w-0">
                                {line}
                              </span>
                            </div>
                            {callout && (
                              <span className="font-sans text-[11px] font-semibold opacity-85 pl-6 sm:pl-0 sm:text-right sm:shrink-0 leading-snug">
                                ← {callout}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#8a8273] bg-[#fdfaf3]/75 p-3 text-xs font-semibold text-[#3f3e38] text-center">
                    Нажмите «Показать на чертеже» — выбранная ситуация сразу загрузится в симулятор выше.
                  </div>
                )}

                <div
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold border leading-snug flex items-center gap-2 ${
                    activeExample.kind === 'bad'
                      ? 'bg-[#fee2e2]/75 border-[#dc2626] text-[#7f1d1d]'
                      : activeExample.kind === 'good'
                      ? 'bg-[#dcfce7]/75 border-[#16a34a] text-[#14532d]'
                      : 'bg-[#fef3c7]/75 border-[#d97706] text-[#78350f]'
                  }`}
                >
                  <span className="shrink-0">{activeExample.kind === 'good' ? '✓' : '✕'}</span>
                  <span>{activeExample.takeaway}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: INLINE CHECK QUIZ */}
        {lowerTab === 'quiz' && (
          <div className="p-3.5">
            <StepQuizCard
              quiz={step.quiz}
              contextKey={contextKey}
              isSolved={isQuizSolved}
              onSolved={onSolveQuiz}
            />
          </div>
        )}

        {/* TAB 3: SETTER PARAMETERS (PWE), ALARMS & EXACT FANUC PDF CITATIONS */}
        {lowerTab === 'pwe' && (
          <div className="p-3.5 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-[#78350f] bg-[#fef3c7]/70 border border-[#d97706] rounded-lg px-3 py-2">
              <ShieldAlert className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <strong className="font-bold">Защита PWE ({ctx.controller.shortName}): </strong>
                {step.manualDetails.whenToOpen}
              </div>
            </div>

            {step.manualDetails.parameters.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {step.manualDetails.parameters.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-lg border border-[#8f8778] bg-[#fbf8f0]/45 p-2.5 space-y-1 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToReference(p.id.split(' ')[0].split('#')[0])}
                        className="font-mono font-bold text-[#146c32] hover:underline cursor-pointer"
                      >
                        {p.id}
                      </button>
                      {p.pweProtected !== false && /^\d/.test(p.id) && (
                        <span className="text-[10px] font-bold text-[#78350f] bg-[#fef3c7]/80 border border-[#d97706] px-1.5 py-0.5 rounded">
                          PWE
                        </span>
                      )}
                    </div>
                    <p className="text-[#23221d] leading-snug">{p.meaning}</p>
                    {p.whenToTouch && (
                      <p className="text-[11px] text-[#14532d]">
                        <strong>Зачем менять:</strong> {p.whenToTouch}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {step.manualDetails.quote && (
              <blockquote className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/80 p-3 space-y-1 text-xs">
                <p className="italic text-[#1f211d] leading-relaxed">
                  «{step.manualDetails.quote.text}»
                </p>
                <footer className="text-[11px] font-mono font-bold text-[#096c80]">
                  — {step.manualDetails.quote.source}
                </footer>
              </blockquote>
            )}

            {step.manualDetails.tables && step.manualDetails.tables.length > 0 && (
              <div className="space-y-2.5">
                {step.manualDetails.tables.map((tbl) => (
                  <div
                    key={tbl.title}
                    className="rounded-lg border border-[#8f8778] bg-[#fbf8f0]/60 overflow-hidden"
                  >
                    <div className="px-3 py-1.5 border-b border-[#9a9282] bg-[#ebe4d4]/60 text-xs font-extrabold text-[#1f211d]">
                      {tbl.title}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#b8b0a0] bg-[#f4efe4]/80 text-[11px] font-bold text-[#3f3e38]">
                            {tbl.headers.map((h) => (
                              <th key={h} className="py-1.5 px-2.5">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ded6c5] tabular-nums">
                          {tbl.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-1.5 px-2.5 leading-snug ${
                                    cIdx === 0 ? 'font-mono font-bold text-[#094754]' : 'text-[#23221d]'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {step.manualDetails.alarms && step.manualDetails.alarms.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {step.manualDetails.alarms.map((a) => (
                  <div
                    key={a.code}
                    className="px-3 py-2 rounded-lg bg-[#fee2e2]/70 border border-[#dc2626] text-xs flex gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToReference(a.code)}
                      className="font-mono font-bold text-[#991b1b] hover:underline shrink-0 cursor-pointer"
                    >
                      {a.code}
                    </button>
                    <span className="text-[#1f211d]">{a.meaning}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#b8b0a0]">
              <span className="text-[11px] text-[#524f46]">{step.manualDetails.controllerNote}</span>
              <div className="flex flex-wrap gap-1.5">
                {step.manualDetails.citations.map((c, idx) => (
                  <span
                    key={idx}
                    className="text-[10.5px] font-mono text-[#3f3e38] bg-[#ebe4d4]/65 border border-[#8f8778] px-2 py-0.5 rounded"
                  >
                    {ctx.formatCitation(c)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* STEP NAVIGATION FOOTER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={isFirst}
          onClick={() => onChangeStep(safeIdx - 1)}
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
            isFirst
              ? 'opacity-40 cursor-not-allowed bg-[#ebe4d4]/50 border-[#9a9282] text-[#757166]'
              : 'bg-[#faf6ec]/55 border-[#7c7566] text-[#1f211d] hover:bg-[#ebe4d4]/75 cursor-pointer'
          }`}
        >
          <ArrowLeft className="w-4 h-4 shrink-0" /> Назад
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onBackToCourse}
            className="inline-flex items-center gap-2 px-5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold bg-[#b4efc1]/85 border border-[#16a34a] text-[#14532d] hover:bg-[#86efac] transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4 shrink-0" /> К карте курса
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onChangeStep(safeIdx + 1)}
            className="inline-flex items-center gap-2 px-5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold bg-[#00b4d2] hover:bg-[#009cb8] text-white border border-[#007c94] transition-colors cursor-pointer"
          >
            Следующий шаг ({step.stepNumber + 1}/{totalSteps}) <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>

      {/* 826 1-to-1 Hand-Drawn Pencil Lathe & Hatching Footer Vignette */}
      <SketchbookFooterVignette />
    </div>
  );
}

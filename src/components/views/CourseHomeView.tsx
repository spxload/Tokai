import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock, Lock, PlayCircle } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { LessonId } from '../../data/lessonEngine/types';
import {
  buildInteractiveCourseCatalog,
  COURSE_ROADMAP_NEXT,
} from '../../data/lessonEngine/courseCatalog';
import { SketchbookFooterVignette } from '../stages/DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  activeLessonId: LessonId;
  stepByLesson: Record<string, number>;
  solvedQuizIds: string[];
  onStartLessonStep: (lessonId: LessonId, stepIndex: number) => void;
  onOpenReference: () => void;
}

export function CourseHomeView({
  ctx,
  activeLessonId,
  stepByLesson,
  solvedQuizIds,
  onStartLessonStep,
  onOpenReference,
}: Props) {
  const catalog = buildInteractiveCourseCatalog(ctx);
  const [selectedLessonId, setSelectedLessonId] = useState<LessonId>(activeLessonId);

  const selectedLesson =
    catalog.find((l) => l.id === selectedLessonId) ?? catalog[0];
  const selectedStepIdx = stepByLesson[selectedLesson.id] ?? 0;

  const totalStepsAll = catalog.reduce((sum, l) => sum + l.steps.length, 0);
  const solvedAll = catalog.reduce(
    (sum, l) => sum + l.steps.filter((s) => solvedQuizIds.includes(s.quiz.id)).length,
    0
  );
  const overallPct = Math.round((solvedAll / Math.max(1, totalStepsAll)) * 100);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Warm 826 Drafting Hero */}
      <section className="drafting-card rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="text-xs font-mono font-bold text-[#096c80]">
            {ctx.machine.shortName} · {ctx.controller.shortName} · Ø1–10 мм
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1f211d] tracking-tight leading-tight">
            Токарный Атлас ЧПУ — пошаговый чертёжный курс
          </h1>
          <p className="text-sm sm:text-base text-[#4e4d46] leading-relaxed">
            От знакомства с осями станка и таблицей корректоров OFFSET — к компенсации радиуса G41/G42 и прямому
            программированию фасок (,A, ,C, ,R). Каждый шаг сверен по официальным руководствам FANUC.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onStartLessonStep(selectedLesson.id, selectedStepIdx)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00b4d2] hover:bg-[#009cb8] text-[#052c35] border border-[#0088a3] text-sm font-extrabold transition-colors cursor-pointer"
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              <span>
                Урок {selectedLesson.orderNumber}:{' '}
                {selectedStepIdx > 0 ? `продолжить (шаг ${selectedStepIdx + 1})` : 'открыть урок'}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenReference}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#faf7f0] border border-[#8f8778] text-[#1f211d] text-sm font-bold hover:bg-[#ece6d9] transition-colors cursor-pointer"
            >
              Справочник и PWE
            </button>
          </div>
        </div>

        {/* Overall Course Progress Card */}
        <div className="lg:col-span-5 bg-[#faf7f0]/80 border border-[#8f8778] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-bold text-[#146c32]">
              Открыто уроков: {catalog.length} ({totalStepsAll} шагов)
            </span>
            <span className="inline-flex items-center gap-1 text-[#5b584f] font-semibold tabular-nums">
              <Clock className="w-3.5 h-3.5 shrink-0" /> ~
              {catalog.reduce((s, l) => s + l.estimatedMinutes, 0)} мин
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-[#5b584f]">Общий прогресс курса</span>
              <span className="text-[#146c32] font-mono tabular-nums">
                {solvedAll}/{totalStepsAll} ({overallPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#e4ddcf] overflow-hidden border border-[#a8a090]">
              <div
                className="h-full bg-[#16a34a] transition-all"
                style={{ width: `${Math.max(4, overallPct)}%` }}
              />
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#4e4d46] bg-[#f4efe4] border border-[#b5ad9d] rounded-lg px-2.5 py-1.5 tabular-nums">
            {selectedLesson.machineSummary}
          </div>
        </div>
      </section>

      {/* Ordered Interactive Lessons Selector (01 -> 02 -> 03) */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#1f211d]">Открытые интерактивные уроки (по порядку)</h2>
          <p className="text-xs sm:text-sm text-[#5b584f] mt-0.5">
            Выберите урок — ниже сразу откроется список его интерактивных шагов и чертёжных тренажёров.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {catalog.map((lesson) => {
            const solved = lesson.steps.filter((s) => solvedQuizIds.includes(s.quiz.id)).length;
            const isSelected = lesson.id === selectedLesson.id;
            return (
              <div
                key={lesson.id}
                className={`drafting-card rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isSelected ? 'ring-2 ring-[#009cb8] bg-[#faf7f0]' : 'bg-[#faf7f0]/75'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                    <span className="font-mono font-extrabold text-[#096c80]">
                      Урок {lesson.orderNumber} · {lesson.blockLabel}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#146c32] tabular-nums">
                      {solved}/{lesson.steps.length}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1f211d] leading-snug">
                    {lesson.title}
                  </h3>
                  <p className="text-xs text-[#4e4d46] leading-relaxed">{lesson.subtitle}</p>
                  <div className="text-[11px] font-mono text-[#5b584f] pt-0.5">
                    {lesson.manualSourceLabel}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartLessonStep(lesson.id, stepByLesson[lesson.id] ?? 0)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00b4d2] hover:bg-[#009cb8] text-[#052c35] border border-[#0088a3] text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    Открыть урок <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLessonId(lesson.id)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#baf3fc]/80 border-[#0ea5c6] text-[#094754]'
                        : 'bg-[#f4efe4] border-[#8f8778] text-[#3f3e38] hover:bg-[#ebe4d4]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    Шаги ({lesson.steps.length})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Steps Grid for Currently Selected Lesson */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#1f211d]">
            Урок {selectedLesson.orderNumber} · {selectedLesson.steps.length}{' '}
            {selectedLesson.steps.length === 1
              ? 'интерактивный шаг'
              : selectedLesson.steps.length >= 2 && selectedLesson.steps.length <= 4
              ? 'интерактивных шага'
              : 'интерактивных шагов'}
          </h2>
          <p className="text-xs sm:text-sm text-[#5b584f] mt-0.5">
            {selectedLesson.title}
          </p>
        </div>

        <div
          className={`grid grid-cols-1 md:grid-cols-2 ${
            selectedLesson.steps.length === 4 ? '' : 'lg:grid-cols-3'
          } gap-3`}
        >
          {selectedLesson.steps.map((step, idx) => {
            const solved = solvedQuizIds.includes(step.quiz.id);
            const isCurrent = idx === selectedStepIdx;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onStartLessonStep(selectedLesson.id, idx)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-3 bg-[#faf7f0] hover:bg-[#f4efe4] ${
                  isCurrent
                    ? 'border-[#0ea5c6]'
                    : solved
                    ? 'border-[#16a34a]'
                    : 'border-[#8f8778] hover:border-[#4e4d46]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-[#096c80]">{step.kicker}</span>
                    {solved ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
                    ) : step.sourceBadge === 'shop-technology' ? (
                      <span className="text-[10.5px] font-mono font-bold text-[#78350f] bg-[#fef3c7] border border-[#d97706] px-2 py-0.5 rounded">
                        Технология
                      </span>
                    ) : isCurrent ? (
                      <span className="text-[10.5px] font-mono font-bold text-[#094754] bg-[#baf3fc] px-2 py-0.5 rounded">
                        Активный
                      </span>
                    ) : null}
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1f211d] leading-snug">{step.title}</h3>
                  <p className="text-xs text-[#4e4d46] leading-relaxed">{step.whyItMatters[0]}</p>
                </div>

                <div className="text-xs font-bold text-[#146c32] inline-flex items-center gap-1">
                  Открыть шаг <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Honest Roadmap for Next Lessons */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#1f211d]">Дальнейший план курса (строго по руководствам)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {COURSE_ROADMAP_NEXT.map((mod) => (
            <div
              key={mod.num}
              className="bg-[#ece6d9]/75 border border-[#b5ad9d] rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-mono font-bold text-[#5b584f]">
                  Урок {mod.num} · {mod.block}
                </div>
                <h3 className="text-sm font-extrabold text-[#1f211d] leading-snug">{mod.title}</h3>
                <p className="text-xs text-[#4e4d46] leading-relaxed">{mod.desc}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded shrink-0 self-start border ${
                  mod.verifiedDataReady
                    ? 'bg-[#dcfce7]/80 border-[#16a34a] text-[#14532d]'
                    : 'bg-[#faf7f0] border-[#b5ad9d] text-[#5b584f]'
                }`}
              >
                {!mod.verifiedDataReady && <Lock className="w-3 h-3 shrink-0" />}
                {mod.statusLabel}
              </span>
            </div>
          ))}
        </div>
      </section>

      <SketchbookFooterVignette />
    </div>
  );
}

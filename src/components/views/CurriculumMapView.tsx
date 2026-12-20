import { ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import type { LessonModule, ResolvedContext } from '../../types/cnc';
import { ALL_MODULES } from '../../data/lessons';

interface Props {
  ctx: ResolvedContext;
  solvedExerciseIds: string[];
  onOpenLesson: (lessonId: string) => void;
  onOpenChecklist: () => void;
  onOpenReference: () => void;
}

const BLOCK_ORDER: { id: LessonModule['block']; title: string }[] = [
  { id: 'I', title: 'Блок I · База и геометрия станка' },
  { id: 'II', title: 'Блок II · Точность контура и программирование с чертежа' },
  { id: 'III', title: 'Блок III · Циклы и режимы резания' },
  { id: 'IV', title: 'Блок IV · Цеховая практика, диагностика и расширенные функции' },
];

export function CurriculumMapView({
  ctx,
  solvedExerciseIds,
  onOpenLesson,
  onOpenChecklist,
  onOpenReference,
}: Props) {
  const readyCount = ALL_MODULES.filter((m) => m.status === 'complete').length;
  const totalExercises = ALL_MODULES.reduce((acc, m) => acc + m.exercises.length, 0);

  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-3">
          <div className="text-xs font-mono text-sky-700">
            3-слойная база знаний · {ctx.controller.name} · {ctx.machine.shortName}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight text-balance">
            Полный интерактивный учебник ЧПУ с математически точными симуляторами
          </h1>
          <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-[68ch]">
            Никакой краткой выжимки с потерей 80% нюансов: каждый проверенный раздел перенесён на 100% — с точными формулами геометрии, интерактивными схемами, битовыми таблицами, авариями и двойными ссылками на печатные и PDF-страницы руководств.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenLesson('m04-radius-comp')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer"
            >
              Открыть симулятор G40–G42
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenReference}
              className="px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Справочник параметров и аварий
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
          <div className="font-semibold text-slate-900">Матрица покрытия документации</div>
          <div className="space-y-2 tabular-nums">
            <div className="flex justify-between">
              <span className="text-slate-600">Модулей 100% адаптировано</span>
              <span className="font-mono font-semibold text-emerald-700">{readyCount} / {ALL_MODULES.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Решено задач тренажёра</span>
              <span className="font-mono font-semibold text-slate-900">{solvedExerciseIds.length} / {totalExercises}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Чек-лист проверки станка</span>
              <span className="font-mono font-semibold text-emerald-700">14 / 14 шагов</span>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-2.5 text-[11px] text-slate-600 leading-relaxed">
            Тома Этапа 1 ({ctx.controller.shortName}): <span className="font-mono">B-64694RU-1/01 (+16)</span>,{' '}
            <span className="font-mono">B-64700RU/01 (+12)</span>,{' '}
            <span className="font-mono">B-64694RU/01 (+32)</span>.
          </div>
        </div>
      </section>

      {/* 12-module curriculum grid grouped by 4 blocks */}
      <div className="space-y-7">
        {BLOCK_ORDER.map((blk) => {
          const mods = ALL_MODULES.filter((m) => m.block === blk.id);
          return (
            <section key={blk.id} className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">{blk.title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mods.map((mod) => {
                  const isReady = mod.status === 'complete';
                  const isChecklist = mod.id === 'm11-panel-check';
                  return (
                    <div
                      key={mod.id}
                      className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                        isReady || isChecklist
                          ? 'bg-white border-slate-200 hover:border-sky-400'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-500">Модуль {mod.number}</span>
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${
                              isReady
                                ? 'text-emerald-700'
                                : isChecklist
                                  ? 'text-sky-700'
                                  : 'text-slate-500'
                            }`}
                          >
                            {isReady ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {isReady ? '100% готово' : isChecklist ? 'Чек-лист готов' : 'Ожидает PDF'}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 leading-snug">{mod.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{mod.summary}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-500 truncate">
                          {mod.manualsCovered.join(' · ')}
                        </span>
                        {isReady ? (
                          <button
                            type="button"
                            onClick={() => onOpenLesson(mod.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Открыть
                          </button>
                        ) : isChecklist ? (
                          <button
                            type="button"
                            onClick={onOpenChecklist}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            К 14 шагам →
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500 whitespace-nowrap">Этап 2</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

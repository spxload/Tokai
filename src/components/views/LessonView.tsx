import { ArrowLeft } from 'lucide-react';
import type { LessonModule, ResolvedContext } from '../../types/cnc';
import { STAGE1_INTERACTIVE_MODULES } from '../../data/lessons';
import { SimulatorRouter } from '../simulators/SimulatorRouter';
import { SectionContent } from '../lesson/SectionContent';
import { ExerciseDeck } from '../lesson/ExerciseDeck';

interface Props {
  lesson: LessonModule;
  ctx: ResolvedContext;
  solvedExerciseIds: string[];
  onSelectLesson: (id: string) => void;
  onMarkSolved: (exerciseId: string) => void;
  onJumpToReference: (query: string) => void;
  onBackToMap: () => void;
}

export function LessonView({
  lesson,
  ctx,
  solvedExerciseIds,
  onSelectLesson,
  onMarkSolved,
  onJumpToReference,
  onBackToMap,
}: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left sidebar: modules + subsection outline */}
      <aside className="lg:col-span-3 lg:sticky lg:top-20 space-y-5">
        <button
          type="button"
          onClick={onBackToMap}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          К карте всех 12 модулей
        </button>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
          <div className="px-2 py-1 text-xs font-semibold text-slate-500">Готовые модули (Этап 1)</div>
          {STAGE1_INTERACTIVE_MODULES.map((m) => {
            const active = m.id === lesson.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectLesson(m.id)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-50 text-sky-900 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="font-mono text-slate-400 mr-1.5">{m.number}</span>
                {m.shortTitle}
              </button>
            );
          })}
        </div>

        {lesson.subsections.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <div className="px-2 text-xs font-semibold text-slate-500">Оглавление урока</div>
            <ul className="space-y-1">
              {lesson.subsections.map((sub) => (
                <li key={sub.id}>
                  <a
                    href={`#${sub.id}`}
                    className="block px-2 py-1.5 rounded text-xs text-slate-700 hover:bg-slate-50 hover:text-sky-700 leading-snug"
                  >
                    <span className="font-mono text-slate-400 mr-1.5">{sub.code}</span>
                    {sub.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* Main lesson column */}
      <div className="lg:col-span-9 space-y-8">
        <header className="space-y-2 border-b border-slate-200 pb-5">
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
            <span className="font-mono font-semibold text-sky-700">Модуль {lesson.number}</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.stageLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{lesson.sourceSectionsLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight text-balance">
            {lesson.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-[74ch]">{lesson.summary}</p>
        </header>

        {/* Layer 1: Exact Interactive Simulator */}
        {lesson.simulatorId && <SimulatorRouter simulatorId={lesson.simulatorId} ctx={ctx} />}

        {/* Layer 2 + 3: Full zero-loss documentation subsections */}
        <div className="space-y-8">
          {lesson.subsections.map((sub) => (
            <SectionContent
              key={sub.id}
              subsection={sub}
              ctx={ctx}
              onJumpToReference={onJumpToReference}
            />
          ))}
        </div>

        {/* Layer 4: Practice exercises */}
        <ExerciseDeck
          exercises={lesson.exercises}
          ctx={ctx}
          solvedIds={solvedExerciseIds}
          onMarkSolved={onMarkSolved}
        />
      </div>
    </div>
  );
}

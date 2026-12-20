import { useState } from 'react';
import type { ExerciseItem, ResolvedContext } from '../../types/cnc';

interface Props {
  exercises: ExerciseItem[];
  ctx: ResolvedContext;
  solvedIds: string[];
  onMarkSolved: (exerciseId: string) => void;
}

export function ExerciseDeck({ exercises, ctx, solvedIds, onMarkSolved }: Props) {
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>({});

  if (exercises.length === 0) return null;

  return (
    <section className="space-y-4 pt-6 border-t border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Тренажёр: проверь понимание до станка</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Реальные ситуации из цеха и мануалов — выберите ответ, чтобы увидеть разбор и ссылку на страницу.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-600 tabular-nums">
          Решено: {exercises.filter((e) => solvedIds.includes(e.id)).length} / {exercises.length}
        </span>
      </div>

      <div className="space-y-4">
        {exercises.map((ex, idx) => {
          const picked = selectedMap[ex.id];
          const isCorrect = picked === ex.correctOptionId;
          return (
            <div key={ex.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5">
              <div className="text-sm font-semibold text-slate-900">
                Задача {idx + 1}. {ex.prompt}
              </div>

              {ex.codeLines && (
                <pre className="p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto">
                  <code>{ex.codeLines.join('\n')}</code>
                </pre>
              )}

              <div className="space-y-2">
                {ex.options.map((opt) => {
                  const chosen = picked === opt.id;
                  const showRight = picked && opt.id === ex.correctOptionId;
                  const showWrong = chosen && !isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedMap((prev) => ({ ...prev, [ex.id]: opt.id }));
                        if (opt.id === ex.correctOptionId) {
                          onMarkSolved(ex.id);
                        }
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer ${
                        showRight
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-medium'
                          : showWrong
                            ? 'bg-red-50 border-red-300 text-red-950'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className="font-mono uppercase mr-2 text-slate-500">{opt.id})</span>
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {picked && (
                <div
                  className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="font-semibold">
                    {isCorrect ? 'Верно' : 'Неверно — разбор:'}
                    {ex.alarmCode ? ` · ${ex.alarmCode}` : ''}
                  </div>
                  <p className="mt-1">{ex.explanation}</p>
                  {ex.citation && (
                    <div className="font-mono text-[11px] text-slate-600 mt-1.5">
                      {ctx.formatCitation(ex.citation)}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

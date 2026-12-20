import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import {
  AIR_CUT_TEST_PROGRAM,
  MACHINE_CHECKLIST_STEPS,
  UNVERIFIED_ITEMS,
} from '../../data/reference/checklist';

interface Props {
  ctx: ResolvedContext;
  checkedSteps: number[];
  onToggleStep: (step: number) => void;
  onResetChecklist: () => void;
  onJumpToReference: (query: string) => void;
}

export function ChecklistView({
  ctx,
  checkedSteps,
  onToggleStep,
  onResetChecklist,
  onJumpToReference,
}: Props) {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-mono text-sky-700">
            Порядок проверки на станке · {ctx.controller.name} · {ctx.machine.shortName}
          </div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">
            14 шагов проверки параметров стойки перед резанием
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Перед любой правкой обязательно сделайте бэкап параметров на USB и меняйте не больше одного бита за раз.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
            Проверено: {checkedSteps.length} / {MACHINE_CHECKLIST_STEPS.length}
          </span>
          <button
            type="button"
            onClick={onResetChecklist}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Сбросить
          </button>
        </div>
      </header>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {MACHINE_CHECKLIST_STEPS.map((item) => {
          const done = checkedSteps.includes(item.step);
          return (
            <div
              key={item.step}
              className={`p-4 flex items-start gap-3.5 transition-colors ${done ? 'bg-emerald-50/35' : 'bg-white'}`}
            >
              <input
                id={`chk-step-${item.step}`}
                type="checkbox"
                checked={done}
                onChange={() => onToggleStep(item.step)}
                className="mt-1 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
              />
              <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                <label
                  htmlFor={`chk-step-${item.step}`}
                  className="md:col-span-3 cursor-pointer"
                >
                  <span className="font-mono text-slate-400 mr-2 tabular-nums">
                    {String(item.step).padStart(2, '0')}.
                  </span>
                  <span className="font-mono font-semibold text-slate-900">{item.parameter}</span>
                </label>
                <div className="md:col-span-4 text-slate-900">
                  <span className="text-slate-500">Должно стоять: </span>
                  <strong className="font-medium">{item.expectedValue}</strong>
                </div>
                <div className="md:col-span-5 text-slate-600 space-y-1">
                  <div>{item.ifDifferent}</div>
                  {item.relatedParamIds && item.relatedParamIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onJumpToReference(item.relatedParamIds![0].split('#')[0])}
                      className="font-mono text-[11px] text-sky-700 hover:underline cursor-pointer"
                    >
                      Открыть в справочнике →
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Проверка коррекции на воздухе</h2>
          <p className="text-xs text-slate-600">
            Прогоните короткий конус на воздухе без заготовки и посмотрите по экрану координат, появилось ли смещение на радиус R:
          </p>
          <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
            <code>{AIR_CUT_TEST_PROGRAM}</code>
          </pre>
        </section>

        <section className="bg-amber-50/50 border border-amber-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-950">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <h2 className="text-sm font-bold">Что НЕ проверено на станке (честный список)</h2>
          </div>
          <ul className="space-y-2 text-xs text-amber-950 list-disc pl-5 leading-relaxed">
            {UNVERIFIED_ITEMS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

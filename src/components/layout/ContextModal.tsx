import { X, Check } from 'lucide-react';
import type { ControllerId, MachineId, ResolvedContext } from '../../types/cnc';
import { CONTROLLER_LIST } from '../../data/controllers/revisions';
import { MACHINE_LIST } from '../../data/machines/profiles';

interface Props {
  open: boolean;
  onClose: () => void;
  ctx: ResolvedContext;
  onSelectController: (id: ControllerId) => void;
  onSelectMachine: (id: MachineId) => void;
}

export function ContextModal({ open, onClose, ctx, onSelectController, onSelectMachine }: Props) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="machine-modal-title"
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-[#faf8f4] border border-stone-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="px-6 py-4 bg-white border-b border-stone-200 flex items-center justify-between">
          <div>
            <h2 id="machine-modal-title" className="text-lg font-extrabold text-stone-950">
              Тип станка, производитель (OEM) и стойка ЧПУ
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Один и тот же тип станка разные производители настраивают по-разному. Все примеры, G-код и схемы сразу перестраиваются под выбранную конфигурацию.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно настроек"
            className="p-2 rounded-xl text-stone-500 hover:text-stone-950 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Machine Kind + OEM Model Picker */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              1. Тип станка и настройка производителя (OEM)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MACHINE_LIST.map((m) => {
                const active = m.id === ctx.machine.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMachine(m.id)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-2 ${
                      active
                        ? 'bg-emerald-50/70 border-emerald-600 shadow-xs'
                        : 'bg-white border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wide text-stone-500">
                          {m.kindLabel}
                        </div>
                        <div className="font-extrabold text-sm text-stone-950 mt-0.5">
                          {m.oemLabel}
                        </div>
                      </div>
                      {active && (
                        <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-stone-600 leading-relaxed">{m.description}</div>
                    <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-800">+Z {m.demo.zPlusWord}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold">{m.outerContourComp}</span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">T={m.primaryTipNumber}</span>
                      <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-800">R{m.defaultNoseRadiusMm}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Controller Picker */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              2. Стойка ЧПУ FANUC
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CONTROLLER_LIST.map((c) => {
                const active = c.id === ctx.controller.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectController(c.id)}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-800 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    <div className="font-bold text-sm">{c.shortName}</div>
                    <div className={`text-[11px] mt-1 leading-snug ${active ? 'text-stone-300' : 'text-stone-500'}`}>
                      {c.summary}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active OEM specifics */}
          <section className="bg-white border border-stone-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-bold text-stone-900">
              Особенности настройки «{ctx.machine.kindLabel} · {ctx.machine.oemLabel}»:
            </div>
            <ul className="space-y-1.5 text-xs text-stone-700 list-disc pl-4">
              {ctx.machine.oemOverrides.map((ov) => (
                <li key={ov.target}>
                  <strong className="text-stone-900">{ov.target}:</strong> {ov.machineBehavior}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="px-6 py-3.5 bg-white border-t border-stone-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 cursor-pointer"
          >
            Применить и продолжить
          </button>
        </div>
      </div>
    </div>
  );
}

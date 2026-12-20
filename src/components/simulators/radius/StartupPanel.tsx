import { useState } from 'react';
import type { ResolvedContext } from '../../../types/cnc';
import { resolveStartupType } from '../../../math/radiusComp';

interface Props {
  ctx: ResolvedContext;
}

export function StartupPanel({ ctx }: Props) {
  const [suvBit, setSuvBit] = useState<0 | 1>(0);
  const [supBit, setSupBit] = useState<0 | 1>(0);
  const startup = resolveStartupType(suvBit, supBit);
  const compCode = ctx.machine.outerContourComp;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
        <svg viewBox="0 0 500 260" className="w-full h-auto" role="img" aria-label="Типы пуска A, B и C">
          <polyline points="80,210 210,110 420,110" fill="none" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="80" cy="210" r="4" fill="#0f172a" />
          <circle cx="210" cy="110" r="4" fill="#0f172a" />
          <text x="68" y="232" className="fill-slate-600 text-[11px] font-mono">Старт</text>
          <text x="200" y="132" className="fill-slate-600 text-[11px] font-mono">Угол контура</text>

          {startup.type === 'A' && (
            <>
              <polyline points="80,210 210,75 420,75" fill="none" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="6 4" />
              <line x1="210" y1="110" x2="210" y2="75" stroke="#0284c7" strokeWidth="2" />
              <text x="20" y="28" className="fill-slate-900 text-xs font-semibold">
                Тип A (SUV=0, SUP=0): один вектор перпендикулярно следующему кадру
              </text>
            </>
          )}
          {startup.type === 'B' && (
            <>
              <polyline points="80,210 185,82 210,75 420,75" fill="none" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="6 4" />
              <line x1="210" y1="110" x2="185" y2="82" stroke="#0284c7" strokeWidth="2" />
              <line x1="210" y1="110" x2="210" y2="75" stroke="#0284c7" strokeWidth="2" />
              <text x="20" y="28" className="fill-slate-900 text-xs font-semibold">
                Тип B (SUV=0, SUP=1): два вектора — обход шире, безопаснее снаружи
              </text>
            </>
          )}
          {startup.type === 'C' && (
            <>
              <line x1="80" y1="210" x2="80" y2="175" stroke="#dc2626" strokeWidth="3" />
              <polyline points="80,175 190,75 420,75" fill="none" stroke="#dc2626" strokeWidth="2.2" strokeDasharray="6 4" />
              <circle cx="80" cy="175" r="5" fill="#dc2626" />
              <text x="92" y="180" className="fill-red-700 text-[11px] font-mono font-semibold">
                ← сдвиг на R прямо в кадре {compCode} ;
              </text>
              <text x="20" y="28" className="fill-red-700 text-xs font-semibold">
                Тип C (SUV=1): отдельный {compCode} ; реально двигает инструмент в воздухе!
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSuvBit(suvBit === 0 ? 1 : 0)}
            className={`p-3 rounded-lg border text-left cursor-pointer ${
              suvBit === 1 ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="font-mono text-xs text-slate-500">5003#1 SUV</div>
            <div className="font-mono text-base font-bold text-slate-900 mt-0.5">= {suvBit}</div>
          </button>
          <button
            type="button"
            onClick={() => setSupBit(supBit === 0 ? 1 : 0)}
            className={`p-3 rounded-lg border text-left cursor-pointer ${
              supBit === 1 ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-white'
            }`}
          >
            <div className="font-mono text-xs text-slate-500">5003#0 SUP</div>
            <div className="font-mono text-base font-bold text-slate-900 mt-0.5">= {supBit}</div>
          </button>
        </div>
        <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2 text-xs">
          <div className="font-semibold text-slate-900">Активный тип пуска: Тип {startup.type}</div>
          <p className="text-slate-700">{startup.vectorSummary}</p>
          <p className={startup.standaloneG41MovesTool ? 'text-amber-800 font-medium' : 'text-emerald-800'}>
            {startup.practicalWarning}
          </p>
        </div>
      </div>
    </div>
  );
}

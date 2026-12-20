import { useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import { simulateG71Passes } from '../../math/cyclesAndCss';

interface Props {
  ctx: ResolvedContext;
}

export function CyclesG71Sim({ ctx }: Props) {
  const [depthD, setDepthD] = useState(0.2);
  const [allowanceU, setAllowanceU] = useState(0.1);
  const [cycleType, setCycleType] = useState<'I' | 'II'>('I');
  const [hasPocket, setHasPocket] = useState(false);
  const [compInside, setCompInside] = useState(false);
  const [nt1Bit, setNt1Bit] = useState<0 | 1>(0);
  const [nt2Bit, setNt2Bit] = useState<0 | 1>(0);

  const sim = simulateG71Passes({
    stockDiameter: 3.2,
    depthOfCutRadius: depthD,
    retractE: 0.1,
    allowanceU,
    allowanceW: 0.02,
    type: cycleType,
    hasPocket,
    compInsideProfile: compInside,
    nt1Bit,
    nt2Bit,
    noseRadiusMm: ctx.machine.defaultNoseRadiusMm,
  });

  const scaleZ = 75;
  const scaleR = 120;
  const ox = 55;
  const baseY = 235;
  const toX = (z: number) => ox + z * scaleZ;
  const toY = (dia: number) => baseY - (dia / 2) * scaleR;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">
          Симулятор цикла G71 + G70: проходы, Тип I/II и ловушка 5106#2 NT1 = 1
        </h3>
        <span className="font-mono text-xs text-slate-500">
          Проходов: {sim.passes.length} · Δd={depthD.toFixed(2)} · U={allowanceU.toFixed(2)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
            <svg viewBox="0 0 460 255" className="w-full h-auto" role="img" aria-label="Точная траектория черновых проходов цикла G71">
              {/* Stock silhouette Ø3.2 */}
              <rect
                x={toX(0)}
                y={toY(3.2)}
                width={toX(4.45) - toX(0)}
                height={baseY - toY(3.2)}
                fill="#e2e8f0"
                fillOpacity="0.45"
                stroke="#cbd5e1"
              />
              {/* Centerline */}
              <line x1="25" y1={baseY} x2="435" y2={baseY} stroke="#94a3b8" strokeDasharray="8 4 2 4" />

              {/* Finish contour */}
              <polyline
                points={`${toX(0)},${toY(2.25)} ${toX(3.4688)},${toY(2.25)} ${toX(4.35)},${toY(2.98)} ${toX(4.45)},${toY(2.98)} ${toX(4.45)},${toY(3.2)}`}
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.4"
              />

              {/* Roughing passes computed by math engine */}
              {!sim.alarmCode &&
                sim.passes.map((p) => (
                  <g key={p.passIndex}>
                    <line
                      x1={toX(p.zStart)}
                      y1={toY(p.xDiameter)}
                      x2={toX(p.zEnd)}
                      y2={toY(p.xDiameter)}
                      stroke="#0284c7"
                      strokeWidth="1.8"
                    />
                    <line
                      x1={toX(p.zEnd)}
                      y1={toY(p.xDiameter)}
                      x2={toX(p.retractZ)}
                      y2={toY(p.retractX)}
                      stroke="#0284c7"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                  </g>
                ))}

              {/* Start point A */}
              <circle cx={toX(0)} cy={toY(3.2)} r="5" fill="#dc2626" />
              <text x={toX(0) - 6} y={toY(3.2) - 8} className="fill-red-700 text-[11px] font-mono font-semibold">
                A (X3.2 Z0)
              </text>
              <text x="16" y="22" className="fill-slate-700 text-xs font-medium">
                Синие линии: черновые проходы G71 · Чёрная линия: чистовой контур G70
              </text>
            </svg>
          </div>

          {sim.alarmCode && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
              <div className="font-mono font-bold">АВАРИЯ {sim.alarmCode}</div>
              <p className="mt-1">{sim.alarmMessage}</p>
            </div>
          )}

          {!sim.alarmCode && sim.nt1SilentDiameterErrorMm > 0 && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-950">
              <div className="font-mono font-bold">
                СКРЫТЫЙ БРАК БЕЗ АВАРИИ (5106#2 NT1 = 1)
              </div>
              <p className="mt-1">
                Стойка молча проигнорировала G41 внутри профиля P…Q. Ошибка на конусе по диаметру:{' '}
                <strong className="font-mono tabular-nums">+{sim.nt1SilentDiameterErrorMm.toFixed(4)} мм</strong> при R={ctx.machine.defaultNoseRadiusMm}.
              </p>
            </div>
          )}

          {!sim.alarmCode && sim.nt1SilentDiameterErrorMm === 0 && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <strong>Цикл корректен:</strong> G71 снимет припуск за {sim.passes.length} проходов и оставит U{allowanceU.toFixed(2)} / W0.02 под чистовой G70.
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-3.5">
          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Глубина реза на сторону Δd (U / пар. 5132)</span>
              <span className="font-mono tabular-nums">{depthD.toFixed(2)} мм</span>
            </div>
            <input type="range" min={0.05} max={0.4} step={0.05} value={depthD} onChange={(e) => setDepthD(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Припуск на чистовую G70 (U по диаметру)</span>
              <span className="font-mono tabular-nums">{allowanceU.toFixed(2)} мм</span>
            </div>
            <input type="range" min={0} max={0.3} step={0.02} value={allowanceU} onChange={(e) => setAllowanceU(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCycleType('I')}
              className={`px-3 py-2 text-xs font-medium rounded-lg border ${
                cycleType === 'I' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              Тип I (N10 G01 X2.25)
            </button>
            <button
              type="button"
              onClick={() => setCycleType('II')}
              className={`px-3 py-2 text-xs font-medium rounded-lg border ${
                cycleType === 'II' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              Тип II (N10 G01 X2.25 W0)
            </button>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-3">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={hasPocket} onChange={(e) => setHasPocket(e.target.checked)} className="rounded border-slate-300 text-sky-600" />
              <span>В контуре есть выемка по X (проверка PS0064 для Типа I)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={compInside} onChange={(e) => setCompInside(e.target.checked)} className="rounded border-slate-300 text-sky-600" />
              <span>Поставить G41 внутри профиля P…Q</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setNt1Bit(nt1Bit === 0 ? 1 : 0)}
              className={`p-2.5 rounded-lg border text-left font-mono text-xs ${
                nt1Bit === 1 ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-slate-50'
              }`}
            >
              5106#2 NT1 = <strong>{nt1Bit}</strong>
            </button>
            <button
              type="button"
              onClick={() => setNt2Bit(nt2Bit === 0 ? 1 : 0)}
              className={`p-2.5 rounded-lg border text-left font-mono text-xs ${
                nt2Bit === 1 ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-slate-50'
              }`}
            >
              5106#3 NT2 = <strong>{nt2Bit}</strong>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

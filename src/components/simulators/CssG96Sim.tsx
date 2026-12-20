import { useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import { computeCssRpm, generateCssCurve } from '../../math/cyclesAndCss';

interface Props {
  ctx: ResolvedContext;
}

export function CssG96Sim({ ctx }: Props) {
  const [mode, setMode] = useState<'G96' | 'G97'>('G96');
  const [speedV, setSpeedV] = useState(100);
  const [g50Limit, setG50Limit] = useState(ctx.machine.maxSpindleRpm);
  const [probeDia, setProbeDia] = useState(2.25);
  const [sscEnabled, setSscEnabled] = useState(true);

  const curve = generateCssCurve({
    minD: 0.8,
    maxD: 20,
    steps: 60,
    surfaceSpeedMMin: speedV,
    g50MaxRpm: g50Limit,
    param3772MaxRpm: 8000,
    sscEnabled,
    mode,
    g97ConstantRpm: 3000,
  });

  const probe = computeCssRpm({
    diameterMm: probeDia,
    surfaceSpeedMMin: speedV,
    g50MaxRpm: g50Limit,
    param3772MaxRpm: 8000,
    sscEnabled,
    mode,
    g97ConstantRpm: 3000,
  });

  const maxY = 12000;
  const toX = (d: number) => 55 + ((d - 0.8) / (20 - 0.8)) * 375;
  const toY = (rpm: number) => 225 - (Math.min(maxY, rpm) / maxY) * 185;

  const reqPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.diameterMm).toFixed(1)} ${toY(pt.requiredRpm).toFixed(1)}`)
    .join(' ');
  const actPath = curve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(pt.diameterMm).toFixed(1)} ${toY(pt.actualRpm).toFixed(1)}`)
    .join(' ');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">
          Кривая постоянной скорости резания G96 vs потолок оборотов G50 S
        </h3>
        <span className="font-mono text-xs text-slate-500">n = 1000 · V / (π · D)</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
          <svg viewBox="0 0 460 260" className="w-full h-auto" role="img" aria-label="График оборотов шпинделя от диаметра при G96">
            {/* Axes */}
            <line x1="55" y1="225" x2="438" y2="225" stroke="#334155" strokeWidth="1.5" />
            <line x1="55" y1="30" x2="55" y2="225" stroke="#334155" strokeWidth="1.5" />
            <text x="382" y="246" className="fill-slate-600 text-[11px] font-mono">Диаметр Ø, мм</text>
            <text x="12" y="26" className="fill-slate-600 text-[11px] font-mono">об/мин</text>

            {/* Ceiling line G50 S */}
            <line
              x1="55"
              y1={toY(g50Limit)}
              x2="435"
              y2={toY(g50Limit)}
              stroke="#d97706"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text x="345" y={toY(g50Limit) - 6} className="fill-amber-700 text-[11px] font-mono font-semibold">
              G50 S{g50Limit}
            </text>

            {/* Theoretical CSS dashed blue */}
            <path d={reqPath} fill="none" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 4" />
            {/* Actual spindle RPM solid red */}
            <path d={actPath} fill="none" stroke="#dc2626" strokeWidth="2.5" />

            {/* Probe marker */}
            <line x1={toX(probeDia)} y1="35" x2={toX(probeDia)} y2="225" stroke="#64748b" strokeDasharray="2 3" />
            <circle cx={toX(probeDia)} cy={toY(probe.actualRpm)} r="5.5" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
            <text x={Math.min(350, toX(probeDia) + 8)} y={Math.max(50, toY(probe.actualRpm) - 8)} className="fill-slate-900 text-[11px] font-mono font-semibold">
              Ø{probeDia.toFixed(2)} → {Math.round(probe.actualRpm)} об/мин
            </text>
          </svg>
        </div>

        <div className="lg:col-span-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('G96')}
              className={`px-3 py-2 text-xs font-medium rounded-lg border ${
                mode === 'G96' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              G96 (CSS, м/мин)
            </button>
            <button
              type="button"
              onClick={() => setMode('G97')}
              className={`px-3 py-2 text-xs font-medium rounded-lg border ${
                mode === 'G97' ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              G97 (постоянные 3000)
            </button>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Скорость резания V (G96 S)</span>
              <span className="font-mono tabular-nums">{speedV} м/мин</span>
            </div>
            <input type="range" min={40} max={200} step={10} value={speedV} onChange={(e) => setSpeedV(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Потолок оборотов (G50 S / 3772)</span>
              <span className="font-mono tabular-nums">{g50Limit} об/мин</span>
            </div>
            <input type="range" min={1500} max={8000} step={500} value={g50Limit} onChange={(e) => setG50Limit(Number(e.target.value))} className="w-full accent-amber-600" />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-700">Текущий диаметр детали ØD</span>
              <span className="font-mono tabular-nums">Ø{probeDia.toFixed(2)} мм</span>
            </div>
            <input type="range" min={1} max={20} step={0.25} value={probeDia} onChange={(e) => setProbeDia(Number(e.target.value))} className="w-full accent-red-600" />
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={sscEnabled} onChange={(e) => setSscEnabled(e.target.checked)} className="rounded border-slate-300 text-sky-600" />
            <span>Параметр 8133#0 SSC = 1 (опция CSS активна)</span>
          </label>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs tabular-nums space-y-1">
            <div>Требуется по CSS: <strong>{Math.round(probe.requiredRpm).toLocaleString('ru-RU')}</strong> об/мин</div>
            <div>Фактически на шпинделе: <strong className="text-sky-700">{Math.round(probe.actualRpm).toLocaleString('ru-RU')}</strong> об/мин</div>
            {probe.clampedByCeiling && (
              <div className="font-sans text-amber-800 font-medium pt-0.5">
                Упор в потолок G50 S{g50Limit} — на этом диаметре G96 ведёт себя как G97!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

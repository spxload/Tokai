import { useState } from 'react';
import { evaluateInterferenceCheck } from '../../../math/radiusComp';

export function CollisionPanel() {
  const [retractAngle, setRetractAngle] = useState<number>(180);
  const [cnvBit, setCnvBit] = useState<0 | 1>(0);
  const [cncBit, setCncBit] = useState<0 | 1>(0);
  const [cavBit, setCavBit] = useState<0 | 1>(0);

  const collision = evaluateInterferenceCheck({
    angleDeg: retractAngle,
    cnvBit,
    cncBit,
    cavBit,
  });

  const aRad = (retractAngle * Math.PI) / 180;
  const vx = 180 + Math.cos(aRad) * 80;
  const vy = 120 - Math.sin(aRad) * 80;
  const stroke =
    collision.outcome === 'alarm-ps0041'
      ? '#dc2626'
      : collision.outcome === 'avoided'
        ? '#d97706'
        : '#0284c7';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
        <svg viewBox="0 0 360 240" className="w-full h-auto" role="img" aria-label="Запретный сектор 90-270 градусов PS0041">
          <path d="M 180 40 A 80 80 0 0 0 180 200 Z" fill="#fecaca" fillOpacity="0.55" stroke="#dc2626" strokeWidth="1.5" />
          <circle cx="180" cy="120" r="80" fill="none" stroke="#475569" strokeWidth="1.5" />
          <line x1="180" y1="120" x2="290" y2="120" stroke="#0f172a" strokeWidth="2.2" />
          <polygon points="295,120 285,115 285,125" fill="#0f172a" />
          <text x="275" y="108" className="fill-slate-700 text-[11px] font-mono">0° ход</text>
          <text x="170" y="32" className="fill-slate-600 text-[11px] font-mono">90°</text>
          <text x="166" y="218" className="fill-slate-600 text-[11px] font-mono">270°</text>
          <text x="58" y="124" className="fill-red-700 text-[11px] font-mono">180°</text>
          <line x1="180" y1="120" x2={vx} y2={vy} stroke={stroke} strokeWidth="3" />
          <circle cx={vx} cy={vy} r="5" fill={stroke} />
        </svg>
      </div>

      <div className="lg:col-span-6 space-y-4">
        <label className="block space-y-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700">Угол отклонения вектора (отвод назад = 180°)</span>
            <span className="font-mono tabular-nums font-semibold">{retractAngle}°</span>
          </div>
          <input type="range" min={0} max={359} step={5} value={retractAngle} onChange={(e) => setRetractAngle(Number(e.target.value))} className="w-full accent-red-600" />
        </label>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['5008#3 CNV', cnvBit, () => setCnvBit(cnvBit === 0 ? 1 : 0)],
              ['5008#1 CNC', cncBit, () => setCncBit(cncBit === 0 ? 1 : 0)],
              ['19607#5 CAV', cavBit, () => setCavBit(cavBit === 0 ? 1 : 0)],
            ] as const
          ).map(([lbl, val, toggle]) => (
            <button
              key={lbl}
              type="button"
              onClick={toggle}
              className={`p-2.5 rounded-lg border text-left cursor-pointer ${
                val === 1 ? 'border-amber-500 bg-amber-50' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="font-mono text-[11px] text-slate-500">{lbl}</div>
              <div className="font-mono text-sm font-bold text-slate-900">= {val}</div>
            </button>
          ))}
        </div>

        <div
          className={`p-3.5 rounded-lg border text-xs ${
            collision.outcome === 'alarm-ps0041'
              ? 'bg-red-50 border-red-200 text-red-900'
              : collision.outcome === 'unchecked'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {collision.label}
        </div>
      </div>
    </div>
  );
}

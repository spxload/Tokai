import { useState } from 'react';
import type { ResolvedContext } from '../../../types/cnc';
import { computeTaperUndercut } from '../../../math/radiusComp';

interface Props {
  ctx: ResolvedContext;
}

export function UndercutPanel({ ctx }: Props) {
  const [noseR, setNoseR] = useState<number>(ctx.machine.defaultNoseRadiusMm);
  const [angleDeg, setAngleDeg] = useState<number>(22.5);
  const [compEnabled, setCompEnabled] = useState<boolean>(false);

  const undercut = computeTaperUndercut(noseR, angleDeg);
  const rad = (angleDeg * Math.PI) / 180;
  const rPx = Math.max(18, Math.min(72, noseR * 120));
  const pX = 250;
  const pY = 175;
  const dirZ = -ctx.machine.zAxisDirection;
  const lineLen = 135;
  const x1 = pX - dirZ * Math.cos(rad) * lineLen;
  const y1 = pY + Math.sin(rad) * lineLen;
  const x2 = pX + dirZ * Math.cos(rad) * lineLen;
  const y2 = pY - Math.sin(rad) * lineLen;

  const nx = -dirZ * Math.sin(rad);
  const ny = -Math.cos(rad);
  const arcCx = compEnabled ? pX + nx * rPx : pX - dirZ * rPx;
  const arcCy = compEnabled ? pY + ny * rPx : pY - rPx;
  const compCode = ctx.machine.outerContourComp;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
        <svg viewBox="0 0 500 300" className="w-full h-auto" role="img" aria-label="Точная геометрия недореза на конусе">
          <polygon points={`${x1},${y1} ${x2},${y2} ${x2},290 ${x1},290`} fill="#e2e8f0" fillOpacity="0.6" />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0f172a" strokeWidth="2.2" />
          {!compEnabled && (
            <>
              <line x1={pX} y1={pY} x2={arcCx} y2={pY} stroke="#94a3b8" strokeDasharray="3 3" />
              <line x1={pX} y1={pY} x2={pX} y2={arcCy} stroke="#94a3b8" strokeDasharray="3 3" />
            </>
          )}
          {!compEnabled && undercut.normalUndercutMm > 1e-6 && (
            <line
              x1={arcCx - nx * rPx}
              y1={arcCy - ny * rPx}
              x2={arcCx - nx * (rPx + (undercut.normalUndercutMm / noseR) * rPx)}
              y2={arcCy - ny * (rPx + (undercut.normalUndercutMm / noseR) * rPx)}
              stroke="#dc2626"
              strokeWidth="3"
            />
          )}
          <circle
            cx={arcCx}
            cy={arcCy}
            r={rPx}
            fill={compEnabled ? '#0284c7' : '#dc2626'}
            fillOpacity="0.14"
            stroke={compEnabled ? '#0284c7' : '#dc2626'}
            strokeWidth="2.2"
          />
          <circle cx={arcCx} cy={arcCy} r="3" fill={compEnabled ? '#0284c7' : '#dc2626'} />
          <circle cx={pX} cy={pY} r="4.5" fill="#0f172a" stroke="#fff" strokeWidth="1.5" />
          <text x={pX + 10} y={pY + 18} className="fill-slate-800 text-[11px] font-mono">
            P (контур)
          </text>
          <text x="16" y="26" className="fill-slate-800 text-xs font-semibold">
            {compEnabled
              ? `${compCode} ВКЛЮЧЕНА: дуга строго по касательной (недорез 0.000 мм)`
              : `G40 БЕЗ КОРРЕКЦИИ: нормальный недорез δn = ${undercut.normalUndercutMm.toFixed(4)} мм`}
          </text>
          <text x="16" y="45" className="fill-slate-500 text-[11px] font-mono">
            α = {angleDeg.toFixed(1)}° · R = {noseR.toFixed(2)} мм · δn = R·(cos α + sin α − 1)
          </text>
        </svg>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCompEnabled(false)}
              className={`px-3 py-2 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                !compEnabled ? 'bg-red-600 text-white border-red-600' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              G40 (без коррекции)
            </button>
            <button
              type="button"
              onClick={() => setCompEnabled(true)}
              className={`px-3 py-2 text-xs font-medium rounded-lg border whitespace-nowrap cursor-pointer ${
                compEnabled ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {compCode} (с коррекцией)
            </button>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-700 font-medium">Радиус вершины R</span>
              <span className="font-mono tabular-nums text-slate-900">{noseR.toFixed(2)} мм</span>
            </div>
            <input type="range" min={0.05} max={0.8} step={0.05} value={noseR} onChange={(e) => setNoseR(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-700 font-medium">Угол конуса α от оси Z</span>
              <span className="font-mono tabular-nums text-slate-900">{angleDeg.toFixed(1)}°</span>
            </div>
            <input type="range" min={0} max={90} step={0.5} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="w-full accent-sky-600" />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                [0, '0° Цилиндр'],
                [22.5, '22.5° Конус 45°'],
                [45, '45° Фаска'],
                [90, '90° Торец'],
              ].map(([val, lbl]) => (
                <button
                  key={String(val)}
                  type="button"
                  onClick={() => setAngleDeg(Number(val))}
                  className="text-[11px] font-mono px-2 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 font-mono text-xs tabular-nums">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 font-sans text-[11px]">Недорез по нормали δn</div>
            <div className={`text-sm font-semibold mt-0.5 ${!compEnabled && undercut.normalUndercutMm > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {(compEnabled ? 0 : undercut.normalUndercutMm).toFixed(4)} мм
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-slate-500 font-sans text-[11px]">Ошибка на диаметр ΔX</div>
            <div className={`text-sm font-semibold mt-0.5 ${!compEnabled && undercut.diameterErrorMm > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
              {(compEnabled ? 0 : undercut.diameterErrorMm).toFixed(4)} мм
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

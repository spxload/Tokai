import { useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import {
  resolveChamferDirectMode,
  solveDirectProgFormat2,
} from '../../math/directProg';

interface Props {
  ctx: ResolvedContext;
}

export function DirectProgSim({ ctx }: Props) {
  const [x1, setX1] = useState(2.25);
  const [x3, setX3] = useState(2.98);
  const [z3, setZ3] = useState(4.35);
  const [angleA, setAngleA] = useState(22.5);
  const [chamferC, setChamferC] = useState(0.05);
  const [crdBit, setCrdBit] = useState<0 | 1>(1);
  const [ccrBit, setCcrBit] = useState<0 | 1>(0);

  const solved = solveDirectProgFormat2({
    x1Diameter: x1,
    x3Diameter: x3,
    z3,
    angleDeg: angleA,
    chamferC,
  });

  const mode = resolveChamferDirectMode({
    p8134_2_ccr: 1,
    p8137_2_ndd: 0,
    p3453_0_crd: crdBit,
    p3405_4_ccr: ccrBit,
  });

  // Map mm -> SVG coordinates linearly (Z along horizontal, radius X/2 vertical)
  const scaleZ = 75;
  const scaleR = 110;
  const originX = 65;
  const baseY = 235;
  const pt1X = originX;
  const pt1Y = baseY - (x1 / 2) * scaleR;
  const pt2X = originX + Math.max(0.2, solved.z2BreakPoint) * scaleZ;
  const pt2Y = pt1Y;
  const pt3X = originX + z3 * scaleZ;
  const pt3Y = baseY - (x3 / 2) * scaleR;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">
          Решатель прямого программирования (Формат 2) и переключатель битов CRD / CCR
        </h3>
        <span className="font-mono text-xs text-slate-500">
          {ctx.machine.shortName} · табл. 4.9 (a)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
            <svg viewBox="0 0 460 265" className="w-full h-auto" role="img" aria-label="Точный расчёт пересечения двух прямых">
              {/* Centerline */}
              <line x1="30" y1={baseY} x2="435" y2={baseY} stroke="#94a3b8" strokeDasharray="8 4 2 4" />
              <text x="415" y={baseY - 6} className="fill-slate-500 text-[10px] font-mono">Ось Z</text>

              {/* Part silhouette */}
              <polygon
                points={`${pt1X},${baseY} ${pt1X},${pt1Y} ${pt2X},${pt2Y} ${pt3X},${pt3Y} ${pt3X},${baseY}`}
                fill="#0284c7"
                fillOpacity="0.1"
              />
              <polyline
                points={`${pt1X},${pt1Y} ${pt2X},${pt2Y} ${pt3X},${pt3Y}`}
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.4"
              />

              {/* Computed break point (X2, Z2) */}
              <circle cx={pt2X} cy={pt2Y} r="6" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
              <line x1={pt2X} y1={pt2Y} x2={pt2X} y2={baseY} stroke="#dc2626" strokeDasharray="3 3" />
              <text x={pt2X} y={baseY + 16} textAnchor="middle" className="fill-red-700 text-[11px] font-mono font-semibold">
                Z2 = {solved.z2BreakPoint.toFixed(4)}
              </text>

              {/* End point (X3, Z3) */}
              <circle cx={pt3X} cy={pt3Y} r="5" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
              <text x={pt3X - 8} y={pt3Y - 10} textAnchor="end" className="fill-sky-800 text-[11px] font-mono font-semibold">
                X{x3.toFixed(2)} Z{z3.toFixed(2)}
              </text>

              {/* Start cylinder label */}
              <text x={pt1X + 6} y={pt1Y - 8} className="fill-slate-700 text-[11px] font-mono">
                Ø{x1.toFixed(2)} (,A0)
              </text>
              <text x={(pt2X + pt3X) / 2 + 8} y={(pt2Y + pt3Y) / 2 + 12} className="fill-slate-700 text-[11px] font-mono">
                ,A{angleA.toFixed(1)}°
              </text>
            </svg>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs leading-relaxed">
            <div className="text-slate-400 mb-1">(Прямое программирование — стойка считает Z2 сама)</div>
            <div>G1 ,A0{chamferC > 0 ? ` ,C${chamferC.toFixed(2)}` : ''} F0.05 ;</div>
            <div>
              X{x3.toFixed(2)} Z{z3.toFixed(2)} ,A{angleA.toFixed(1)} ;
            </div>
            <div className="text-sky-300 mt-2">
              Δr = ({x3.toFixed(2)} − {x1.toFixed(2)}) / 2 = {solved.deltaRadiusMm.toFixed(4)} · ΔZ = {solved.deltaZMm.toFixed(4)} · Z2 = {solved.z2BreakPoint.toFixed(4)} мм
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3.5">
          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-700 font-medium">Диаметр цилиндра ØX1</span>
              <span className="font-mono tabular-nums">{x1.toFixed(2)} мм</span>
            </div>
            <input type="range" min={1.5} max={2.8} step={0.05} value={x1} onChange={(e) => setX1(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-700 font-medium">Конечный диаметр ØX3</span>
              <span className="font-mono tabular-nums">{x3.toFixed(2)} мм</span>
            </div>
            <input type="range" min={2.5} max={3.6} step={0.02} value={x3} onChange={(e) => setX3(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-700 font-medium">Угол конуса ,A (половина угла на диаметр)</span>
              <span className="font-mono tabular-nums">{angleA.toFixed(1)}°</span>
            </div>
            <input type="range" min={10} max={45} step={0.5} value={angleA} onChange={(e) => setAngleA(Number(e.target.value))} className="w-full accent-sky-600" />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-700 font-medium">Фаска в углу ,C (проверка PS0055)</span>
              <span className="font-mono tabular-nums">{chamferC.toFixed(2)} мм</span>
            </div>
            <input type="range" min={0} max={1.2} step={0.05} value={chamferC} onChange={(e) => setChamferC(Number(e.target.value))} className="w-full accent-amber-600" />
          </label>

          {solved.chamferAlarmPS0055 && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
              Авария PS0055: фаска {chamferC.toFixed(2)} мм превышает допустимый ход ({solved.chamferMaxAllowed.toFixed(2)} мм)!
            </div>
          )}

          <div className="border-t border-slate-200 pt-3 space-y-2">
            <div className="text-xs font-medium text-slate-700">Проверка конфликта битов (Вариант A vs B)</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCrdBit(crdBit === 0 ? 1 : 0)}
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 text-left font-mono text-xs"
              >
                3453#0 CRD = <strong>{crdBit}</strong>
              </button>
              <button
                type="button"
                onClick={() => setCcrBit(ccrBit === 0 ? 1 : 0)}
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 text-left font-mono text-xs"
              >
                3405#4 CCR = <strong>{ccrBit}</strong>
              </button>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="font-semibold text-slate-900">
                {mode.activeFunction === 'direct-programming'
                  ? 'Активно: Прямое программирование (Вариант A)'
                  : 'Активно: Фаска и скругление (Вариант B)'}
              </div>
              <div className="font-mono text-[11px] text-sky-800">{mode.syntaxExample}</div>
              <div className="text-slate-600">
                MDI: {mode.worksInMdi ? 'Работает' : 'ЗАПРЕЩЕНО (ошибка)'} · Вектор I/K:{' '}
                {mode.ijkFreeForCompVector ? 'свободны' : 'заняты'}
              </div>
              {mode.conflictWarning && <div className="text-amber-800 font-medium">{mode.conflictWarning}</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

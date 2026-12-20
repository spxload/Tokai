import { useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import {
  TOOL_TIP_VECTORS,
  computeTwoEdgeOffsets,
  resolveCompensationPolarity,
} from '../../math/kinematics';

interface Props {
  ctx: ResolvedContext;
}

export function KinematicsSim({ ctx }: Props) {
  const [selectedTip, setSelectedTip] = useState<number>(ctx.machine.primaryTipNumber);
  const [negativeR, setNegativeR] = useState(false);
  const [crossedCenter, setCrossedCenter] = useState(false);
  const [activeEdge, setActiveEdge] = useState<'left' | 'right'>('left');

  const zSign = ctx.machine.zAxisDirection; // -1 Swiss (+Z left), +1 Chuck (+Z right)
  const polarity = resolveCompensationPolarity({
    zAxisDirection: zSign,
    negativeRadiusOffset: negativeR,
    crossedCenter,
  });
  const twoEdge = computeTwoEdgeOffsets(0, ctx.machine.insertWidthMm, ctx.machine.defaultNoseRadiusMm, zSign);
  const tipMeta = TOOL_TIP_VECTORS.find((t) => t.tipNumber === selectedTip) ?? TOOL_TIP_VECTORS[3];

  const cx = 190;
  const cy = 155;
  const radiusPx = 74;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-slate-200 rounded-xl p-5">
      <div className="lg:col-span-7 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-base font-semibold text-slate-900">
            Кинематика осей, 8 вершин (рис. 5.2.2) и 2 кромки пластины
          </h3>
          <span className="font-mono text-xs text-slate-600 tabular-nums">
            {zSign === -1 ? '+X ↑ · +Z ←' : '+X ↑ · +Z →'}
          </span>
        </div>

        <div className="drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
          <svg
            viewBox="0 0 520 310"
            className="w-full h-auto"
            role="img"
            aria-label="Схема 8 направлений вершины воображаемого инструмента и двух кромок пластины"
          >
            {/* Coordinate axes (mirror along Z based on active machine) */}
            <line x1={cx} y1={285} x2={cx} y2={25} stroke="#334155" strokeWidth="1.75" />
            <polygon points={`${cx},20 ${cx - 5},32 ${cx + 5},32`} fill="#334155" />
            <text x={cx + 10} y={32} className="fill-slate-800 text-xs font-mono font-semibold">+X</text>

            <line x1={55} y1={cy} x2={325} y2={cy} stroke="#334155" strokeWidth="1.75" />
            {zSign === 1 ? (
              <>
                <polygon points="330,155 318,150 318,160" fill="#334155" />
                <text x="315" y="143" className="fill-slate-800 text-xs font-mono font-semibold">+Z</text>
                <text x="52" y="143" className="fill-slate-500 text-xs font-mono">−Z</text>
              </>
            ) : (
              <>
                <polygon points="50,155 62,150 62,160" fill="#334155" />
                <text x="52" y="143" className="fill-slate-800 text-xs font-mono font-semibold">+Z</text>
                <text x="312" y="143" className="fill-slate-500 text-xs font-mono">−Z</text>
              </>
            )}

            {/* Nose arc circle */}
            <circle cx={cx} cy={cy} r={radiusPx} fill="#ffffff" fillOpacity="0.85" stroke="#0284c7" strokeWidth="2" />
            <circle cx={cx} cy={cy} r={3} fill="#0284c7" />

            {/* 8 Tip vectors mapped accurately to machine +Z direction */}
            {TOOL_TIP_VECTORS.map((tip) => {
              const norm = tip.dx !== 0 && tip.dz !== 0 ? 1 : 1;
              const px = cx + tip.dz * zSign * radiusPx * norm;
              const py = cy - tip.dx * radiusPx * norm;
              const isSelected = tip.tipNumber === selectedTip;
              const isPrimary = tip.tipNumber === ctx.machine.primaryTipNumber;
              const lx = cx + tip.dz * zSign * (radiusPx + 20);
              const ly = cy - tip.dx * (radiusPx + 18) + 4;
              return (
                <g
                  key={tip.tipNumber}
                  onClick={() => setSelectedTip(tip.tipNumber)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <line
                      x1={cx}
                      y1={cy}
                      x2={px}
                      y2={py}
                      stroke="#dc2626"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}
                  <circle
                    cx={px}
                    cy={py}
                    r={isSelected ? 7.5 : isPrimary ? 6 : 4.5}
                    fill={isSelected ? '#dc2626' : isPrimary ? '#0284c7' : '#334155'}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    className={`font-mono text-xs ${isSelected ? 'fill-red-600 font-bold' : 'fill-slate-700 font-medium'}`}
                  >
                    {tip.tipNumber}
                  </text>
                </g>
              );
            })}

            {/* Right pane inside SVG: two-edge insert 0.5 mm (Fig. 8) */}
            <g transform="translate(362, 52)">
              <text x="0" y="0" className="fill-slate-700 text-xs font-semibold">
                Две кромки (0.5 мм)
              </text>
              <line x1="15" y1="22" x2="125" y2="22" stroke="#64748b" strokeWidth="1" />
              <line x1="15" y1="17" x2="15" y2="27" stroke="#64748b" strokeWidth="1" />
              <line x1="125" y1="17" x2="125" y2="27" stroke="#64748b" strokeWidth="1" />
              <text x="70" y="16" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
                {ctx.machine.insertWidthMm} мм
              </text>

              <rect
                x="15"
                y="34"
                width="110"
                height="58"
                rx="12"
                fill="#f8fafc"
                stroke="#334155"
                strokeWidth="2"
              />
              <circle
                cx="15"
                cy="48"
                r="7"
                fill={activeEdge === 'left' ? '#dc2626' : '#94a3b8'}
                className="cursor-pointer"
                onClick={() => {
                  setActiveEdge('left');
                  setSelectedTip(twoEdge.leftTip);
                }}
              />
              <circle
                cx="125"
                cy="48"
                r="7"
                fill={activeEdge === 'right' ? '#0284c7' : '#94a3b8'}
                className="cursor-pointer"
                onClick={() => {
                  setActiveEdge('right');
                  setSelectedTip(twoEdge.rightTip);
                }}
              />
              <text x="15" y="112" textAnchor="middle" className="fill-slate-800 text-[11px] font-mono">
                T={twoEdge.leftTip}
              </text>
              <text x="125" y="112" textAnchor="middle" className="fill-slate-800 text-[11px] font-mono">
                T={twoEdge.rightTip}
              </text>
              <text x="0" y="142" className="fill-slate-600 text-[11px] font-mono">
                Корр. 11: Z={twoEdge.leftOffsetZ.toFixed(2)}, R={twoEdge.radiusMm}
              </text>
              <text x="0" y="160" className="fill-slate-600 text-[11px] font-mono">
                Корр. 12: Z+{twoEdge.rightOffsetZ.toFixed(2)}, R={twoEdge.radiusMm}
              </text>
              <text x="0" y="190" className="fill-slate-700 text-[11px] font-medium">
                Сторона: <tspan className="font-mono font-bold fill-sky-700">{polarity.effectiveCode}</tspan>
              </text>
              <text x="0" y="208" className="fill-slate-500 text-[10px]">
                {polarity.effectiveCode === 'G41' ? 'Металл справа по ходу' : 'Металл слева по ходу'}
              </text>
            </g>
          </svg>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
            <div className="text-xs text-slate-500">Выбранная вершина (кликните по точке 1–8)</div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-900">{tipMeta.label}</div>
            <div className="mt-1 text-xs text-slate-600">{tipMeta.description}</div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-700">Активная кромка прямой пластины</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveEdge('left');
                  setSelectedTip(twoEdge.leftTip);
                }}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  activeEdge === 'left'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                Корр. 11 · кромка T={twoEdge.leftTip}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveEdge('right');
                  setSelectedTip(twoEdge.rightTip);
                }}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  activeEdge === 'right'
                    ? 'bg-sky-600 text-white border-sky-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                Корр. 12 · кромка T={twoEdge.rightTip}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-200 pt-3">
            <div className="text-xs font-medium text-slate-700">Факторы переворота стороны G41 ↔ G42</div>
            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={negativeR}
                onChange={(e) => setNegativeR(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span>Введён минус в радиусе корректора (R &lt; 0)</span>
            </label>
            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={crossedCenter}
                onChange={(e) => setCrossedCenter(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
              <span>Проход через центр шпинделя (X &lt; 0)</span>
            </label>
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg p-3.5 bg-white space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Итоговая сторона коррекции</span>
            <span className="font-mono font-semibold text-sky-700 text-sm">
              {polarity.effectiveCode} · T={polarity.effectiveTip}
            </span>
          </div>
          {polarity.flipsApplied.length === 0 ? (
            <p className="text-xs text-slate-600">
              Базовая геометрия без переворотов (как на рисунках B-64694RU-1).
            </p>
          ) : (
            <ul className="space-y-1 text-xs text-slate-700">
              {polarity.flipsApplied.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

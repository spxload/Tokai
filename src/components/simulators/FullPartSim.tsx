import { useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';

interface Props {
  ctx: ResolvedContext;
}

interface ProgramStep {
  code: string;
  xDia: number;
  z: number;
  mode: string;
  note: string;
}

const STEPS: ProgramStep[] = [
  { code: 'G0 X3.4 Z0.05 ;', xDia: 3.4, z: 0.05, mode: 'G97 S3000 · G40', note: 'Подвод к черновому торцу (припуск 0.05 мм). У центра CSS бесполезен.' },
  { code: 'G1 X-0.4 F0.03 ;', xDia: -0.4, z: 0.05, mode: 'G97 · G40', note: 'Черновой торец с перебегом за центр 0.2 мм на радиус, строго без G41.' },
  { code: 'G0 X3.4 ; Z0 ;', xDia: 3.4, z: 0, mode: 'G97 · G40', note: 'Отвод и выход на чистовой торец Z0.' },
  { code: 'G1 X-0.4 F0.02 ;', xDia: -0.4, z: 0, mode: 'G97 · G40', note: 'Чистовой торец в размер Z0. На торце радиус вершины не искажает размер.' },
  { code: 'G0 X3.2 Z0 ; (точка A)', xDia: 3.2, z: 0, mode: 'G96 S120 · G41', note: 'Точка A перед G71. Включается G96 и G41 снаружи цикла.' },
  { code: 'G71 P10 Q20 U0.1 W0.02 F0.08 ;', xDia: 2.35, z: 3.45, mode: 'G71 · F0.08 черновая', note: 'Черновой цикл вдоль Z снимает припуск проходами по Δd=0.2, оставляя U0.1 W0.02.' },
  { code: 'N10 G01 X2.25 ; ,A0 ,C0.05 F0.05 ;', xDia: 2.25, z: 3.4688, mode: 'G70 · F0.05 чистовая', note: 'Цилиндр Ø2.25 с фаской ,C0.05 в одном кадре с ,A0. Точку Z=3.4688 стойка находит сама.' },
  { code: 'X2.98 Z4.35 ,A22.5 ;', xDia: 2.98, z: 4.35, mode: 'G70 · G41 активна', note: 'Конус 45° на диаметр (,A22.5). Здесь работает коррекция на радиус R0.05.' },
  { code: 'Z4.45 ; N20 X3.2 ; G40 ;', xDia: 3.2, z: 4.45, mode: 'G40 · завершение', note: 'Выход по цилиндру Ø2.98 до Z4.45, подъём на Ø3.2 и безопасная отмена коррекции G40.' },
];

export function FullPartSim({ ctx }: Props) {
  const [stepIdx, setStepIdx] = useState(6);
  const step = STEPS[stepIdx];

  const ox = 70;
  const baseY = 220;
  const scaleZ = 76;
  const scaleR = 115;
  const toX = (z: number) => ox + z * scaleZ;
  const toY = (dia: number) => baseY - (dia / 2) * scaleR;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">
          Покадровая симуляция готовой детали Ø2.25 → конус 45° → Ø2.98 (рис. 18)
        </h3>
        <span className="font-mono text-xs text-slate-500">
          Шаг {stepIdx + 1} / {STEPS.length} · {ctx.machine.shortName}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          <div className="drafting-grid rounded-lg border border-slate-200 bg-slate-50/70 p-2">
            <svg viewBox="0 0 460 250" className="w-full h-auto" role="img" aria-label="Эскиз готовой детали и положение резца">
              <line x1="30" y1={baseY} x2="435" y2={baseY} stroke="#94a3b8" strokeDasharray="8 4 2 4" />
              <line x1={toX(0)} y1="25" x2={toX(0)} y2={baseY + 12} stroke="#475569" strokeWidth="1.2" />

              {/* Part body */}
              <polygon
                points={`${toX(0)},${baseY} ${toX(0)},${toY(2.25)} ${toX(3.4688)},${toY(2.25)} ${toX(4.35)},${toY(2.98)} ${toX(4.45)},${toY(2.98)} ${toX(4.45)},${baseY}`}
                fill="#0284c7"
                fillOpacity="0.12"
                stroke="#0f172a"
                strokeWidth="2.2"
              />

              {/* Dimension labels */}
              <text x={toX(1.7)} y={toY(2.25) - 8} textAnchor="middle" className="fill-slate-700 text-[11px] font-mono">Ø2.25</text>
              <text x={toX(4.15)} y={toY(2.98) - 8} textAnchor="middle" className="fill-slate-700 text-[11px] font-mono">Ø2.98</text>
              <text x={toX(3.4688)} y={baseY + 18} textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">Z3.47</text>
              <text x={toX(4.35)} y={baseY + 18} textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">Z4.35</text>

              {/* Active tool nose marker */}
              <circle
                cx={toX(step.z)}
                cy={toY(step.xDia)}
                r="6.5"
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text x="16" y="22" className="fill-slate-800 text-xs font-mono font-semibold">
                {step.mode} · X{step.xDia.toFixed(2)} Z{step.z.toFixed(3)}
              </text>
            </svg>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={stepIdx === 0}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-800 disabled:opacity-40"
            >
              ← Шаг назад
            </button>
            <button
              type="button"
              onClick={() => setStepIdx(0)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700"
            >
              Сброс
            </button>
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
              disabled={stepIdx === STEPS.length - 1}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-sky-600 text-white disabled:opacity-40"
            >
              Шаг вперёд →
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-2">
          <div className="max-h-[210px] overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
            {STEPS.map((s, idx) => (
              <button
                key={s.code}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`w-full text-left px-3 py-2 font-mono text-xs transition-colors ${
                  idx === stepIdx ? 'bg-sky-50 text-sky-900 font-semibold' : 'bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="text-slate-400 mr-2">{String(idx + 1).padStart(2, '0')}</span>
                {s.code}
              </button>
            ))}
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed">
            {step.note}
          </div>
        </div>
      </div>
    </div>
  );
}

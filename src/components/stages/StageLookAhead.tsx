import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { evaluateLookAheadRule } from '../../math/radiusComp';
import { BlueprintViewport } from './BlueprintViewport';
import { CadInsertSvg } from './CadInsertSvg';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

const NON_MOTION_SAMPLES = [
  'M08          (включить СОЖ)',
  'G04 P100     (пауза 0.1 сек)',
  'S2800        (смена оборотов)',
  '#100 = 1     (запись в макрос)',
  'M51          (обдув воздухом)',
];

export function StageLookAhead({ ctx, preset }: Props) {
  const m = ctx.machine;
  const d = m.demo;
  const [bufferN, setBufferN] = useState(5);
  const [nonMotionM, setNonMotionM] = useState(1);

  useEffect(() => {
    if (!preset) return;
    if (preset.param19625 !== undefined) setBufferN(preset.param19625);
    if (preset.nonMotionCount !== undefined) setNonMotionM(preset.nonMotionCount);
  }, [preset]);

  const check = evaluateLookAheadRule(bufferN, nonMotionM);
  const blocks = [
    { code: `G01 ${m.outerContourComp} X${d.smallDiameterMm} ...`, kind: 'motion' as const, label: 'Пуск в воздухе' },
    { code: `G01 ${d.cylEndZ}`, kind: 'motion' as const, label: 'Цилиндр' },
    ...NON_MOTION_SAMPLES.slice(0, nonMotionM).map((code, i) => ({
      code,
      kind: 'empty' as const,
      label: `Без хода #${i + 1}`,
    })),
    { code: `G01 X${d.largeDiameterMm} ${d.coneEndZ}`, kind: 'target' as const, label: 'Конус' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch min-w-0">
      {/* Left: Warm 826 Drafting Workpiece Corner inside unified BlueprintViewport */}
      <div className="lg:col-span-6 min-w-0">
        <BlueprintViewport
          hide3dTab
          topExtra={
            <span className="font-mono text-[11px] font-bold text-[#4e4d46]">
              Окно предчтения N = {bufferN}
            </span>
          }
        >
          <svg
            viewBox="0 0 340 214"
            className="w-full h-auto block"
            role="img"
            aria-label="Чертёж расчёта угла на заготовке в зависимости от окна предчтения"
          >
            <DraftingSvgDefs prefix="s5" />

            <polygon
              points="20,196 20,150 162,150 292,88 322,88 322,196"
              fill="url(#s5-steel)"
              stroke="#2a2925"
              strokeWidth="1.4"
            />
            <polygon
              points="20,196 20,150 162,150 292,88 322,88 322,196"
              fill="url(#s5-hatch)"
            />
            <polyline points="20,150 162,150" fill="none" stroke="#1f211d" strokeWidth="2.2" />
            <polyline
              points="162,150 292,88"
              fill="none"
              stroke={check.isValid ? '#16a34a' : '#9a9283'}
              strokeWidth="2.4"
              strokeDasharray={check.isValid ? undefined : '5 4'}
            />

            {!check.isValid && (
              <>
                <rect x="174" y="64" width="144" height="82" rx="8" fill="#fee2e2" fillOpacity="0.92" stroke="#dc2626" strokeDasharray="4 3" />
                <text x="246" y="100" textAnchor="middle" fontSize="11" fontWeight="800" fill="#991b1b">
                  Стойка НЕ ВИДИТ
                </text>
                <text x="246" y="116" textAnchor="middle" fontSize="9.6" fontWeight="700" fill="#b91c1c">
                  следующий конус!
                </text>
              </>
            )}

            {check.isValid ? (
              <>
                <polyline
                  points="44,128 156,128 282,66"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="2.4"
                  strokeDasharray="5 3"
                />
                <CadInsertSvg cx={156} cy={128} r={20} dirX={-1} dirY={-1} showCenter />
                <circle cx="156" cy="128" r="7" fill="none" stroke="#16a34a" strokeWidth="2" />
                <text x="148" y="84" textAnchor="middle" fontSize="9.8" fontWeight="800" fill="#146c32">
                  ✓ Точка перелома найдена
                </text>
              </>
            ) : (
              <>
                <polyline points="44,128 182,128" fill="none" stroke="#dc2626" strokeWidth="2.6" strokeDasharray="5 3" />
                <CadInsertSvg cx={182} cy={128} r={20} dirX={-1} dirY={-1} danger showCenter />
                <text x="108" y="86" textAnchor="middle" fontSize="9.8" fontWeight="800" fill="#b91c1c">
                  ✕ Угол потерян → PS0033
                </text>
              </>
            )}

            <rect
              x="14"
              y="10"
              width="312"
              height="30"
              rx="7"
              fill={check.isValid ? '#dcfce7' : '#fee2e2'}
              stroke={check.isValid ? '#16a34a' : '#dc2626'}
            />
            <text
              x="170"
              y="29"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill={check.isValid ? '#14532d' : '#991b1b'}
              fontFamily="IBM Plex Mono, monospace"
            >
              {check.isValid
                ? `✓ Конус виден (запас: ${check.maxAllowedNonMotion - nonMotionM} кадр.)`
                : `✕ Пустых кадров ${nonMotionM} > ${check.maxAllowedNonMotion} → PS0033`}
            </text>
          </svg>
        </BlueprintViewport>
      </div>

      {/* Right: 826 Program Block Conveyor */}
      <div className="lg:col-span-6 bg-[#faf7f0] rounded-xl border border-[#b5ad9d] p-3 flex flex-col justify-between gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-[#1f211d]">Кадры между цилиндром и конусом:</div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setNonMotionM((v) => Math.max(0, v - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#b5ad9d] bg-[#f4efe4] hover:bg-[#e8e1d1] text-xs font-bold text-[#1f211d] cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" /> Убрать
            </button>
            <button
              type="button"
              onClick={() => setNonMotionM((v) => Math.min(5, v + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#0ea5c6] bg-[#baf3fc] hover:bg-[#9eeafa] text-xs font-bold text-[#094754] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> M-код
            </button>
          </div>
        </div>

        <div className="space-y-1 flex-1">
          {blocks.map((blk, idx) => {
            const isTarget = blk.kind === 'target';
            const visible = !isTarget || check.isValid;
            return (
              <div
                key={idx}
                className={`flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] ${
                  isTarget
                    ? visible
                      ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d] font-bold'
                      : 'bg-[#fee2e2] border-[#dc2626] text-[#991b1b] font-bold'
                    : blk.kind === 'empty'
                    ? 'bg-[#fef3c7] border-[#d97706] text-[#78350f]'
                    : 'bg-[#f4efe4] border-[#c7bfb0] text-[#1f211d]'
                }`}
              >
                <span className="break-words leading-snug min-w-0">{blk.code}</span>
                <span className="text-[10.5px] font-sans font-bold shrink-0 whitespace-nowrap">
                  {isTarget ? (visible ? '✓ Видит' : '✕ Потерян') : blk.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[#d8d1c3] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#5b584f]">Глубина предчтения (N):</span>
          <div className="flex flex-wrap gap-1">
            {[3, 4, 5, 6, 7, 8].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setBufferN(n)}
                className={`px-2 py-0.5 rounded-md font-mono text-xs font-bold cursor-pointer border ${
                  bufferN === n
                    ? 'bg-[#baf3fc] text-[#094754] border-[#0ea5c6]'
                    : 'bg-[#f4efe4] text-[#4e4d46] border-[#c7bfb0] hover:border-[#757166]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

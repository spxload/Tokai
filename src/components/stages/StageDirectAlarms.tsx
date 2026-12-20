import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { BlueprintViewport } from './BlueprintViewport';
import { CadInsertSvg } from './CadInsertSvg';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

export function StageDirectAlarms({ ctx, preset }: Props) {
  const noseR = ctx.machine.defaultNoseRadiusMm;
  const [strokeMm, setStrokeMm] = useState<number>(0.12);
  const [chamferMm, setChamferMm] = useState<number>(0.05);
  const [innerCornerCheck, setInnerCornerCheck] = useState<boolean>(false);

  useEffect(() => {
    if (!preset) return;
    if (preset.strokeMm !== undefined) setStrokeMm(preset.strokeMm);
    if (preset.chamferMm !== undefined) setChamferMm(preset.chamferMm);
    if (preset.innerCornerCheck !== undefined) setInnerCornerCheck(preset.innerCornerCheck);
  }, [preset]);

  const isPs0055 = !innerCornerCheck && strokeMm <= chamferMm + 1e-6;
  const isPs0041 = innerCornerCheck && chamferMm < noseR - 1e-6;
  const isAlarm = isPs0055 || isPs0041;

  // Visual bar scale (0.00 .. 0.50 mm), cleanly bounded inside SVG [26..460]!
  const startWallX = 112;
  const strokePx = Math.max(24, Math.min(240, strokeMm * 420));
  const chamferPx = Math.max(14, Math.min(240, chamferMm * 420));
  const shoulderX = startWallX + strokePx;
  const chamferLeftX = Math.max(24, shoulderX - chamferPx);
  const chamferDropY = 68 + Math.min(82, chamferPx);

  // When valid (not PS0055), physically carve the chamfer off the shoulder corner!
  const steelShoulderPoly = isPs0055
    ? `${startWallX},200 ${startWallX},68 ${shoulderX},68 ${shoulderX},150 460,150 460,200`
    : `${startWallX},200 ${startWallX},68 ${chamferLeftX},68 ${shoulderX},${chamferDropY} ${shoulderX},150 460,150 460,200`;

  // Inner corner circle radii in px (scaled cleanly)
  const targetFilletPx = Math.max(14, Math.min(54, chamferMm * 200));
  const noseRadPx = Math.max(18, Math.min(58, noseR * 200));

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <div className="inline-flex rounded-lg border border-[#7c7566] bg-[#faf6ec]/60 overflow-hidden divide-x divide-[#9a9282]">
          <button
            type="button"
            onClick={() => setInnerCornerCheck(false)}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              !innerCornerCheck ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
            }`}
          >
            Ход vs Фаска (PS0055)
          </button>
          <button
            type="button"
            onClick={() => setInnerCornerCheck(true)}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              innerCornerCheck ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
            }`}
          >
            Внутр. угол vs R (PS0041)
          </button>
        </div>
      }
      bottomBar={
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {!innerCornerCheck && (
              <label className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 px-2.5 py-1.5 flex flex-col gap-1 text-xs">
                <div className="flex justify-between font-mono font-bold tabular-nums">
                  <span>Длина хода по оси Z</span>
                  <span className={isPs0055 ? 'text-[#b91c1c]' : 'text-[#096c80]'}>
                    {strokeMm.toFixed(2)} мм
                  </span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={0.5}
                  step={0.01}
                  value={strokeMm}
                  onChange={(e) => setStrokeMm(Number(e.target.value))}
                  className="w-full accent-[#009cb8] cursor-pointer"
                />
              </label>
            )}

            <label className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 px-2.5 py-1.5 flex flex-col gap-1 text-xs">
              <div className="flex justify-between font-mono font-bold tabular-nums">
                <span>{innerCornerCheck ? 'Внутр. радиус ,R чертежа' : 'Размер фаски ,C'}</span>
                <span className={isAlarm ? 'text-[#b91c1c]' : 'text-[#146c32]'}>
                  {chamferMm.toFixed(2)} мм
                </span>
              </div>
              <input
                type="range"
                min={0.01}
                max={0.3}
                step={0.01}
                value={chamferMm}
                onChange={(e) => setChamferMm(Number(e.target.value))}
                className="w-full accent-[#009cb8] cursor-pointer"
              />
            </label>
          </div>

          <div
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-start gap-2 ${
              isAlarm
                ? 'bg-[#fee2e2]/80 border-[#dc2626] text-[#7f1d1d]'
                : 'bg-[#dcfce7]/75 border-[#16a34a] text-[#14532d]'
            }`}
          >
            {isAlarm ? (
              <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 leading-snug">
              {isPs0055
                ? `АВАРИЯ PS0055: длина хода ${strokeMm.toFixed(2)} мм ≤ фаски ${chamferMm.toFixed(2)} мм! Увеличьте участок по Z или уменьшите фаску.`
                : isPs0041
                ? `АВАРИЯ PS0041: внутренний угол ${chamferMm.toFixed(2)} мм < радиуса пластины R${noseR}. Это реальный физический зарез — возьмите меньший R.`
                : innerCornerCheck
                ? `Норма: внутренний угол ${chamferMm.toFixed(2)} мм ≥ радиуса пластины R${noseR} — пластина проходит чисто.`
                : `Норма: ход ${strokeMm.toFixed(2)} мм > фаски ${chamferMm.toFixed(2)} мм — кадр выполняется без PS0055.`}
            </div>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 220"
        className="w-full h-auto block"
        role="img"
        aria-label="Интерактивная проверка порогов аварий PS0055 и PS0041 для фасок и скруглений"
      >
        <DraftingSvgDefs prefix="dpa" />

        {!innerCornerCheck ? (
          <>
            {/* Workpiece shoulder (physically chamfered when valid!) */}
            <polygon
              points={steelShoulderPoly}
              fill="url(#dpa-steel)"
              stroke="#23221d"
              strokeWidth="1.3"
            />
            <polygon points={steelShoulderPoly} fill="url(#dpa-hatch)" opacity="0.45" />

            {/* Dashed ghost of the sharp corner removed by the chamfer */}
            {!isPs0055 && (
              <polyline
                points={`${chamferLeftX},68 ${shoulderX},68 ${shoulderX},${chamferDropY}`}
                fill="none"
                stroke="#8c8577"
                strokeWidth="1.15"
                strokeDasharray="3 3"
              />
            )}

            {/* When PS0055: red hatched overflow zone cleanly clamped inside x >= 24! */}
            {isPs0055 && (
              <>
                <rect
                  x={chamferLeftX}
                  y="68"
                  width={Math.max(4, startWallX - chamferLeftX)}
                  height={Math.min(82, chamferPx)}
                  fill="url(#dpa-error-hatch)"
                  stroke="#dc2626"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
                <line
                  x1={startWallX}
                  y1="56"
                  x2={startWallX}
                  y2="202"
                  stroke="#dc2626"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              </>
            )}

            {/* Chamfer segment overlay (strictly clamped inside viewport!) */}
            <line
              x1={chamferLeftX}
              y1="68"
              x2={shoulderX}
              y2={chamferDropY}
              stroke={isPs0055 ? '#dc2626' : '#16a34a'}
              strokeWidth="3.2"
            />

            {/* Dimension bar for Z stroke */}
            <line x1={startWallX} y1="42" x2={shoulderX} y2="42" stroke="#0284c7" strokeWidth="1.8" />
            <line x1={startWallX} y1="36" x2={startWallX} y2="48" stroke="#0284c7" strokeWidth="1.2" />
            <line x1={shoulderX} y1="36" x2={shoulderX} y2="48" stroke="#0284c7" strokeWidth="1.2" />
            <text
              x={Math.max(90, Math.min(280, startWallX + strokePx / 2))}
              y="32"
              textAnchor="middle"
              fontSize="10.2"
              fontWeight="900"
              fill="#0369a1"
              fontFamily="IBM Plex Mono, monospace"
            >
              Ход Z = {strokeMm.toFixed(2)} мм
            </text>

            {/* Dimension bar for C chamfer (centered & clamped cleanly inside [90..430]!) */}
            <line
              x1={chamferLeftX}
              y1="176"
              x2={shoulderX}
              y2="176"
              stroke={isPs0055 ? '#dc2626' : '#16a34a'}
              strokeWidth="2.2"
            />
            <line x1={chamferLeftX} y1="170" x2={chamferLeftX} y2="182" stroke={isPs0055 ? '#dc2626' : '#16a34a'} strokeWidth="1.2" />
            <line x1={shoulderX} y1="170" x2={shoulderX} y2="182" stroke={isPs0055 ? '#dc2626' : '#16a34a'} strokeWidth="1.2" />
            <text
              x={Math.max(106, Math.min(410, (chamferLeftX + shoulderX) / 2))}
              y="194"
              textAnchor="middle"
              fontSize="10.2"
              fontWeight="900"
              fill={isPs0055 ? '#b91c1c' : '#146c32'}
              fontFamily="IBM Plex Mono, monospace"
            >
              {isPs0055
                ? `✕ Фаска ,C = ${chamferMm.toFixed(2)} не помещается!`
                : `Фаска ,C = ${chamferMm.toFixed(2)} мм`}
            </text>
          </>
        ) : (
          <>
            {/* Inner corner L-shape vs real VBMT insert nose radius */}
            <polygon
              points="76,204 76,34 174,34 174,144 456,144 456,204"
              fill="url(#dpa-steel)"
              stroke="#23221d"
              strokeWidth="1.3"
            />
            <polygon
              points="76,204 76,34 174,34 174,144 456,144 456,204"
              fill="url(#dpa-hatch)"
              opacity="0.45"
            />

            {/* Required inner fillet arc from drawing */}
            <path
              d={`M 174 ${144 - targetFilletPx} A ${targetFilletPx} ${targetFilletPx} 0 0 0 ${174 + targetFilletPx} 144`}
              fill="none"
              stroke="#16a34a"
              strokeWidth="2.6"
            />
            <circle
              cx={174 + targetFilletPx}
              cy={144 - targetFilletPx}
              r={targetFilletPx}
              fill="none"
              stroke="#16a34a"
              strokeWidth="1.4"
              strokeDasharray="4 2"
            />

            {/* Interference red highlight when insert R > drawing corner ,R */}
            {isPs0041 && (
              <path
                d={`M 174 ${144 - noseRadPx} L 174 144 L ${174 + noseRadPx} 144 A ${noseRadPx} ${noseRadPx} 0 0 1 174 ${144 - noseRadPx} Z`}
                fill="url(#dpa-error-hatch)"
                stroke="#dc2626"
                strokeWidth="1.2"
              />
            )}

            {/* Authentic VBMT insert approaching inner corner */}
            <CadInsertSvg
              cx={174 + noseRadPx}
              cy={144 - noseRadPx}
              r={noseRadPx}
              dirX={1}
              dirY={-1}
              danger={isPs0041}
              compact
              showCenter
            />

            <text
              x="332"
              y="72"
              fontSize="10.8"
              fontWeight="900"
              fill={isPs0041 ? '#b91c1c' : '#146c32'}
              fontFamily="IBM Plex Mono, monospace"
            >
              Пластина R = {noseR.toFixed(2)} мм
            </text>
            <text x="332" y="90" fontSize="10.2" fontWeight="800" fill="#0369a1" fontFamily="IBM Plex Mono, monospace">
              Угол чертежа ,R = {chamferMm.toFixed(2)} мм
            </text>
          </>
        )}

        {/* Alarm badge top-right */}
        <g transform="translate(334, 14)">
          <rect
            x="0"
            y="0"
            width="168"
            height="34"
            rx="6"
            fill={isAlarm ? '#fee2e2' : '#dcfce7'}
            stroke={isAlarm ? '#dc2626' : '#16a34a'}
            strokeWidth="1.4"
          />
          <text
            x="84"
            y="21"
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fill={isAlarm ? '#991b1b' : '#14532d'}
            fontFamily="IBM Plex Mono, monospace"
          >
            {isPs0055 ? '✕ СТОП: PS0055' : isPs0041 ? '✕ СТОП: PS0041' : '✓ Аварий нет'}
          </text>
        </g>
      </svg>
    </BlueprintViewport>
  );
}

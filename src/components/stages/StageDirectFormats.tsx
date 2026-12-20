import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { solveDirectProgFormat2 } from '../../math/directProg';
import { BlueprintViewport } from './BlueprintViewport';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

const FORMAT_META: { num: number; name: string; syntax: string; corners: [string, string] }[] = [
  { num: 1, name: 'Прямая под углом', syntax: 'X2_ (Z2_) ,A_ ;', corners: ['—', '—'] },
  { num: 2, name: '2 прямые, излом неизвестен', syntax: ',A1_ ; / X3_ Z3_ ,A2_ ;', corners: ['излом Z2', '—'] },
  { num: 3, name: 'Скругление в углу', syntax: ',A1_ ,R1_ ; / X3_ Z3_ ,A2_ ;', corners: ['R1', '—'] },
  { num: 4, name: 'Фаска в углу', syntax: ',A1_ ,C1_ ; / X3_ Z3_ ,A2_ ;', corners: ['C1', '—'] },
  { num: 5, name: '3 прямые: R1 + R2', syntax: ',A1_ ,R1_ ; / X3_ Z3_ ,A2_ ,R2_ ; / X4_ Z4_ ;', corners: ['R1', 'R2'] },
  { num: 6, name: '3 прямые: C1 + C2', syntax: ',A1_ ,C1_ ; / X3_ Z3_ ,A2_ ,C2_ ; / X4_ Z4_ ;', corners: ['C1', 'C2'] },
  { num: 7, name: '3 прямые: R1 → C2', syntax: ',A1_ ,R1_ ; / X3_ Z3_ ,A2_ ,C2_ ; / X4_ Z4_ ;', corners: ['R1', 'C2'] },
  { num: 8, name: '3 прямые: C1 → R2', syntax: ',A1_ ,C1_ ; / X3_ Z3_ ,A2_ ,R2_ ; / X4_ Z4_ ;', corners: ['C1', 'R2'] },
];

export function StageDirectFormats({ ctx, preset }: Props) {
  const isSwiss = ctx.machine.zAxisDirection === -1;
  const d1 = isSwiss ? 2.25 : 5.0;
  const d3 = isSwiss ? 2.98 : 7.2;
  const z3 = isSwiss ? 4.35 : 6.0;
  const zSign = isSwiss ? '' : '-';

  const [formatNum, setFormatNum] = useState<number>(2);
  const [angleDeg, setAngleDeg] = useState<number>(22.5);
  const [chamferMm, setChamferMm] = useState<number>(0.05);

  useEffect(() => {
    if (!preset) return;
    if (preset.directFormatNum !== undefined) setFormatNum(preset.directFormatNum);
    if (preset.angleDeg !== undefined) setAngleDeg(preset.angleDeg);
    if (preset.chamferMm !== undefined) setChamferMm(preset.chamferMm);
  }, [preset]);

  const solved = solveDirectProgFormat2({
    x1Diameter: d1,
    x3Diameter: d3,
    z3,
    angleDeg,
    chamferC: chamferMm,
  });
  const activeMeta = FORMAT_META[formatNum - 1] ?? FORMAT_META[1];
  const hasCorner1 = formatNum >= 3;
  const isCorner1Round = formatNum === 3 || formatNum === 5 || formatNum === 7;
  const hasCorner2 = formatNum >= 5;
  const isCorner2Round = formatNum === 5 || formatNum === 8;
  const showPs0055 = hasCorner1 && solved.chamferAlarmPS0055;

  // SVG mapping for 520x226 drafting sheet
  const zStartX = 438;
  const zEndX = 112;
  const spanPx = zStartX - zEndX;
  const zToSvgX = (zVal: number) => zStartX - (zVal / (z3 + 0.9)) * spanPx;
  const xCylY = 148;
  const xTopY = 76;
  const z2X = Math.max(150, Math.min(390, zToSvgX(solved.z2BreakPoint)));
  const z3X = zToSvgX(z3);
  const z4X = zEndX;

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <span
          className={`font-mono text-[11px] font-extrabold tabular-nums ${
            showPs0055 ? 'text-[#b91c1c]' : 'text-[#094754]'
          }`}
        >
          {showPs0055
            ? `✕ PS0055: ,C/${isCorner1Round ? 'R' : 'C'}${chamferMm.toFixed(2)} > хода!`
            : `Z2 = ${zSign}${solved.z2BreakPoint.toFixed(4)} мм · ,A${angleDeg.toFixed(1)}`}
        </span>
      }
      bottomBar={
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {FORMAT_META.map((f) => (
              <button
                key={f.num}
                type="button"
                onClick={() => setFormatNum(f.num)}
                className={`px-2 py-1 rounded-lg font-mono text-xs font-extrabold border transition-colors cursor-pointer ${
                  formatNum === f.num
                    ? 'bg-[#00b4d2] text-white border-[#007c94]'
                    : 'bg-[#faf6ec]/75 text-[#1f211d] border-[#8f8778] hover:bg-[#ebe4d4]'
                }`}
              >
                Ф{f.num}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 px-2.5 py-1.5 flex flex-col gap-1 text-xs">
              <div className="flex justify-between font-mono font-bold tabular-nums">
                <span>Угол ,A (половина конуса)</span>
                <span className="text-[#096c80]">
                  {angleDeg.toFixed(1)}° (конус {(angleDeg * 2).toFixed(0)}°)
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={45}
                step={0.5}
                value={angleDeg}
                onChange={(e) => setAngleDeg(Number(e.target.value))}
                className="w-full accent-[#009cb8] cursor-pointer"
              />
            </label>

            <label className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 px-2.5 py-1.5 flex flex-col gap-1 text-xs">
              <div className="flex justify-between font-mono font-bold tabular-nums">
                <span>Фаска / радиус (,C / ,R)</span>
                <span className={showPs0055 ? 'text-[#b91c1c]' : 'text-[#146c32]'}>
                  {chamferMm.toFixed(2)} мм
                </span>
              </div>
              <input
                type="range"
                min={0.02}
                max={1.2}
                step={0.02}
                value={chamferMm}
                onChange={(e) => setChamferMm(Number(e.target.value))}
                className="w-full accent-[#009cb8] cursor-pointer"
              />
            </label>
          </div>

          {showPs0055 && (
            <div className="rounded-lg border border-[#dc2626] bg-[#fee2e2]/85 px-2.5 py-1.5 text-xs font-semibold text-[#7f1d1d] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
              <div className="min-w-0 leading-snug">
                <strong className="font-mono">АВАРИЯ PS0055:</strong> размер фаски/радиуса{' '}
                <strong>{chamferMm.toFixed(2)} мм</strong> больше длины одного из сопрягаемых участков — уменьшите{' '}
                <code>,C / ,R</code> или увеличьте ход!
              </div>
            </div>
          )}

          <div className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/80 px-2.5 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#1f211d]">
              Формат {activeMeta.num}: {activeMeta.name}
            </span>
            <span className="font-mono text-[11px] font-bold text-[#094754]">
              {activeMeta.syntax}
            </span>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 226"
        className="w-full h-auto block"
        role="img"
        aria-label="Схема расчёта точки пересечения двух прямых в прямом программировании FANUC"
      >
        <DraftingSvgDefs prefix="dpf" />

        {/* Workpiece profile */}
        <polygon
          points={`${z4X},210 ${z4X},${xTopY} ${z3X},${xTopY} ${z2X},${xCylY} ${zStartX},${xCylY} ${zStartX},210`}
          fill="url(#dpf-steel)"
          stroke="#23221d"
          strokeWidth="1.3"
        />
        <polygon
          points={`${z4X},210 ${z4X},${xTopY} ${z3X},${xTopY} ${z2X},${xCylY} ${zStartX},${xCylY} ${zStartX},210`}
          fill="url(#dpf-hatch)"
          opacity="0.45"
        />

        {/* Spindle axis */}
        <line x1="60" y1="202" x2="478" y2="202" stroke="#096c80" strokeWidth="1" strokeDasharray="8 4 2 4" />

        {/* Highlighted programmed segments */}
        <line x1={zStartX} y1={xCylY} x2={z2X} y2={xCylY} stroke="#0284c7" strokeWidth="2.8" />
        <line x1={z2X} y1={xCylY} x2={z3X} y2={xTopY} stroke={showPs0055 ? '#dc2626' : '#16a34a'} strokeWidth="2.8" />
        {hasCorner2 && <line x1={z3X} y1={xTopY} x2={z4X} y2={xTopY} stroke="#096c80" strokeWidth="2.6" />}

        {/* Corner 1 indicator (Z2 break point / R1 / C1) */}
        <circle
          cx={z2X}
          cy={xCylY}
          r={hasCorner1 ? 10 : 5.5}
          fill={showPs0055 ? '#fee2e2' : hasCorner1 ? (isCorner1Round ? '#dcfce7' : '#fef3c7') : '#0284c7'}
          stroke={showPs0055 ? '#dc2626' : hasCorner1 ? '#146c32' : '#fff'}
          strokeWidth="1.6"
        />
        <line x1={z2X} y1={xCylY} x2={z2X} y2="108" stroke="#0284c7" strokeWidth="1" strokeDasharray="3 2" />
        <text
          x={z2X + 8}
          y="120"
          textAnchor="start"
          fontSize="10.2"
          fontWeight="900"
          fill={showPs0055 ? '#b91c1c' : '#0369a1'}
          fontFamily="IBM Plex Mono, monospace"
        >
          Z2 = {zSign}{solved.z2BreakPoint.toFixed(4)} ({activeMeta.corners[0]})
        </text>

        {/* Corner 2 indicator (X3, Z3 / R2 / C2) */}
        <circle
          cx={z3X}
          cy={xTopY}
          r={hasCorner2 ? 10 : 5}
          fill={hasCorner2 ? (isCorner2Round ? '#dcfce7' : '#fef3c7') : '#16a34a'}
          stroke={hasCorner2 ? '#146c32' : '#fff'}
          strokeWidth="1.5"
        />
        <text
          x={z3X + 10}
          y={xTopY - 6}
          textAnchor="start"
          fontSize="10"
          fontWeight="900"
          fill="#14532d"
          fontFamily="IBM Plex Mono, monospace"
        >
          Ø{d3} · Z{z3Str(zSign, z3)} {hasCorner2 ? `(${activeMeta.corners[1]})` : ''}
        </text>

        {/* Diameter Ød1 label */}
        <text
          x={zStartX + 8}
          y={xCylY + 4}
          fontSize="10.5"
          fontWeight="900"
          fill="#1f211d"
          fontFamily="IBM Plex Mono, monospace"
        >
          Ø{d1}
        </text>

        {/* Analytic formula box top-left */}
        <g transform="translate(18, 12)">
          <rect x="0" y="0" width="218" height="44" rx="6" fill="#fbf8f0" stroke="#8f8778" />
          <text x="10" y="17" fontSize="9.3" fontWeight="800" fill="#3f3e38" fontFamily="IBM Plex Mono, monospace">
            Δr = ({d3}−{d1})/2 = {solved.deltaRadiusMm.toFixed(3)} мм
          </text>
          <text x="10" y="34" fontSize="9.3" fontWeight="900" fill="#096c80" fontFamily="IBM Plex Mono, monospace">
            ΔZ = Δr / tan({angleDeg}°) = {solved.deltaZMm.toFixed(4)}
          </text>
        </g>

        {/* PS0055 SVG alert badge top-right when chamfer exceeds segment length */}
        {showPs0055 && (
          <g transform="translate(326, 12)">
            <rect x="0" y="0" width="176" height="30" rx="6" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.3" />
            <text x="88" y="19" textAnchor="middle" fontSize="10" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">
              ✕ PS0055: ,C &gt; участка
            </text>
          </g>
        )}
      </svg>
    </BlueprintViewport>
  );
}

function z3Str(sign: string, val: number): string {
  return `${sign}${val.toFixed(2)}`;
}

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FlipHorizontal2 } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { resolveCompensationPolarity } from '../../math/kinematics';
import { BlueprintViewport } from './BlueprintViewport';
import { CadInsertSvg } from './CadInsertSvg';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

export function StageAxesMirror({ ctx, preset }: Props) {
  const [zDir, setZDir] = useState<1 | -1>(ctx.machine.zAxisDirection);
  const [negativeR, setNegativeR] = useState(false);
  const [crossedCenter, setCrossedCenter] = useState(false);

  useEffect(() => {
    setZDir(ctx.machine.zAxisDirection);
    setNegativeR(false);
    setCrossedCenter(false);
  }, [ctx.machine.id, ctx.machine.zAxisDirection]);

  useEffect(() => {
    if (!preset) return;
    if (preset.zDir !== undefined) setZDir(preset.zDir);
    if (preset.negativeR !== undefined) setNegativeR(preset.negativeR);
    if (preset.crossedCenter !== undefined) setCrossedCenter(preset.crossedCenter);
  }, [preset]);

  const res = resolveCompensationPolarity({
    zAxisDirection: zDir,
    negativeRadiusOffset: negativeR,
    crossedCenter,
  });
  const expectedCode = zDir === -1 ? 'G41' : 'G42';
  const isInvertedDanger = res.effectiveCode !== expectedCode;
  const isSwiss = zDir === -1;

  // Coordinates in 520x250 drafting canvas (unified: holding LEFT, free face Z0 RIGHT, feed RIGHT -> LEFT!)
  const centerY = 174;
  const partTopY = 114;
  const partBotY = centerY + (centerY - partTopY); // 234
  const partLeftX = 86;
  const partRightX = 354;
  const toolX = 286;
  const noseR = 12;
  // Tool nose center position: clean tangent outside OD, or gouging INTO steel when polarity is inverted!
  const toolY = crossedCenter
    ? isInvertedDanger
      ? partBotY - 14
      : partBotY + noseR
    : isInvertedDanger
    ? partTopY + 14
    : partTopY - noseR;

  const gougeDepth = 18;
  // Physically carve a gouge slot into steel behind the cutter (x = toolX..partRightX) when polarity flips!
  const steelPolyPoints = !isInvertedDanger
    ? `${partLeftX},${partTopY} ${partRightX},${partTopY} ${partRightX},${partBotY} ${partLeftX},${partBotY}`
    : crossedCenter
    ? `${partLeftX},${partTopY} ${partRightX},${partTopY} ${partRightX},${partBotY - gougeDepth} ${toolX},${partBotY - gougeDepth} ${toolX},${partBotY} ${partLeftX},${partBotY}`
    : `${partLeftX},${partTopY} ${toolX},${partTopY} ${toolX},${partTopY + gougeDepth} ${partRightX},${partTopY + gougeDepth} ${partRightX},${partBotY} ${partLeftX},${partBotY}`;

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <div className="inline-flex rounded-lg border border-[#7c7566] bg-[#faf6ec]/60 overflow-hidden divide-x divide-[#9a9282]">
          <button
            type="button"
            onClick={() => setZDir(1)}
            className={`px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              zDir === 1 ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
            }`}
          >
            Патронный (+Z →)
          </button>
          <button
            type="button"
            onClick={() => setZDir(-1)}
            className={`px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              zDir === -1 ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
            }`}
          >
            Продольник (← +Z)
          </button>
        </div>
      }
      bottomBar={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setNegativeR((v) => !v)}
              aria-pressed={negativeR}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                negativeR
                  ? 'bg-[#fee2e2] border-[#dc2626] text-[#7f1d1d]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#1f211d] hover:bg-[#ebe4d4]'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
              <span>Минус в радиусе (−R): {negativeR ? 'ВКЛ' : 'ВЫКЛ'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCrossedCenter((v) => !v)}
              aria-pressed={crossedCenter}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                crossedCenter
                  ? 'bg-[#fef3c7] border-[#d97706] text-[#78350f]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#1f211d] hover:bg-[#ebe4d4]'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" />
              <span>Проход за центр (X &lt; 0): {crossedCenter ? 'ВКЛ' : 'ВЫКЛ'}</span>
            </button>
          </div>

          <div
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-start gap-2 ${
              isInvertedDanger
                ? 'bg-[#fee2e2]/80 border-[#dc2626] text-[#7f1d1d]'
                : 'bg-[#dcfce7]/75 border-[#16a34a] text-[#14532d]'
            }`}
          >
            {isInvertedDanger ? (
              <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 leading-snug">
              <span className="font-mono font-extrabold mr-1.5">
                Итог: {res.effectiveCode} · T={res.effectiveTip}
              </span>
              {isInvertedDanger
                ? `Переворот стороны! Запрограммированный ${expectedCode} работает как ${res.effectiveCode} — резец врезается в тело детали.`
                : isSwiss
                ? 'Ось +Z зеркально влево: в плоскости G18 ход в +Z переворачивает сторону коррекции → G41, вершина T=4.'
                : 'Ось +Z вправо: стандартная плоскость G18 при ходе в −Z → G42, вершина T=3.'}
            </div>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 256"
        className="w-full h-auto block"
        role="img"
        aria-label="Схема осей +X/+Z, зеркала продольника и трёх факторов переворота стороны"
      >
        <DraftingSvgDefs prefix="axm" />

        {/* Chuck / Guide bushing indicator on the left */}
        <rect
          x="26"
          y="88"
          width="60"
          height="164"
          fill="#d6cfc0"
          stroke="#23221d"
          strokeWidth="1.2"
        />
        <rect x="26" y="88" width="60" height="164" fill="url(#axm-hatch)" opacity="0.65" />
        <text
          x="56"
          y="168"
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill="#23221d"
          fontFamily="IBM Plex Mono, monospace"
        >
          {isSwiss ? 'Люнет' : 'Патрон'}
        </text>
        <text
          x="56"
          y="182"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="700"
          fill="#4e4d46"
          fontFamily="IBM Plex Mono, monospace"
        >
          {isSwiss ? '(+Z сюда)' : '(−Z сюда)'}
        </text>

        {/* Cylindrical workpiece (physically carved behind cutter if polarity is inverted!) */}
        <polygon
          points={steelPolyPoints}
          fill="url(#axm-steel)"
          stroke="#23221d"
          strokeWidth="1.25"
        />
        <polygon points={steelPolyPoints} fill="url(#axm-hatch)" opacity="0.45" />

        {/* Raw allowance strip ahead of cutter */}
        <rect
          x={partLeftX}
          y={crossedCenter ? partBotY : partTopY - 10}
          width={toolX - partLeftX}
          height="10"
          fill="url(#axm-stock)"
          stroke="#083344"
          strokeWidth="1"
        />

        {/* Carved gouge zone + dashed original surface when inverted */}
        {isInvertedDanger && (
          <>
            <rect
              x={toolX}
              y={crossedCenter ? partBotY - gougeDepth : partTopY}
              width={partRightX - toolX}
              height={gougeDepth}
              fill="url(#axm-error-hatch)"
              stroke="#dc2626"
              strokeWidth="1.15"
            />
            <line
              x1={toolX}
              y1={crossedCenter ? partBotY : partTopY}
              x2={partRightX}
              y2={crossedCenter ? partBotY : partTopY}
              stroke="#dc2626"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
          </>
        )}

        {/* Spindle centerline X = 0 */}
        <line
          x1="20"
          y1={centerY}
          x2="495"
          y2={centerY}
          stroke="#096c80"
          strokeWidth="1.15"
          strokeDasharray="10 4 2 4"
        />
        <text
          x="488"
          y={centerY - 6}
          textAnchor="end"
          fontSize="10"
          fontWeight="800"
          fill="#096c80"
          fontFamily="IBM Plex Mono, monospace"
        >
          Ось шпинделя X=0
        </text>

        {/* Z=0 Face plane */}
        <line
          x1={partRightX}
          y1="28"
          x2={partRightX}
          y2="244"
          stroke="#0284c7"
          strokeWidth="1.15"
          strokeDasharray="4 3"
        />
        <text
          x={partRightX + 6}
          y="40"
          fontSize="10"
          fontWeight="800"
          fill="#0284c7"
          fontFamily="IBM Plex Mono, monospace"
        >
          Торец Z0
        </text>

        {/* Coordinate axes triad (+X up, +Z left or right) */}
        <g transform="translate(432, 86)">
          {/* +X axis */}
          <line x1="0" y1="0" x2="0" y2="-52" stroke="#1f211d" strokeWidth="1.8" />
          <polygon points="0,-58 -4,-48 4,-48" fill="#1f211d" />
          <text x="8" y="-48" fontSize="11" fontWeight="900" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">
            +X
          </text>

          {/* +Z axis */}
          <line x1="0" y1="0" x2={zDir * 56} y2="0" stroke="#0284c7" strokeWidth="2.1" />
          <polygon
            points={zDir === 1 ? '62,0 52,-4 52,4' : '-62,0 -52,-4 -52,4'}
            fill="#0284c7"
          />
          <text
            x={zDir === 1 ? 42 : -62}
            y="16"
            fontSize="11"
            fontWeight="900"
            fill="#0284c7"
            fontFamily="IBM Plex Mono, monospace"
          >
            +Z
          </text>
        </g>

        {/* Feed direction arrow along OD (ALWAYS RIGHT -> LEFT into chuck/guide bushing!) */}
        <line
          x1="336"
          y1={crossedCenter ? partBotY : partTopY}
          x2="132"
          y2={crossedCenter ? partBotY : partTopY}
          stroke={isInvertedDanger ? '#dc2626' : '#16a34a'}
          strokeWidth="2.6"
        />
        <polygon
          points={
            crossedCenter
              ? `122,${partBotY} 135,${partBotY - 5} 135,${partBotY + 5}`
              : `122,${partTopY} 135,${partTopY - 5} 135,${partTopY + 5}`
          }
          fill={isInvertedDanger ? '#dc2626' : '#16a34a'}
        />
        <text
          x="198"
          y="98"
          textAnchor="middle"
          fontSize="9.6"
          fontWeight="800"
          fill={isInvertedDanger ? '#b91c1c' : '#146c32'}
          fontFamily="IBM Plex Mono, monospace"
        >
          {isSwiss
            ? 'Подача в +Z (←) · зеркало G18 → G41, T=4'
            : 'Подача в −Z (←) · база G18 → G42, T=3'}
        </text>

        {/* Highlight zone below X=0 when crossedCenter is active */}
        {crossedCenter && (
          <rect
            x={partLeftX}
            y={centerY}
            width={partRightX - partLeftX}
            height="60"
            fill="#fef3c7"
            opacity="0.32"
          />
        )}

        {/* Compensation shift vector arrow */}
        <line
          x1={toolX}
          y1={crossedCenter ? partBotY : partTopY}
          x2={toolX}
          y2={toolY}
          stroke={isInvertedDanger ? '#dc2626' : '#16a34a'}
          strokeWidth="2.2"
          strokeDasharray="3 2"
        />

        {/* Authentic 35° VBMT insert ALWAYS cutting forward RIGHT -> LEFT (dirX={1})! */}
        <CadInsertSvg
          cx={toolX}
          cy={toolY}
          r={noseR}
          dirX={1}
          dirY={crossedCenter ? 1 : -1}
          danger={isInvertedDanger}
          compact
          showCenter
        />

        {/* Crisp callout box top-left */}
        <g transform="translate(26, 12)">
          <rect
            x="0"
            y="0"
            width="230"
            height="56"
            rx="7"
            fill={isInvertedDanger ? '#fee2e2' : '#faf6ec'}
            stroke={isInvertedDanger ? '#dc2626' : '#7c7566'}
            strokeWidth="1.15"
          />
          <text
            x="10"
            y="20"
            fontSize="10.5"
            fontWeight="900"
            fill={isInvertedDanger ? '#991b1b' : '#14532d'}
            fontFamily="IBM Plex Mono, monospace"
          >
            Активно: {res.effectiveCode} · Вершина T={res.effectiveTip}
          </text>
          <text x="10" y="36" fontSize="9.2" fontWeight="700" fill="#3f3e38">
            {negativeR ? '⚠ Минус в R перевернул сторону!' : 'R положительный (+)'}
          </text>
          <text x="10" y="49" fontSize="9.2" fontWeight="700" fill="#3f3e38">
            {crossedCenter ? '⚠ Резец за осью X < 0 (переворот!)' : 'Зона обработки: X > 0'}
          </text>
        </g>
      </svg>
    </BlueprintViewport>
  );
}

import { useEffect, useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { TOOL_TIP_VECTORS, mirrorTipAcrossZ } from '../../math/kinematics';
import { BlueprintViewport } from './BlueprintViewport';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

const ALL_TIP_BUTTONS = [1, 2, 3, 4, 5, 6, 7, 8, 0, 9] as const;

export function StageEightTips({ ctx, preset }: Props) {
  const isSwiss = ctx.machine.zAxisDirection === -1;
  const [selectedTip, setSelectedTip] = useState<number>(ctx.machine.primaryTipNumber);

  useEffect(() => {
    setSelectedTip(ctx.machine.primaryTipNumber);
  }, [ctx.machine.id, ctx.machine.primaryTipNumber]);

  useEffect(() => {
    if (preset?.tip !== undefined) setSelectedTip(preset.tip);
  }, [preset]);

  const tipInfo = TOOL_TIP_VECTORS.find((t) => t.tipNumber === selectedTip);
  const mirrorTip = mirrorTipAcrossZ(selectedTip);
  const isPoint = selectedTip === 0 || selectedTip === 9;

  // Map machine (+X up, +Z right if classic or left if Swiss) to SVG (right = +svgX, down = +svgY)
  const zSignSvg = isSwiss ? -1 : 1;
  const cx = 190;
  const cy = 128;
  const R = 74;

  const vectorPos = (dx: number, dz: number, dist: number) => ({
    x: cx + dz * zSignSvg * dist,
    y: cy - dx * dist,
  });

  const activeVec = tipInfo
    ? vectorPos(tipInfo.dx, tipInfo.dz, tipInfo.dx !== 0 && tipInfo.dz !== 0 ? R * 0.78 : R)
    : { x: cx, y: cy };

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <span className="font-mono text-[11px] font-extrabold text-[#094754]">
          рис. 5.2.2 (a) · T = {selectedTip}
        </span>
      }
      bottomBar={
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {ALL_TIP_BUTTONS.map((num) => {
              const active = selectedTip === num;
              const isPrimary = num === ctx.machine.primaryTipNumber;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedTip(num)}
                  className={`min-w-[34px] h-8 px-2 rounded-lg font-mono text-xs font-extrabold border transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#00b4d2] text-white border-[#007c94]'
                      : isPrimary
                      ? 'bg-[#dcfce7]/85 text-[#14532d] border-[#16a34a] hover:bg-[#bbf7d0]'
                      : 'bg-[#faf6ec]/75 text-[#1f211d] border-[#8f8778] hover:bg-[#ebe4d4]'
                  }`}
                >
                  T={num}
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/80 px-2.5 py-1.5 text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="font-mono font-extrabold text-[#094754] mr-1.5">
                {tipInfo ? tipInfo.label : `${selectedTip} = центр дуги в нач. точке`}
              </span>
              <span className="text-[#2d2c27] font-semibold">
                — {tipInfo ? tipInfo.description : 'Радиус вершины не учитывается как направленная кромка'}
              </span>
            </div>
            {!isPoint && (
              <span className="font-mono text-[11px] font-bold text-[#146c32] whitespace-nowrap shrink-0">
                Зеркало по Z: T={mirrorTip}
              </span>
            )}
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 256"
        className="w-full h-auto block"
        role="img"
        aria-label="Интерактивная схема 8 направлений вершины воображаемого инструмента по рис. 5.2.2 (a)"
      >
        <DraftingSvgDefs prefix="tip8" />

        {/* Coordinate axes centered at O (arc center) */}
        <line x1={cx} y1="26" x2={cx} y2="232" stroke="#7c7566" strokeWidth="1.2" strokeDasharray="4 3" />
        <line x1="68" y1={cy} x2="312" y2={cy} stroke="#7c7566" strokeWidth="1.2" strokeDasharray="4 3" />

        {/* +X arrow */}
        <line x1={cx} y1="42" x2={cx} y2="22" stroke="#1f211d" strokeWidth="1.8" />
        <polygon points={`${cx},16 ${cx - 4},26 ${cx + 4},26`} fill="#1f211d" />
        <text x={cx + 8} y="25" fontSize="11" fontWeight="900" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">
          +X
        </text>

        {/* +Z arrow (adapts to Swiss vs Classic!) */}
        <line x1={cx + zSignSvg * 96} y1={cy} x2={cx + zSignSvg * 118} y2={cy} stroke="#0284c7" strokeWidth="2" />
        <polygon
          points={
            zSignSvg === 1
              ? `${cx + 124},${cy} ${cx + 114},${cy - 4} ${cx + 114},${cy + 4}`
              : `${cx - 124},${cy} ${cx - 114},${cy - 4} ${cx - 114},${cy + 4}`
          }
          fill="#0284c7"
        />
        <text
          x={cx + zSignSvg * 112}
          y={cy - 9}
          textAnchor="middle"
          fontSize="11"
          fontWeight="900"
          fill="#0284c7"
          fontFamily="IBM Plex Mono, monospace"
        >
          +Z
        </text>
        <text
          x={cx - zSignSvg * 108}
          y={cy - 9}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="700"
          fill="#6b6457"
          fontFamily="IBM Plex Mono, monospace"
        >
          −Z
        </text>

        {/* Nose radius circle centered at O */}
        <circle
          cx={cx}
          cy={cy}
          r={34}
          fill="#f4efe4"
          stroke="#1f211d"
          strokeWidth="1.5"
        />
        {/* Outer guide octagon/circle for clickable tips */}
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#b8b0a0" strokeWidth="1" strokeDasharray="3 3" />

        {/* Active vector O -> P */}
        {!isPoint && (
          <>
            <line
              x1={cx}
              y1={cy}
              x2={activeVec.x}
              y2={activeVec.y}
              stroke="#009cb8"
              strokeWidth="2.8"
            />
            {/* Tangent guide lines forming imaginary sharp tip P */}
            {tipInfo && tipInfo.dx !== 0 && tipInfo.dz !== 0 && (
              <>
                <line
                  x1={activeVec.x}
                  y1={activeVec.y}
                  x2={cx}
                  y2={activeVec.y}
                  stroke="#0284c7"
                  strokeWidth="1.15"
                  strokeDasharray="3 2"
                />
                <line
                  x1={activeVec.x}
                  y1={activeVec.y}
                  x2={activeVec.x}
                  y2={cy}
                  stroke="#0284c7"
                  strokeWidth="1.15"
                  strokeDasharray="3 2"
                />
              </>
            )}
          </>
        )}

        {/* Clickable nodes 1..8 */}
        {TOOL_TIP_VECTORS.map((t) => {
          const dist = t.dx !== 0 && t.dz !== 0 ? R * 0.78 : R;
          const pos = vectorPos(t.dx, t.dz, dist);
          const active = selectedTip === t.tipNumber;
          const isMachinePrimary = t.tipNumber === ctx.machine.primaryTipNumber;
          return (
            <g
              key={t.tipNumber}
              onClick={() => setSelectedTip(t.tipNumber)}
              className="cursor-pointer"
            >
              <circle
                cx={pos.x}
                cy={pos.y}
                r={active ? 14 : 11.5}
                fill={active ? '#00b4d2' : isMachinePrimary ? '#dcfce7' : '#fbf8f0'}
                stroke={active ? '#053642' : isMachinePrimary ? '#16a34a' : '#6b6457'}
                strokeWidth={active ? 2 : 1.2}
              />
              <text
                x={pos.x}
                y={pos.y + 4}
                textAnchor="middle"
                fontSize="11"
                fontWeight="900"
                fill={active ? '#ffffff' : isMachinePrimary ? '#14532d' : '#1f211d'}
                fontFamily="IBM Plex Mono, monospace"
              >
                {t.tipNumber}
              </text>
            </g>
          );
        })}

        {/* Center O (0 / 9) */}
        <g onClick={() => setSelectedTip(0)} className="cursor-pointer">
          <circle
            cx={cx}
            cy={cy}
            r={isPoint ? 14 : 11}
            fill={isPoint ? '#dc2626' : '#1f211d'}
            stroke="#fff"
            strokeWidth="1.5"
          />
          <text
            x={cx}
            y={cy + 3.5}
            textAnchor="middle"
            fontSize="9"
            fontWeight="900"
            fill="#fff"
            fontFamily="IBM Plex Mono, monospace"
          >
            0/9
          </text>
        </g>

        {/* Right side: Info blueprint box */}
        <g transform="translate(324, 26)">
          <rect x="0" y="0" width="184" height="202" rx="8" fill="#fbf8f0" stroke="#6b6457" strokeWidth="1.2" />
          <rect x="0" y="0" width="184" height="28" rx="8" fill="#e5decb" stroke="#6b6457" strokeWidth="1.1" />
          <text x="12" y="18" fontSize="10.5" fontWeight="900" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
            Вершина T = {selectedTip}
          </text>

          <text x="12" y="48" fontSize="9.5" fontWeight="800" fill="#5b584f">
            Вектор O → P:
          </text>
          <text x="12" y="65" fontSize="12" fontWeight="900" fill="#096c80" fontFamily="IBM Plex Mono, monospace">
            {tipInfo ? `(${tipInfo.dx === 1 ? '+X' : tipInfo.dx === -1 ? '−X' : '0'}, ${tipInfo.dz === 1 ? '+Z' : tipInfo.dz === -1 ? '−Z' : '0'})` : '(0, 0) точка'}
          </text>

          <line x1="12" y1="78" x2="172" y2="78" stroke="#c7bfb0" />

          <text x="12" y="96" fontSize="9.5" fontWeight="800" fill="#5b584f">
            Операция:
          </text>
          <text x="12" y="113" fontSize="10" fontWeight="700" fill="#1c1e1a">
            {selectedTip === 1 || selectedTip === 2
              ? 'Внутренняя расточка'
              : selectedTip === 3 || selectedTip === 4
              ? 'Наружное точение'
              : isPoint
              ? 'Центр дуги = P'
              : 'Торцевая / канавка'}
          </text>
          <text x="12" y="128" fontSize="9.5" fontWeight="600" fill="#4e4d46">
            {selectedTip === 1 || selectedTip === 4 || selectedTip === 5
              ? 'Направление: +Z'
              : selectedTip === 2 || selectedTip === 3 || selectedTip === 7
              ? 'Направление: −Z'
              : selectedTip === 6
              ? 'Полуось: +X'
              : selectedTip === 8
              ? 'Полуось: −X'
              : 'Кромка не учтена'}
          </text>

          <line x1="12" y1="142" x2="172" y2="142" stroke="#c7bfb0" />

          <text x="12" y="160" fontSize="9.5" fontWeight="800" fill="#5b584f">
            Для {isSwiss ? 'Sowin SZ-205E2' : 'Базового FANUC'}:
          </text>
          <text
            x="12"
            y="177"
            fontSize="10"
            fontWeight="900"
            fill={selectedTip === ctx.machine.primaryTipNumber ? '#146c32' : '#3f3e38'}
            fontFamily="IBM Plex Mono, monospace"
          >
            {selectedTip === ctx.machine.primaryTipNumber
              ? '✓ Основная наружная'
              : `Основная: T=${ctx.machine.primaryTipNumber}`}
          </text>
          <text x="12" y="193" fontSize="9" fontWeight="700" fill="#6b6457" fontFamily="IBM Plex Mono, monospace">
            Зеркало по Z → T={mirrorTip}
          </text>
        </g>
      </svg>
    </BlueprintViewport>
  );
}

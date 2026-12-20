import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { samplePolylineAt, type Point2D } from '../../math/contourPath';
import { BlueprintViewport } from './BlueprintViewport';
import { CadInsertSvg } from './CadInsertSvg';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

const GROOVE_L = 242;
const GROOVE_R = 286;
const GROOVE_TOP = 150;
const GROOVE_BOT = 214;
const NOSE_R_GROOVE = 30; // Diameter 60px > groove width 44px -> 8px gouge on EACH wall!

export function StageCollision({ ctx, preset }: Props) {
  const m = ctx.machine;
  const r = m.defaultNoseRadiusMm;
  const [scenario, setScenario] = useState<'groove' | 'microstep'>('groove');
  const [protectionOff, setProtectionOff] = useState(false);
  const [filterMicro, setFilterMicro] = useState(false);
  const [progress, setProgress] = useState(0.72);
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!preset) return;
    if (preset.collisionScenario !== undefined) setScenario(preset.collisionScenario);
    if (preset.protectionOff !== undefined) setProtectionOff(preset.protectionOff);
    if (preset.filterMicro !== undefined) setFilterMicro(preset.filterMicro);
  }, [preset]);

  useEffect(() => {
    if (!playing) {
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(0.05, (ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;
      setProgress((prev) => {
        const next = prev + dt * 0.28;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [playing]);

  const isGroove = scenario === 'groove';

  // Toolpath waypoints for each scenario
  const pathPts = useMemo<Point2D[]>(() => {
    if (isGroove) {
      if (protectionOff) {
        return [
          { x: 472, y: GROOVE_TOP - NOSE_R_GROOVE },
          { x: 264, y: GROOVE_TOP - NOSE_R_GROOVE },
          { x: 264, y: GROOVE_BOT - NOSE_R_GROOVE },
          { x: 264, y: GROOVE_TOP - NOSE_R_GROOVE },
          { x: 108, y: GROOVE_TOP - NOSE_R_GROOVE },
        ];
      }
      return [
        { x: 472, y: GROOVE_TOP - 26 },
        { x: 322, y: GROOVE_TOP - 26 },
      ];
    }
    return filterMicro
      ? [
          { x: 470, y: 138 },
          { x: 84, y: 138 },
        ]
      : [
          { x: 470, y: 138 },
          { x: 276, y: 138 },
        ];
  }, [isGroove, protectionOff, filterMicro]);

  const sample = samplePolylineAt(pathPts, progress);
  const ox = sample.point.x;
  const oy = sample.point.y;

  // In groove + protectionOff: compute how deeply the oversized nose has carved both groove walls!
  const plungeDepthY = useMemo(() => {
    if (!isGroove || !protectionOff) return GROOVE_TOP;
    // Plunge happens during progress ~0.35..0.55; once past 0.55 the groove walls stay fully carved!
    const maxCenterY = progress >= 0.56 ? GROOVE_BOT - NOSE_R_GROOVE : Math.max(GROOVE_TOP - NOSE_R_GROOVE, oy);
    const noseBottom = maxCenterY + NOSE_R_GROOVE;
    return Math.max(GROOVE_TOP, Math.min(GROOVE_BOT, noseBottom));
  }, [isGroove, protectionOff, progress, oy]);

  const carvedWallDepth = Math.max(0, plungeDepthY - GROOVE_TOP);
  const gougeLeftX = 264 - NOSE_R_GROOVE; // 234 (8px into left wall 242)
  const gougeRightX = 264 + NOSE_R_GROOVE; // 294 (8px into right wall 286)

  const carvedGrooveSteelPoly = useMemo(() => {
    if (!isGroove || !protectionOff || carvedWallDepth <= 1) {
      return `46,250 46,${GROOVE_TOP} ${GROOVE_L},${GROOVE_TOP} ${GROOVE_L},${GROOVE_BOT} ${GROOVE_R},${GROOVE_BOT} ${GROOVE_R},${GROOVE_TOP} 514,${GROOVE_TOP} 514,250`;
    }
    const yCut = GROOVE_TOP + carvedWallDepth;
    return [
      `46,250`,
      `46,${GROOVE_TOP}`,
      `${gougeLeftX},${GROOVE_TOP}`,
      `${gougeLeftX},${yCut.toFixed(1)}`,
      `${GROOVE_L},${yCut.toFixed(1)}`,
      `${GROOVE_L},${GROOVE_BOT}`,
      `${GROOVE_R},${GROOVE_BOT}`,
      `${GROOVE_R},${yCut.toFixed(1)}`,
      `${gougeRightX},${yCut.toFixed(1)}`,
      `${gougeRightX},${GROOVE_TOP}`,
      `514,${GROOVE_TOP}`,
      `514,250`,
    ].join(' ');
  }, [isGroove, protectionOff, carvedWallDepth, gougeLeftX, gougeRightX]);

  // Microstep raw allowance peeling right-to-left
  const microStockRightX = Math.max(46, Math.min(514, ox));

  return (
    <div className="space-y-2.5 min-w-0">
      <BlueprintViewport
        hide3dTab
        topExtra={
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setScenario('groove');
                setProtectionOff(false);
                setProgress(0.88);
              }}
              className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer border ${
                isGroove
                  ? 'bg-[#baf3fc] text-[#094754] border-[#0ea5c6]'
                  : 'bg-[#f4efe4] text-[#4e4d46] border-[#c7bfb0]'
              }`}
            >
              1. Канавка &lt; 2R
            </button>
            <button
              type="button"
              onClick={() => {
                setScenario('microstep');
                setFilterMicro(false);
                setProgress(0.88);
              }}
              className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer border ${
                !isGroove
                  ? 'bg-[#baf3fc] text-[#094754] border-[#0ea5c6]'
                  : 'bg-[#f4efe4] text-[#4e4d46] border-[#c7bfb0]'
              }`}
            >
              2. Микроступенька
            </button>
            {isGroove ? (
              <button
                type="button"
                onClick={() => {
                  setProtectionOff((v) => !v);
                  setProgress(0.62);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer border ${
                  protectionOff
                    ? 'bg-[#fee2e2] text-[#991b1b] border-[#dc2626]'
                    : 'bg-[#bbf7d0] text-[#14532d] border-[#16a34a]'
                }`}
              >
                {protectionOff ? '✕ Защита ВЫКЛ' : '✓ Защита ВКЛ'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFilterMicro((v) => !v);
                  setProgress(0.65);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer border ${
                  filterMicro
                    ? 'bg-[#bbf7d0] text-[#14532d] border-[#16a34a]'
                    : 'bg-[#fef3c7] text-[#78350f] border-[#d97706]'
                }`}
              >
                {filterMicro ? '✓ Фильтр 0.003 ВКЛ' : 'Фильтр = 0'}
              </button>
            )}
          </div>
        }
        bottomBar={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (progress >= 0.99) setProgress(0);
                setPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#00b4d2] hover:bg-[#009cb8] text-[#052c35] text-xs font-bold cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Пауза' : 'Проточить'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setProgress(0);
              }}
              aria-label="Сначала"
              className="p-1 rounded-lg border border-[#b5ad9d] bg-[#f4efe4] text-[#4e4d46] hover:text-[#1f211d] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={progress}
              onChange={(e) => {
                setPlaying(false);
                setProgress(Number(e.target.value));
              }}
              aria-label="Ход резца при проверке столкновений"
              className="flex-1 min-w-[120px] accent-[#009cb8] cursor-pointer"
            />
            <span className="font-mono text-[11px] font-bold text-[#4e4d46] tabular-nums">
              {Math.round(progress * 100)}%
            </span>
          </div>
        }
      >
        <svg
          viewBox="0 0 560 268"
          className="w-full h-auto block"
          role="img"
          aria-label="Чертёж настоящего зареза в узкой канавке и ложной аварии на микроступеньке"
        >
          <DraftingSvgDefs prefix="s6" />

          {isGroove ? (
            <>
              <polygon
                points={carvedGrooveSteelPoly}
                fill="url(#s6-steel)"
                stroke="#2a2925"
                strokeWidth="1.4"
              />
              <polygon points={carvedGrooveSteelPoly} fill="url(#s6-hatch)" />

              {/* Nominal groove contour ghost (dashed red when carved!) */}
              <polyline
                points={`46,${GROOVE_TOP} ${GROOVE_L},${GROOVE_TOP} ${GROOVE_L},${GROOVE_BOT} ${GROOVE_R},${GROOVE_BOT} ${GROOVE_R},${GROOVE_TOP} 514,${GROOVE_TOP}`}
                fill="none"
                stroke={protectionOff && carvedWallDepth > 1 ? '#dc2626' : '#1f211d'}
                strokeWidth={protectionOff && carvedWallDepth > 1 ? 1.6 : 2.2}
                strokeDasharray={protectionOff && carvedWallDepth > 1 ? '4 3' : undefined}
              />

              <line x1={GROOVE_L} y1="226" x2={GROOVE_R} y2="226" stroke="#1f211d" strokeWidth="1.5" />
              <text x="264" y="242" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">
                Канавка &lt; 2R ({(r * 2).toFixed(2)} мм)
              </text>

              {protectionOff ? (
                <>
                  {carvedWallDepth > 1 && (
                    <>
                      <rect
                        x={gougeLeftX}
                        y={GROOVE_TOP}
                        width={GROOVE_L - gougeLeftX}
                        height={carvedWallDepth}
                        fill="url(#s6-error-hatch)"
                        stroke="#dc2626"
                        strokeWidth="1.15"
                      />
                      <rect
                        x={GROOVE_R}
                        y={GROOVE_TOP}
                        width={gougeRightX - GROOVE_R}
                        height={carvedWallDepth}
                        fill="url(#s6-error-hatch)"
                        stroke="#dc2626"
                        strokeWidth="1.15"
                      />
                    </>
                  )}
                  <polyline
                    points={pathPts.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                    opacity="0.65"
                  />
                  <CadInsertSvg cx={ox} cy={oy} r={NOSE_R_GROOVE} dirX={1} dirY={-1} danger compact showCenter />
                  <rect x="24" y="10" width="512" height="42" rx="8" fill="#fee2e2" stroke="#dc2626" />
                  <text x="280" y="28" textAnchor="middle" fontSize="11" fontWeight="800" fill="#991b1b">
                    ✕ ЗАРЕЗ БЕЗ АВАРИИ! Пластина шире канавки и срезает обе стенки
                  </text>
                  <text x="280" y="43" textAnchor="middle" fontSize="9.3" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">
                    НЕЛЬЗЯ отключать контроль столкновений — узкие канавки уйдут в брак
                  </text>
                </>
              ) : (
                <>
                  <polyline points="472,124 322,124" fill="none" stroke="#16a34a" strokeWidth="2.6" strokeDasharray="5 3" />
                  <CadInsertSvg cx={ox} cy={oy} r={26} dirX={1} dirY={-1} showCenter />
                  <circle cx="264" cy="176" r={NOSE_R_GROOVE} fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="5 3" />
                  <text x="264" y="180" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#b91c1c">
                    НЕ ВЛЕЗАЕТ!
                  </text>
                  <rect x="24" y="10" width="512" height="42" rx="8" fill="#dcfce7" stroke="#16a34a" />
                  <text x="280" y="28" textAnchor="middle" fontSize="11" fontWeight="800" fill="#14532d">
                    ✓ Авария PS0041 СПАСЛА ДЕТАЛЬ: стойка остановилась до канавки
                  </text>
                  <text x="280" y="43" textAnchor="middle" fontSize="9.3" fill="#166534" fontFamily="IBM Plex Mono, monospace">
                    B-64694RU-1/01 (рис. 5.4.5 a): берите меньший R или канавочный резец
                  </text>
                </>
              )}
            </>
          ) : (
            <>
              <polygon
                points="46,250 46,164 252,164 252,170 264,170 264,164 514,164 514,250"
                fill="url(#s6-steel)"
                stroke="#2a2925"
                strokeWidth="1.4"
              />
              <polygon
                points="46,250 46,164 252,164 252,170 264,170 264,164 514,164 514,250"
                fill="url(#s6-hatch)"
              />
              {/* Raw stock layer peeling cleanly right-to-left */}
              {microStockRightX > 48 && (
                <rect
                  x="46"
                  y="153"
                  width={microStockRightX - 46}
                  height="11"
                  fill="url(#s6-stock)"
                  stroke="#083344"
                  strokeWidth="1.1"
                />
              )}
              <polyline
                points="46,164 252,164 252,170 264,170 264,164 514,164"
                fill="none"
                stroke="#1f211d"
                strokeWidth="2.2"
              />

              <circle cx="258" cy="167" r="22" fill="none" stroke="#d97706" strokeWidth="1.8" strokeDasharray="3 3" />
              <text x="258" y="212" textAnchor="middle" fontSize="10.2" fontWeight="800" fill="#1f211d">
                Микроступенька 0.002 мм (после CAM / округления)
              </text>
              <text x="258" y="227" textAnchor="middle" fontSize="9.2" fontWeight="600" fill="#4e4d46">
                Меньше радиуса R{r} — реального зареза здесь нет
              </text>

              {filterMicro ? (
                <>
                  <polyline points="470,138 84,138" fill="none" stroke="#16a34a" strokeWidth="2.6" strokeDasharray="5 3" />
                  <CadInsertSvg cx={ox} cy={oy} r={26} dirX={1} dirY={-1} showCenter />
                  <rect x="24" y="10" width="512" height="42" rx="8" fill="#dcfce7" stroke="#16a34a" />
                  <text x="280" y="28" textAnchor="middle" fontSize="11" fontWeight="800" fill="#14532d">
                    ✓ Микроход 0.002 мм сглажен — ложной PS0041 нет!
                  </text>
                  <text x="280" y="43" textAnchor="middle" fontSize="9.3" fill="#166534" fontFamily="IBM Plex Mono, monospace">
                    Порог 0.002–0.005 мм пропускает шум CAM, но защита от зареза ВКЛ
                  </text>
                </>
              ) : (
                <>
                  <polyline points="470,138 276,138" fill="none" stroke="#009cb8" strokeWidth="2.4" strokeDasharray="5 3" />
                  {progress > 0.7 && (
                    <>
                      <line x1="276" y1="138" x2="314" y2="138" stroke="#dc2626" strokeWidth="4" />
                      <polygon points="322,138 310,132 310,144" fill="#dc2626" />
                      <text x="398" y="124" textAnchor="middle" fontSize="9.8" fontWeight="800" fill="#b91c1c">
                        Вектор дёрнулся назад!
                      </text>
                    </>
                  )}
                  <CadInsertSvg cx={ox} cy={oy} r={26} dirX={1} dirY={-1} danger showCenter />
                  <rect x="24" y="10" width="512" height="42" rx="8" fill="#fef3c7" stroke="#d97706" />
                  <text x="280" y="28" textAnchor="middle" fontSize="11" fontWeight="800" fill="#78350f">
                    ⚠ ЛОЖНАЯ PS0041: на стыке 0.002 мм вектор развернулся назад
                  </text>
                  <text x="280" y="43" textAnchor="middle" fontSize="9.3" fill="#92400e" fontFamily="IBM Plex Mono, monospace">
                    B-64694RU-1/01 (рис. 5.4.6 d): уберите микрокадр или настройте 5010
                  </text>
                </>
              )}
            </>
          )}
        </svg>
      </BlueprintViewport>
    </div>
  );
}

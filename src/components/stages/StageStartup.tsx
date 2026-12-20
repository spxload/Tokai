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

const NOSE_R = 18;
const STEEL_TOP_Y = 144;
const STEEL_BOT_Y = 228;
const FACE_Z0_X = 360;
const PART_LEFT_X = 64;

export function StageStartup({ ctx, preset }: Props) {
  const m = ctx.machine;
  const comp = m.outerContourComp;
  const [safeMode, setSafeMode] = useState(true);
  const [startupStyle, setStartupStyle] = useState<'direct' | 'detour'>('direct');
  const [progress, setProgress] = useState(0.76);
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!preset) return;
    if (preset.safeMode !== undefined) setSafeMode(preset.safeMode);
    if (preset.startupStyle !== undefined) setStartupStyle(preset.startupStyle);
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

  const pathPts = useMemo<Point2D[]>(() => {
    if (safeMode) {
      const targetCy = STEEL_TOP_Y - NOSE_R; // 126 -> bottom of nose exactly tangent to y=144
      return startupStyle === 'detour'
        ? [
            { x: 512, y: 84 },
            { x: 432, y: targetCy },
            { x: 394, y: targetCy },
            { x: 96, y: targetCy },
          ]
        : [
            { x: 512, y: 84 },
            { x: 394, y: targetCy },
            { x: 96, y: targetCy },
          ];
    }
    // Unsafe startup ON steel: A(340, 144) has offset=0 so nose bottom is 18px INSIDE steel (y=162);
    // linearly ramps to full R at B(184, 126) -> bottom reaches nominal y=144, then flat to C(96, 126)!
    return [
      { x: 340, y: STEEL_TOP_Y },
      { x: 184, y: STEEL_TOP_Y - NOSE_R },
      { x: 96, y: STEEL_TOP_Y - NOSE_R },
    ];
  }, [safeMode, startupStyle]);

  const sample = samplePolylineAt(pathPts, progress);
  const ox = sample.point.x;
  const oy = sample.point.y;

  // Live raw allowance strip (y = 132..144) peels off as cutter passes left of Z0=360
  const stockRightX = Math.max(PART_LEFT_X, Math.min(FACE_Z0_X, ox));

  // In unsafe mode, compute the REAL carved diagonal wedge strictly INSIDE steel (y = 144..162) behind cutter ox!
  const gougeStartX = 340;
  const gougeEndX = 184;
  const carvedFrontX = Math.max(gougeEndX, Math.min(gougeStartX, ox));
  const hasGouge = !safeMode && ox < gougeStartX - 1;
  // Linear depth at any x in [184..340]: depth(340) = NOSE_R (18px), depth(184) = 0
  const gougeBottomYAt = (x: number) =>
    STEEL_TOP_Y + NOSE_R * Math.max(0, Math.min(1, (x - gougeEndX) / (gougeStartX - gougeEndX)));

  const carvedSteelPoly = useMemo(() => {
    if (!hasGouge) {
      return `${PART_LEFT_X},${STEEL_BOT_Y} ${PART_LEFT_X},${STEEL_TOP_Y} ${FACE_Z0_X},${STEEL_TOP_Y} ${FACE_Z0_X},${STEEL_BOT_Y}`;
    }
    const frontDepthY = gougeBottomYAt(carvedFrontX);
    const pts = [
      `${PART_LEFT_X},${STEEL_BOT_Y}`,
      `${PART_LEFT_X},${STEEL_TOP_Y}`,
      `${carvedFrontX.toFixed(1)},${STEEL_TOP_Y}`,
      ...(frontDepthY > STEEL_TOP_Y + 0.4 ? [`${carvedFrontX.toFixed(1)},${frontDepthY.toFixed(1)}`] : []),
      `${gougeStartX},${(STEEL_TOP_Y + NOSE_R).toFixed(1)}`,
      `${gougeStartX},${STEEL_TOP_Y}`,
      `${FACE_Z0_X},${STEEL_TOP_Y}`,
      `${FACE_Z0_X},${STEEL_BOT_Y}`,
    ];
    return pts.join(' ');
  }, [hasGouge, carvedFrontX]);

  const carvedWedgePoly = useMemo(() => {
    if (!hasGouge) return '';
    const frontDepthY = gougeBottomYAt(carvedFrontX);
    return [
      `${gougeStartX},${STEEL_TOP_Y}`,
      `${carvedFrontX.toFixed(1)},${STEEL_TOP_Y}`,
      `${carvedFrontX.toFixed(1)},${frontDepthY.toFixed(1)}`,
      `${gougeStartX},${(STEEL_TOP_Y + NOSE_R).toFixed(1)}`,
    ].join(' ');
  }, [hasGouge, carvedFrontX]);

  return (
    <div className="space-y-2.5 min-w-0">
      <BlueprintViewport
        hide3dTab
        topExtra={
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setSafeMode(true);
                setProgress(0.76);
              }}
              className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer border transition-colors ${
                safeMode
                  ? 'bg-[#bbf7d0] text-[#14532d] border-[#16a34a]'
                  : 'bg-[#f4efe4] text-[#4e4d46] border-[#c7bfb0] hover:border-[#757166]'
              }`}
            >
              ✓ В воздухе
            </button>
            <button
              type="button"
              onClick={() => {
                setSafeMode(false);
                setProgress(0.68);
              }}
              className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer border transition-colors ${
                !safeMode
                  ? 'bg-[#fee2e2] text-[#991b1b] border-[#dc2626]'
                  : 'bg-[#f4efe4] text-[#4e4d46] border-[#c7bfb0] hover:border-[#757166]'
              }`}
            >
              ✕ Пуск на детали
            </button>
            {safeMode && (
              <div className="inline-flex rounded-md border border-[#8f8778] bg-[#faf6ec]/75 overflow-hidden divide-x divide-[#c5bcac]">
                <button
                  type="button"
                  onClick={() => setStartupStyle('direct')}
                  className={`px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                    startupStyle === 'direct' ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#4e4d46]'
                  }`}
                >
                  Тип A
                </button>
                <button
                  type="button"
                  onClick={() => setStartupStyle('detour')}
                  className={`px-2 py-1 text-[10.5px] font-bold cursor-pointer ${
                    startupStyle === 'detour' ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#4e4d46]'
                  }`}
                >
                  Тип B
                </button>
              </div>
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
              aria-label="Позиция прохода пуска коррекции"
              className="flex-1 min-w-[120px] accent-[#009cb8] cursor-pointer"
            />
            <span className="font-mono text-[11px] font-bold text-[#4e4d46] tabular-nums">
              {Math.round(progress * 100)}%
            </span>
          </div>
        }
      >
        <svg
          viewBox="0 0 560 248"
          className="w-full h-auto block"
          role="img"
          aria-label="Чертёж нарастания коррекции на радиус вдоль кадра пуска"
        >
          <DraftingSvgDefs prefix="s4" />

          {/* Steel workpiece (physically carved on unsafe startup!) */}
          <polygon points={carvedSteelPoly} fill="url(#s4-steel)" stroke="#2a2925" strokeWidth="1.4" />
          <polygon points={carvedSteelPoly} fill="url(#s4-hatch)" />

          {/* Raw finish allowance peeling away right-to-left */}
          {stockRightX > PART_LEFT_X + 2 && (
            <rect
              x={PART_LEFT_X}
              y={STEEL_TOP_Y - 11}
              width={stockRightX - PART_LEFT_X}
              height="11"
              fill="url(#s4-stock)"
              stroke="#083344"
              strokeWidth="1.1"
            />
          )}

          {/* Nominal contour dashed ghost when steel is gouged */}
          {hasGouge && (
            <>
              <polygon points={carvedWedgePoly} fill="url(#s4-error-hatch)" stroke="#dc2626" strokeWidth="1.25" />
              <line
                x1={carvedFrontX}
                y1={STEEL_TOP_Y}
                x2={gougeStartX}
                y2={STEEL_TOP_Y}
                stroke="#dc2626"
                strokeWidth="1.6"
                strokeDasharray="5 3"
              />
            </>
          )}

          <text x="212" y="206" textAnchor="middle" fontSize="11.2" fontWeight="800" fill="#1f211d">
            Деталь (торец Z0 справа)
          </text>

          <line x1={FACE_Z0_X} y1="58" x2={FACE_Z0_X} y2={STEEL_BOT_Y} stroke="#8c8577" strokeDasharray="4 3" strokeWidth="1.2" />
          <text x={FACE_Z0_X} y="50" textAnchor="middle" fontSize="10" fontWeight="800" fill="#096c80" fontFamily="IBM Plex Mono, monospace">
            Торец Z0
          </text>

          {safeMode ? (
            <>
              <rect x="361" y="60" width="184" height="168" fill="#16a34a" fillOpacity="0.08" />
              <text x="454" y="216" textAnchor="middle" fontSize="10" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">
                ВОЗДУХ (запас &gt; 2R)
              </text>

              <circle cx="512" cy="84" r="4.5" fill="#1f211d" />
              <text x="496" y="72" textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#4e4d46" fontFamily="IBM Plex Mono, monospace">
                A: смещ. = 0
              </text>

              <polyline
                points={pathPts.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#16a34a"
                strokeWidth="2.6"
                strokeDasharray="6 3"
              />
              <circle cx="394" cy={STEEL_TOP_Y - NOSE_R} r="4" fill="#16a34a" stroke="#fff" strokeWidth="1.2" />
              <text x="436" y="162" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#146c32">
                B: полный R в воздухе!
              </text>

              <CadInsertSvg cx={ox} cy={oy} r={NOSE_R} dirX={1} dirY={-1} showCenter />

              <rect x="16" y="12" width="330" height="42" rx="8" fill="#dcfce7" stroke="#16a34a" />
              <text x="28" y="29" fontSize="10.8" fontWeight="800" fill="#14532d">
                ✓ {comp} набирается A→B и завершается В ВОЗДУХЕ
              </text>
              <text x="28" y="45" fontSize="9.2" fill="#166534" fontFamily="IBM Plex Mono, monospace">
                К торцу Z0 лодочка подходит уже со 100% R{m.defaultNoseRadiusMm}
              </text>
            </>
          ) : (
            <>
              <polyline
                points={pathPts.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#dc2626"
                strokeWidth="2.4"
                strokeDasharray="5 3"
              />
              <circle cx="340" cy={STEEL_TOP_Y} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
              <text x="340" y="128" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">
                A (0 мм)
              </text>
              <circle cx="184" cy={STEEL_TOP_Y - NOSE_R} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
              <text x="184" y="114" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#b91c1c">
                B (полный R только здесь!)
              </text>

              {hasGouge && (
                <text x="278" y="176" textAnchor="middle" fontSize="9.3" fontWeight="900" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">
                  Косой зарез в металл!
                </text>
              )}

              <CadInsertSvg cx={ox} cy={oy} r={NOSE_R} dirX={1} dirY={-1} danger showCenter />

              <rect x="16" y="12" width="330" height="42" rx="8" fill="#fee2e2" stroke="#dc2626" />
              <text x="28" y="29" fontSize="10.8" fontWeight="800" fill="#991b1b">
                ✕ ЗАРЕЗ: {comp} набиралась прямо по детали!
              </text>
              <text x="28" y="45" fontSize="9.2" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">
                Носик срывает косую ступеньку внутрь диаметра до точки B
              </text>
            </>
          )}
        </svg>
      </BlueprintViewport>

      <div className="bg-[#faf7f0] border border-[#b5ad9d] rounded-xl px-3.5 py-2.5 text-xs text-[#3f3f3a] leading-relaxed">
        {safeMode ? (
          startupStyle === 'direct' ? (
            <span>
              <strong className="text-[#1f211d]">Прямой вход (базовый Тип A):</strong> стойка ведёт резец кратчайшей
              прямой A→B в воздухе — самый компактный вариант для мелких деталей Ø1–10 мм.
            </span>
          ) : (
            <span>
              <strong className="text-[#1f211d]">Обходной вход (Тип B):</strong> стойка сначала смещается перпендикулярно
              и только затем выходит к контуру — на тесных деталях может задеть соседний уступ.
            </span>
          )
        ) : (
          <span>
            <strong className="text-[#991b1b]">Почему так произошло:</strong> по алгоритму FANUC коррекция не «прыгает»
            мгновенно, а плавно добирается от <strong>0</strong> до <strong>R</strong> к концу кадра пуска — поэтому
            кадр с {comp} должен заканчиваться в воздухе до Z0!
          </span>
        )}
      </div>
    </div>
  );
}

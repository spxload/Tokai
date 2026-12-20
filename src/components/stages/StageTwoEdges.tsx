import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { computeTwoEdgeOffsets } from '../../math/kinematics';
import { BlueprintViewport } from './BlueprintViewport';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

type EdgeSwitchMode = 'in-motion' | 'standalone' | 'in-g71';

const GROOVE_L = 176;
const GROOVE_R = 344;
const TOP_Y = 140;
const FLOOR_Y = 186;
const BOT_Y = 226;

export function StageTwoEdges({ ctx, preset }: Props) {
  const isSwiss = ctx.machine.zAxisDirection === -1;
  const [widthMm, setWidthMm] = useState<number>(isSwiss ? 0.5 : 2.0);
  const [mode, setMode] = useState<EdgeSwitchMode>('in-motion');
  const [progress, setProgress] = useState<number>(0.72);
  const [playing, setPlaying] = useState<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    setWidthMm(ctx.machine.zAxisDirection === -1 ? 0.5 : 2.0);
    setMode('in-motion');
    setProgress(0.72);
    setPlaying(false);
  }, [ctx.machine.id, ctx.machine.zAxisDirection]);

  useEffect(() => {
    if (preset?.edgeSwitchMode) {
      setMode(preset.edgeSwitchMode);
      setProgress(0.72);
    }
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

  const offsets = computeTwoEdgeOffsets(
    0,
    widthMm,
    ctx.machine.defaultNoseRadiusMm,
    ctx.machine.zAxisDirection
  );
  const isSafe = mode === 'in-motion';
  const insertW = Math.max(36, Math.min(76, widthMm * 25));
  const zDeltaSign = isSwiss ? '−' : '+';

  // Compute live 3-phase groove cutting pass:
  //   0.00..0.30 -> plunge straight down at left wall GROOVE_L with left edge T0111
  //   0.30..0.78 -> traverse rightward across groove floor, switching to T0112 at midpoint (0.48)
  //   0.78..1.00 -> retract vertically back out into air
  let leftEdgeX = GROOVE_L;
  let tipY = 122;
  let carvedDepthY = TOP_Y;
  let carvedRightX = GROOVE_L + insertW;

  const targetEndLeftX =
    mode === 'in-g71'
      ? Math.min(406, GROOVE_R - 4) // G71 ignores T0112 -> left edge goes to GROOVE_R, right edge crashes into wall!
      : GROOVE_R - insertW;

  if (progress <= 0.3) {
    const t = progress / 0.3;
    leftEdgeX = GROOVE_L;
    tipY = 122 + (FLOOR_Y - 122) * t;
    carvedDepthY = Math.max(TOP_Y, tipY);
    carvedRightX = GROOVE_L + insertW;
  } else if (progress <= 0.78) {
    const t = (progress - 0.3) / 0.48;
    leftEdgeX = GROOVE_L + (targetEndLeftX - GROOVE_L) * t;
    tipY = FLOOR_Y;
    carvedDepthY = FLOOR_Y;
    carvedRightX = leftEdgeX + insertW;
  } else {
    const t = (progress - 0.78) / 0.22;
    leftEdgeX = targetEndLeftX;
    tipY = FLOOR_Y - (FLOOR_Y - 118) * t;
    carvedDepthY = FLOOR_Y;
    carvedRightX = targetEndLeftX + insertW;
  }

  const rightEdgeX = leftEdgeX + insertW;
  const insertCenterX = (leftEdgeX + rightEdgeX) / 2;
  const insertTopY = tipY - 94;

  const rightEdgeActive = mode === 'in-motion' && progress >= 0.48;
  const gougeRightBeyondWall = mode === 'in-g71' && carvedRightX > GROOVE_R + 1;
  const standaloneGlitch = mode === 'standalone' && progress >= 0.48;

  // Dynamic steel polygon physically carved out by the moving two-edge grooving insert!
  const steelPoly =
    carvedDepthY <= TOP_Y + 0.5
      ? `24,${BOT_Y} 24,${TOP_Y} 496,${TOP_Y} 496,${BOT_Y}`
      : standaloneGlitch
      ? `24,${BOT_Y} 24,${TOP_Y} ${GROOVE_L},${TOP_Y} ${GROOVE_L},${carvedDepthY.toFixed(1)} ${(GROOVE_L + 72).toFixed(1)},${carvedDepthY.toFixed(1)} ${(GROOVE_L + 84).toFixed(1)},${(carvedDepthY + 12).toFixed(1)} ${carvedRightX.toFixed(1)},${(carvedDepthY + 12).toFixed(1)} ${carvedRightX.toFixed(1)},${TOP_Y} 496,${TOP_Y} 496,${BOT_Y}`
      : `24,${BOT_Y} 24,${TOP_Y} ${GROOVE_L},${TOP_Y} ${GROOVE_L},${carvedDepthY.toFixed(1)} ${carvedRightX.toFixed(1)},${carvedDepthY.toFixed(1)} ${carvedRightX.toFixed(1)},${TOP_Y} 496,${TOP_Y} 496,${BOT_Y}`;

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <span className="font-mono text-[11px] font-extrabold text-[#094754] tabular-nums">
          ΔZ = {zDeltaSign}{widthMm.toFixed(2)} мм · T={offsets.leftTip} / T={offsets.rightTip}
        </span>
      }
      bottomBar={
        <div className="space-y-2">
          {/* Live groove playback */}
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
              {playing ? 'Пауза' : 'Проточить канавку'}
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
              aria-label="Ход проточки канавки двумя кромками"
              className="flex-1 min-w-[120px] accent-[#009cb8] cursor-pointer"
            />
            <span className="font-mono text-[11px] font-bold text-[#4e4d46] tabular-nums">
              {Math.round(progress * 100)}%
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('in-motion');
                setProgress(0.72);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                mode === 'in-motion'
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#1f211d] hover:bg-[#ebe4d4]'
              }`}
            >
              ✓ В кадре хода (Z3.5 T0112 ;)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('standalone');
                setProgress(0.72);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                mode === 'standalone'
                  ? 'bg-[#fee2e2] border-[#dc2626] text-[#7f1d1d]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#1f211d] hover:bg-[#ebe4d4]'
              }`}
            >
              ✕ Отдельной строкой (T0112 ;)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('in-g71');
                setProgress(0.76);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                mode === 'in-g71'
                  ? 'bg-[#fee2e2] border-[#dc2626] text-[#7f1d1d]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#1f211d] hover:bg-[#ebe4d4]'
              }`}
            >
              ✕ Внутри цикла G71
            </button>
          </div>

          <label className="flex items-center gap-3 rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 px-2.5 py-1.5 text-xs">
            <span className="font-bold text-[#3f3e38] shrink-0">Ширина пластины:</span>
            <input
              type="range"
              min={0.5}
              max={3.0}
              step={0.1}
              value={widthMm}
              onChange={(e) => setWidthMm(Number(e.target.value))}
              className="flex-1 accent-[#009cb8] cursor-pointer"
            />
            <span className="font-mono font-extrabold text-[#096c80] tabular-nums shrink-0">
              {widthMm.toFixed(1)} мм
            </span>
          </label>

          <div
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-start gap-2 ${
              isSafe
                ? 'bg-[#dcfce7]/75 border-[#16a34a] text-[#14532d]'
                : 'bg-[#fee2e2]/80 border-[#dc2626] text-[#7f1d1d]'
            }`}
          >
            {isSafe ? (
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 leading-snug">
              {mode === 'in-motion' &&
                `Вектор в конечной точке пересчитывается по T0112 (сдвиг Z${zDeltaSign}${widthMm.toFixed(1)} мм, T=${offsets.rightTip}). ${
                  isSwiss
                    ? 'На Sowin обязательно проверить на воздухе, не проворачивает ли смена T блок.'
                    : ''
                }`}
              {mode === 'standalone' &&
                'Пустая строка T0112 ; без координат внутри коррекции съедает окно предчтения и срывает вектор пересечения на дне канавки (разд. 1.4 / 5.4.3).'}
              {mode === 'in-g71' &&
                `Внутри профиля P…Q цикла G71 команда T0112 игнорируется стойкой (B-64694RU-1/01, стр. 40) — правая кромка врезается в стенку на ширину пластины (${widthMm.toFixed(1)} мм)!`}
            </div>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 242"
        className="w-full h-auto block"
        role="img"
        aria-label="Схема двух кромок одной прямой пластины (T0111 и T0112) и смены корректора в резе"
      >
        <DraftingSvgDefs prefix="twoe" />

        {/* Live steel bar physically carved out by the grooving insert! */}
        <polygon points={steelPoly} fill="url(#twoe-steel)" stroke="#23221d" strokeWidth="1.25" />
        <polygon points={steelPoly} fill="url(#twoe-hatch)" opacity="0.45" />

        {/* Nominal target groove outline (dashed) */}
        <polyline
          points={`${GROOVE_L},${TOP_Y} ${GROOVE_L},${FLOOR_Y} ${GROOVE_R},${FLOOR_Y} ${GROOVE_R},${TOP_Y}`}
          fill="none"
          stroke={gougeRightBeyondWall || standaloneGlitch ? '#dc2626' : '#096c80'}
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />

        {/* Red hatched carved overcut when G71 ignores T0112 and right edge crashes into wall! */}
        {gougeRightBeyondWall && (
          <rect
            x={GROOVE_R}
            y={TOP_Y}
            width={carvedRightX - GROOVE_R}
            height={FLOOR_Y - TOP_Y}
            fill="url(#twoe-error-hatch)"
            stroke="#dc2626"
            strokeWidth="1.2"
          />
        )}

        {/* Red hatched glitch step when standalone T0112; breaks look-ahead */}
        {standaloneGlitch && (
          <rect
            x={GROOVE_L + 84}
            y={FLOOR_Y}
            width={Math.max(8, carvedRightX - (GROOVE_L + 84))}
            height="12"
            fill="url(#twoe-error-hatch)"
            stroke="#dc2626"
            strokeWidth="1.2"
          />
        )}

        {/* Straight two-edge grooving insert */}
        <rect
          x={leftEdgeX}
          y={insertTopY}
          width={insertW}
          height="94"
          rx="8"
          fill={isSafe ? '#f7e6a3' : '#fecaca'}
          stroke={isSafe ? '#23221d' : '#dc2626'}
          strokeWidth="1.6"
        />
        {/* Holder shank above */}
        <rect
          x={insertCenterX - 15}
          y={Math.max(4, insertTopY - 26)}
          width="30"
          height="28"
          fill="#c4bcb0"
          stroke="#23221d"
          strokeWidth="1.2"
        />

        {/* Active cutting edge glow markers on insert bottom corners */}
        <circle
          cx={leftEdgeX + 6}
          cy={tipY - 6}
          r={rightEdgeActive ? 4.5 : 7}
          fill="#baf3fc"
          stroke="#0284c7"
          strokeWidth={rightEdgeActive ? 1.2 : 2.2}
        />
        <circle cx={leftEdgeX} cy={tipY} r="3.8" fill="#0284c7" stroke="#fff" strokeWidth="1.2" />

        <circle
          cx={rightEdgeX - 6}
          cy={tipY - 6}
          r={rightEdgeActive ? 7 : 4.5}
          fill="#dcfce7"
          stroke="#16a34a"
          strokeWidth={rightEdgeActive ? 2.2 : 1.2}
        />
        <circle cx={rightEdgeX} cy={tipY} r="3.8" fill="#16a34a" stroke="#fff" strokeWidth="1.2" />

        {/* Left edge callout box (T0111) */}
        <rect
          x="16"
          y="16"
          width="156"
          height="44"
          rx="6"
          fill={!rightEdgeActive ? '#e0f7fc' : '#f4efe4'}
          stroke="#0284c7"
          strokeWidth={!rightEdgeActive ? 1.8 : 1.1}
        />
        <text x="24" y="34" fontSize="10.2" fontWeight="900" fill="#094754" fontFamily="IBM Plex Mono, monospace">
          T0111 (Левая {!rightEdgeActive ? '●' : ''})
        </text>
        <text x="24" y="50" fontSize="9.2" fontWeight="700" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">
          Z=0.00 · R{offsets.radiusMm} · T={offsets.leftTip}
        </text>

        {/* Right edge callout box (T0112) */}
        <rect
          x="344"
          y="16"
          width="160"
          height="44"
          rx="6"
          fill={rightEdgeActive ? '#dcfce7' : '#f4efe4'}
          stroke={mode === 'in-g71' ? '#dc2626' : '#16a34a'}
          strokeWidth={rightEdgeActive ? 1.8 : 1.1}
        />
        <text x="352" y="34" fontSize="10.2" fontWeight="900" fill={mode === 'in-g71' ? '#991b1b' : '#14532d'} fontFamily="IBM Plex Mono, monospace">
          T0112 ({mode === 'in-g71' ? 'ИГНОР!' : rightEdgeActive ? 'Правая ●' : 'Правая'})
        </text>
        <text x="352" y="50" fontSize="9.2" fontWeight="700" fill="#1f211d" fontFamily="IBM Plex Mono, monospace">
          Z{zDeltaSign}{widthMm.toFixed(2)} · R{offsets.radiusMm} · T={offsets.rightTip}
        </text>

        {/* Status banner bottom */}
        <text
          x="260"
          y="214"
          textAnchor="middle"
          fontSize="10.2"
          fontWeight="900"
          fill={isSafe ? '#146c32' : '#b91c1c'}
          fontFamily="IBM Plex Mono, monospace"
        >
          {mode === 'in-motion'
            ? rightEdgeActive
              ? '✓ Кромка T0112 активна — правая стенка в размер!'
              : '✓ Врезание левой кромкой T0111 у левой стенки'
            : mode === 'standalone'
            ? '✕ Ошибка: пустой кадр T0112 ; сорвал вектор на дне'
            : '✕ Ошибка: G71 проигнорировал T0112 → зарез правой стенки!'}
        </text>
      </svg>
    </BlueprintViewport>
  );
}

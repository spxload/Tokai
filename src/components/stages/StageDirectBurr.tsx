import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { BlueprintViewport } from './BlueprintViewport';
import { CadInsertSvg } from './CadInsertSvg';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

const PART_LEFT_X = 44;
const FACE_Z0_X = 346;
const TOP_Y = 114;
const BOT_Y = 216;
const CHAMFER_SIZE = 32; // (314, 114) -> (346, 146)
const NOSE_R = 12;

export function StageDirectBurr({ preset }: Props) {
  const [seq, setSeq] = useState<'bad-cyl-first' | 'good-chamfer-first'>('good-chamfer-first');
  const [cccRound, setCccRound] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0.78);
  const [playing, setPlaying] = useState<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!preset) return;
    if (preset.burrSequence) setSeq(preset.burrSequence);
    if (preset.cccRoundCorner !== undefined) setCccRound(preset.cccRoundCorner);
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

  const isGood = seq === 'good-chamfer-first';

  // Live metal-cutting kinematics for BOTH modes:
  // Good mode (Face -> Chamfer -> Cylinder, RIGHT -> LEFT):
  //   Phase 1 (0..0.46): slices 45° chamfer from (346, 130) up-left to (312, 96), physically carving the steel corner!
  //   Phase 2 (0.46..1.0): finishes OD cylinder from x=312 leftwards to x=72 peeling dark raw allowance cleanly!
  // Bad mode (Cylinder straight into unsupported free face Z0, LEFT -> RIGHT):
  //   Feeds x=84 -> 346 peeling raw stock; once tool reaches unsupported corner (x > 314), red burr flap extrudes out!
  let toolX = 330;
  let toolY = TOP_Y - NOSE_R;
  let toolDirX: 1 | -1 = 1;
  let chamferCutT = 0; // 0..1 fraction of chamfer corner carved away
  let stockLeftX = PART_LEFT_X;
  let stockRightX = FACE_Z0_X;
  let burrGrowth = 0;

  if (isGood) {
    toolDirX = 1;
    if (progress <= 0.46) {
      chamferCutT = progress / 0.46;
      // Tangent contact along 45° chamfer from (346, 130) to (312, 96), normal = (+0.707, -0.707)
      const contactX = FACE_Z0_X - CHAMFER_SIZE * chamferCutT;
      const contactY = TOP_Y + CHAMFER_SIZE * (1 - chamferCutT);
      toolX = contactX + NOSE_R * Math.SQRT1_2;
      toolY = contactY - NOSE_R * Math.SQRT1_2;
      stockLeftX = PART_LEFT_X;
      stockRightX = FACE_Z0_X - CHAMFER_SIZE;
    } else {
      chamferCutT = 1;
      const t2 = (progress - 0.46) / 0.54;
      const cylX = FACE_Z0_X - CHAMFER_SIZE - (FACE_Z0_X - CHAMFER_SIZE - 76) * t2;
      toolX = cylX;
      toolY = TOP_Y - NOSE_R;
      stockLeftX = PART_LEFT_X;
      stockRightX = Math.max(PART_LEFT_X, cylX);
    }
  } else {
    toolDirX = -1; // Feeding LEFT -> RIGHT directly into free face Z0
    const contactX = 84 + (FACE_Z0_X - 84) * progress;
    toolX = contactX;
    toolY = TOP_Y - NOSE_R;
    // Uncut stock remains ahead of cutter (to the right)
    stockLeftX = Math.min(FACE_Z0_X, contactX);
    stockRightX = FACE_Z0_X;
    burrGrowth = Math.max(0, Math.min(1, (contactX - 310) / 36));
  }

  // Dynamic steel polygon with live progressive chamfer carving in good mode!
  const chamferX = FACE_Z0_X - CHAMFER_SIZE * chamferCutT;
  const chamferY = TOP_Y + CHAMFER_SIZE * (1 - chamferCutT);
  const steelPoly = isGood
    ? chamferCutT <= 0.01
      ? `${PART_LEFT_X},${BOT_Y} ${PART_LEFT_X},${TOP_Y} ${FACE_Z0_X},${TOP_Y} ${FACE_Z0_X},${BOT_Y}`
      : chamferCutT >= 0.99
      ? `${PART_LEFT_X},${BOT_Y} ${PART_LEFT_X},${TOP_Y} ${FACE_Z0_X - CHAMFER_SIZE},${TOP_Y} ${FACE_Z0_X},${TOP_Y + CHAMFER_SIZE} ${FACE_Z0_X},${BOT_Y}`
      : `${PART_LEFT_X},${BOT_Y} ${PART_LEFT_X},${TOP_Y} ${FACE_Z0_X},${TOP_Y} ${FACE_Z0_X},${chamferY.toFixed(1)} ${chamferX.toFixed(1)},${chamferY.toFixed(1)} ${FACE_Z0_X},${TOP_Y + CHAMFER_SIZE} ${FACE_Z0_X},${BOT_Y}`
    : `${PART_LEFT_X},${BOT_Y} ${PART_LEFT_X},${TOP_Y} ${FACE_Z0_X},${TOP_Y} ${FACE_Z0_X},${BOT_Y}`;

  // Clean exact progressive chamfer steel polygon: before chamfer is fully done, carve diagonally from bottom of chamfer up to current tool contact!
  const cleanSteelPoly =
    isGood && chamferCutT > 0.01 && chamferCutT < 0.99
      ? `${PART_LEFT_X},${BOT_Y} ${PART_LEFT_X},${TOP_Y} ${chamferX.toFixed(1)},${TOP_Y} ${chamferX.toFixed(1)},${chamferY.toFixed(1)} ${FACE_Z0_X},${TOP_Y + CHAMFER_SIZE} ${FACE_Z0_X},${BOT_Y}`
      : steelPoly;

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <span className="font-mono text-[10.5px] font-extrabold text-[#78350f] bg-[#fef3c7] border border-[#d97706] px-2 py-0.5 rounded">
          Технология резания (вне PDF FANUC)
        </span>
      }
      bottomBar={
        <div className="space-y-2">
          {/* Docked playback controls */}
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
              aria-label="Позиция прохода снятия фаски и цилиндра"
              className="flex-1 min-w-[120px] accent-[#009cb8] cursor-pointer"
            />
            <span className="font-mono text-[11px] font-bold text-[#4e4d46] tabular-nums">
              {Math.round(progress * 100)}%
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSeq('good-chamfer-first');
                setProgress(0.72);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                isGood
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#1f211d] hover:bg-[#ebe4d4]'
              }`}
            >
              ✓ Торец → Фаска → Цилиндр
            </button>
            <button
              type="button"
              onClick={() => {
                setSeq('bad-cyl-first');
                setProgress(0.95);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                !isGood
                  ? 'bg-[#fee2e2] border-[#dc2626] text-[#7f1d1d]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#1f211d] hover:bg-[#ebe4d4]'
              }`}
            >
              ✕ Цилиндр прямо в острый торец
            </button>
            <button
              type="button"
              onClick={() => setCccRound((v) => !v)}
              aria-pressed={cccRound}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                cccRound
                  ? 'bg-[#baf3fc]/85 border-[#0ea5c6] text-[#094754]'
                  : 'bg-[#faf6ec]/75 border-[#8f8778] text-[#3f3e38]'
              }`}
            >
              19607#2 CCC = {cccRound ? '1 (дуга)' : '0 (ломаная)'}
            </button>
          </div>

          <div
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-start gap-2 ${
              isGood
                ? 'bg-[#dcfce7]/75 border-[#16a34a] text-[#14532d]'
                : 'bg-[#fee2e2]/80 border-[#dc2626] text-[#7f1d1d]'
            }`}
          >
            {isGood ? (
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 leading-snug">
              {isGood
                ? `Проход сначала снимает фаску 45°, а затем чистовой цилиндр уходит без выдавливания металла на торец. ${
                    cccRound
                      ? 'Включён FANUC 19607#2 CCC=1 — внешний угол обходится по окружности без следа разворота.'
                      : 'При 19607#2 CCC=0 внешний угол обходится по ломаной линии.'
                  }`
                : 'Перед кромкой у свободного торца Z0 нет опоры: при выходе цилиндра на край последняя порция металла отгибается наружу в заусенец.'}
            </div>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 226"
        className="w-full h-auto block"
        role="img"
        aria-label="Схема образования заусенца на торце и порядка Торец → Фаска → Цилиндр"
      >
        <DraftingSvgDefs prefix="burr" />

        {/* Live steel cross section (chamfer corner physically sliced away during phase 1!) */}
        <polygon points={cleanSteelPoly} fill="url(#burr-steel)" stroke="#23221d" strokeWidth="1.3" />
        <polygon points={cleanSteelPoly} fill="url(#burr-hatch)" opacity="0.45" />

        {/* Raw finish stock layer peeling away dynamically as cutter moves */}
        {stockRightX - stockLeftX > 2 && (
          <rect
            x={stockLeftX}
            y={TOP_Y - 10}
            width={stockRightX - stockLeftX}
            height="10"
            fill="url(#burr-stock)"
            stroke="#083344"
            strokeWidth="1.05"
          />
        )}

        {/* Dashed ghost of the sharp corner being sliced off in good mode */}
        {isGood && chamferCutT > 0.05 && (
          <polyline
            points={`${FACE_Z0_X - CHAMFER_SIZE},${TOP_Y} ${FACE_Z0_X},${TOP_Y} ${FACE_Z0_X},${TOP_Y + CHAMFER_SIZE}`}
            fill="none"
            stroke="#8c8577"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
        )}

        {/* Progressive pushed-out burr flap growing when tool reaches unsupported face Z0 */}
        {!isGood && burrGrowth > 0.05 && (
          <g>
            <path
              d={`M ${FACE_Z0_X} ${TOP_Y} Q ${FACE_Z0_X + 22 * burrGrowth} ${TOP_Y - 4 * burrGrowth} ${FACE_Z0_X + 26 * burrGrowth} ${TOP_Y + 18 * burrGrowth} Q ${FACE_Z0_X + 12 * burrGrowth} ${TOP_Y + 22 * burrGrowth} ${FACE_Z0_X} ${TOP_Y + 12 * burrGrowth} Z`}
              fill="#fecaca"
              stroke="#dc2626"
              strokeWidth="1.8"
            />
            {burrGrowth > 0.4 && (
              <>
                <line x1={FACE_Z0_X + 20 * burrGrowth} y1={TOP_Y + 2} x2="404" y2="74" stroke="#dc2626" strokeWidth="1.3" />
                <text x="408" y="72" fontSize="10.5" fontWeight="900" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">
                  ✕ Заусенец!
                </text>
                <text x="408" y="86" fontSize="9" fontWeight="700" fill="#7f1d1d">
                  нет опоры впереди
                </text>
              </>
            )}
          </g>
        )}

        {/* Clean chamfer edge + CCC corner path in good mode */}
        {isGood && (
          <g>
            {chamferCutT > 0.05 && (
              <line
                x1={chamferX}
                y1={chamferY}
                x2={FACE_Z0_X}
                y2={TOP_Y + CHAMFER_SIZE}
                stroke="#16a34a"
                strokeWidth="3.2"
              />
            )}
            {cccRound ? (
              <path
                d="M 272 96 L 314 96 A 18 18 0 0 1 327 102 L 360 135"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2.1"
                strokeDasharray="4 2"
              />
            ) : (
              <polyline
                points="272,96 322,96 360,135"
                fill="none"
                stroke="#7c7566"
                strokeWidth="2.1"
                strokeDasharray="4 2"
              />
            )}
            <text x="372" y="106" fontSize="10.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">
              ✓ Выход на фаску
            </text>
            <text x="372" y="121" fontSize="9" fontWeight="700" fill="#096c80" fontFamily="IBM Plex Mono, monospace">
              {cccRound ? 'CCC=1: обход по дуге' : 'CCC=0: резкий излом'}
            </text>
          </g>
        )}

        {/* Live cutting VBMT insert */}
        <CadInsertSvg
          cx={toolX}
          cy={toolY}
          r={NOSE_R}
          dirX={toolDirX}
          dirY={-1}
          danger={!isGood && burrGrowth > 0.2}
          compact
          showCenter
        />

        {/* Face Z0 label */}
        <line x1={FACE_Z0_X} y1="18" x2={FACE_Z0_X} y2="220" stroke="#0284c7" strokeWidth="1" strokeDasharray="4 3" />
        <text x={FACE_Z0_X + 6} y="30" fontSize="10" fontWeight="800" fill="#0284c7" fontFamily="IBM Plex Mono, monospace">
          Торец Z0
        </text>

        {/* Legend box top-left (strictly clear of VBMT insert at all positions!) */}
        <g transform="translate(18, 6)">
          <rect x="0" y="0" width="256" height="40" rx="6" fill="#fbf8f0" stroke="#8f8778" />
          <text x="10" y="16" fontSize="9.8" fontWeight="900" fill="#1c1e1a">
            {isGood ? '1. Торец → 2. Фаска → 3. Цилиндр' : 'Цилиндр → острый свободный торец'}
          </text>
          <text x="10" y="31" fontSize="8.9" fontWeight="700" fill="#4e4d46">
            + острее R (0.05 вместо 0.20) + ниже подача у края
          </text>
        </g>
      </svg>
    </BlueprintViewport>
  );
}

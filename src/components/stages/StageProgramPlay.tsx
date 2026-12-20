import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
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

interface ProgramStep {
  code: string;
  note: string;
  tx: number;
  ty: number;
  compActive: boolean;
}

const NOSE_R = 12;

/**
 * Exact outer surface Y(x) of the stepped cylinder + 22.5° cone finished contour:
 *   x in [88..176]  -> y = 124 (large Ø)
 *   x in [176..272] -> linear ramp 124 -> 164 (cone)
 *   x in [272..368] -> y = 164 (small Ø)
 */
function finishedContourY(x: number): number {
  if (x <= 176) return 124;
  if (x >= 272) return 164;
  const t = (x - 176) / (272 - 176);
  return 124 + 40 * t;
}

/**
 * Builds the exact allowance-only raw stock polygon strictly ABOVE the finished steel contour
 * from x = 88 to x = cutX (so it peels cleanly without ever covering the finished steel!).
 */
function buildAllowanceStockPolygon(cutX: number): string {
  const clampedX = Math.max(88, Math.min(368, cutX));
  if (clampedX <= 89) return '';
  const stockTopY = 106;
  const pts: Point2D[] = [
    { x: 88, y: stockTopY },
    { x: clampedX, y: stockTopY },
    { x: clampedX, y: finishedContourY(clampedX) },
  ];
  if (clampedX > 272) pts.push({ x: 272, y: 164 });
  if (clampedX > 176) pts.push({ x: 176, y: 124 });
  pts.push({ x: 88, y: 124 });
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function buildStepsForMachine(ctx: ResolvedContext): ProgramStep[] {
  const m = ctx.machine;
  const d = m.demo;
  const comp = m.outerContourComp;
  const isSwiss = m.id === 'sowin-sz-205e2';
  const safeX = (d.stockDiameterMm + (isSwiss ? 0.4 : 1.0)).toFixed(1);
  const leadInZ = isSwiss ? 'Z-0.2' : 'Z0.2';

  // Exact tangent offset positions for NOSE_R = 12 on y=164 -> cone(40/96) -> y=124:
  // tan(α/2) = 0.200 -> corner shift = 12 * 0.200 = 2.4px
  return [
    {
      code: `${d.toolCode} (${d.spindleSetup})`,
      note: `Вызов лодочки с корректором R+${m.defaultNoseRadiusMm} и вершиной T=${m.primaryTipNumber}.`,
      tx: 486,
      ty: 56,
      compActive: false,
    },
    {
      code: `G00 X${safeX} ${d.safeApproachZ}`,
      note: `Быстрый подход в воздух перед торцом (запас > 2R = ${(m.defaultNoseRadiusMm * 2).toFixed(2)} мм).`,
      tx: 462,
      ty: 82,
      compActive: false,
    },
    {
      code: `G01 ${comp} X${d.smallDiameterMm} ${leadInZ} ${d.finishFeed}`,
      note: `Пуск ${comp} В ВОЗДУХЕ до торца (${leadInZ})! Коррекция набирается к концу кадра, не касаясь металла.`,
      tx: 404,
      ty: 152,
      compActive: true,
    },
    {
      code: `G01 ${d.faceZ}`,
      note: `Подход к торцу Z0 уже со 100% набранной коррекцией — без зареза и ступеньки.`,
      tx: 368,
      ty: 152,
      compActive: true,
    },
    {
      code: `G01 ${d.cylEndZ}`,
      note: `Снимаем припуск по цилиндру Ø${d.smallDiameterMm} мм в сторону ${d.cutDirectionSign}.`,
      tx: 274.4,
      ty: 152,
      compActive: true,
    },
    {
      code: `G01 X${d.largeDiameterMm} ${d.coneEndZ}`,
      note: `Точим конус 22.5° → Ø${d.largeDiameterMm} мм. Стойка заранее сдвинула центр O — недореза нет!`,
      tx: 178.4,
      ty: 112,
      compActive: true,
    },
    {
      code: `G01 ${d.partEndZ}`,
      note: `Проходим большой диаметр Ø${d.largeDiameterMm} мм до конца детали.`,
      tx: 100,
      ty: 112,
      compActive: true,
    },
    {
      code: `G01 X${safeX}`,
      note: `Отводим лодочку из металла по прямой, НЕ отменяя ${comp} на готовой стенке.`,
      tx: 100,
      ty: 68,
      compActive: true,
    },
    {
      code: `G00 G40 X${safeX} ${d.safeApproachZ}`,
      note: `Отмена G40 в воздухе на обратном ходе — чистовой проход завершён.`,
      tx: 462,
      ty: 68,
      compActive: false,
    },
  ];
}

export function StageProgramPlay({ ctx, preset }: Props) {
  const steps = buildStepsForMachine(ctx);
  const [pos, setPos] = useState(4.4);
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    setPos(4.4);
    setPlaying(false);
  }, [ctx.machine.id]);

  useEffect(() => {
    if (preset?.programStepIdx !== undefined) {
      setPlaying(false);
      setPos(Math.max(0, Math.min(steps.length - 1, preset.programStepIdx)));
    }
  }, [preset, steps.length]);

  useEffect(() => {
    if (!playing) {
      lastTsRef.current = null;
      return;
    }
    const maxPos = steps.length - 1;
    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(0.05, (ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;
      setPos((prev) => {
        const next = prev + dt * 0.95;
        if (next >= maxPos) {
          setPlaying(false);
          return maxPos;
        }
        return next;
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [playing, steps.length]);

  const segIdx = Math.min(steps.length - 2, Math.floor(pos));
  const localT = pos - segIdx;
  const from = steps[segIdx];
  const to = steps[segIdx + 1] ?? from;
  const curX = from.tx + (to.tx - from.tx) * localT;
  const curY = from.ty + (to.ty - from.ty) * localT;

  const activeStepIdx = Math.min(steps.length - 1, Math.round(pos));
  const active = steps[activeStepIdx];

  const travelledPoints: Point2D[] = [
    ...steps.slice(0, segIdx + 1).map((s) => ({ x: s.tx, y: s.ty })),
    { x: curX, y: curY },
  ];
  const pathPoints = travelledPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const endMarker = samplePolylineAt(travelledPoints, 1).point;

  // Exact live stock peeling strictly ABOVE the finished steel contour!
  const stockRemainingRightX =
    pos < 3 ? 368 : pos > 6 ? 88 : Math.max(88, Math.min(368, curX));
  const allowancePoly = useMemo(
    () => buildAllowanceStockPolygon(stockRemainingRightX),
    [stockRemainingRightX]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch min-w-0">
      <div className="lg:col-span-7 flex flex-col gap-2 min-w-0">
        <BlueprintViewport
          hide3dTab
          topExtra={
            <span className="text-[11px] font-mono font-bold text-[#4e4d46]">
              Чистовой проход · {ctx.machine.shortName}
            </span>
          }
          bottomBar={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (pos >= steps.length - 1.01) setPos(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#00b4d2] hover:bg-[#009cb8] text-[#052c35] text-xs font-bold cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Пауза' : 'Проточить'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPos((v) => (Math.floor(v) + 1) % steps.length);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#b5ad9d] bg-[#f4efe4] text-[#1f211d] text-xs font-bold hover:bg-[#e8e1d1] cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" /> Кадр
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPos(0);
                }}
                aria-label="Сначала"
                className="p-1 rounded-lg border border-[#b5ad9d] bg-[#f4efe4] text-[#4e4d46] hover:text-[#1f211d] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={0}
                max={steps.length - 1}
                step={0.05}
                value={pos}
                onChange={(e) => {
                  setPlaying(false);
                  setPos(Number(e.target.value));
                }}
                aria-label="Позиция в чистовой программе"
                className="flex-1 min-w-[100px] accent-[#009cb8] cursor-pointer"
              />
            </div>
          }
        >
          <svg
            viewBox="0 0 520 226"
            className="w-full h-auto block"
            role="img"
            aria-label="Пошаговая симуляция чистовой программы со снятием припуска"
          >
            <DraftingSvgDefs prefix="s7" />

            {/* Air lead-in zone right of Z0 */}
            <rect x="369" y="50" width="138" height="154" fill="#16a34a" fillOpacity="0.07" />
            <line x1="368" y1="50" x2="368" y2="204" stroke="#8c8577" strokeDasharray="4 3" strokeWidth="1.2" />
            <text x="368" y="43" textAnchor="middle" fontSize="9.8" fontWeight="800" fill="#096c80" fontFamily="IBM Plex Mono, monospace">
              Z0
            </text>
            <text x="438" y="196" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">
              Пуск в воздухе
            </text>

            {/* Finished steel contour */}
            <polygon
              points="88,204 88,124 176,124 272,164 368,164 368,204"
              fill="url(#s7-steel)"
              stroke="#2a2925"
              strokeWidth="1.4"
            />
            <polygon
              points="88,204 88,124 176,124 272,164 368,164 368,204"
              fill="url(#s7-hatch)"
            />

            {/* Exact allowance-only raw stock shell strictly ABOVE finished contour peeling cleanly at curX! */}
            {allowancePoly && (
              <polygon
                points={allowancePoly}
                fill="url(#s7-stock)"
                stroke="#083344"
                strokeWidth="1.25"
              />
            )}

            <polyline
              points="88,124 176,124 272,164 368,164"
              fill="none"
              stroke="#1f211d"
              strokeWidth="2.2"
            />

            {/* Smooth compensated toolpath */}
            <polyline
              points={pathPoints}
              fill="none"
              stroke="#16a34a"
              strokeWidth="2.6"
              strokeDasharray="5 3"
            />

            {/* Authentic 35° VBMT boat insert */}
            <CadInsertSvg cx={endMarker.x} cy={endMarker.y} r={NOSE_R} dirX={1} dirY={-1} showCenter />

            {/* Status badge */}
            <rect
              x="14"
              y="12"
              width="196"
              height="28"
              rx="7"
              fill={active.compActive ? '#dcfce7' : '#ece6d9'}
              stroke={active.compActive ? '#16a34a' : '#9a9283'}
            />
            <text
              x="112"
              y="30"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="800"
              fill={active.compActive ? '#14532d' : '#1f211d'}
              fontFamily="IBM Plex Mono, monospace"
            >
              {active.compActive ? `✓ ${ctx.machine.outerContourComp} АКТИВНА` : 'G40 (в воздухе)'}
            </text>
          </svg>
        </BlueprintViewport>

        <div className="bg-[#faf7f0] border border-[#b5ad9d] rounded-lg px-3 py-2 text-xs text-[#1f211d]">
          <strong className="text-[#096c80] font-mono">N{(activeStepIdx + 1) * 10}:</strong> {active.note}
        </div>
      </div>

      {/* Right: 826 Program Block List */}
      <div className="lg:col-span-5 bg-[#faf7f0] border border-[#b5ad9d] rounded-xl p-3 flex flex-col justify-between min-w-0">
        <div className="text-[11px] font-mono font-bold text-[#5b584f] pb-1.5 mb-1.5 border-b border-[#d8d1c3]">
          Программа (ISO) · {ctx.machine.shortName}
        </div>
        <div className="space-y-1 flex-1">
          {steps.map((st, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setPlaying(false);
                setPos(i);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-lg font-mono text-[11px] transition-colors cursor-pointer flex items-start gap-2 border ${
                i === activeStepIdx
                  ? 'bg-[#bbf7d0] border-[#16a34a] text-[#14532d] font-bold'
                  : i < activeStepIdx
                  ? 'bg-[#f4efe4] border-transparent text-[#166534] hover:border-[#b5ad9d]'
                  : 'bg-transparent border-transparent text-[#4e4d46] hover:bg-[#f4efe4]'
              }`}
            >
              <span className="opacity-60 w-5 shrink-0">{String((i + 1) * 10)}</span>
              <span className="break-words leading-snug min-w-0">{st.code}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

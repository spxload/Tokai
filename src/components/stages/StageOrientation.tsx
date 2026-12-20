import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import type { ViewportTheme3D } from '../../App';
import {
  buildProgressiveSphereG40CrescentSvgPath,
  buildSphereContourGeometry,
  sampleSphereContourTool,
} from '../../math/spherePath';
import { analyzeTipCode } from '../../math/tipVector';
import { buildActualCutProfile2D } from '../../math/cutProfile';
import { CadInsertSvg } from './CadInsertSvg';
import { BlueprintViewport } from './BlueprintViewport';
import {
  DraftingSvgDefs,
  InsertIconSvg,
  RadiusIconSvg,
  TargetIconSvg,
} from './DraftingPatterns';

const LatheUnit3D = lazy(() =>
  import('../three/LatheUnit3D').then((m) => ({ default: m.LatheUnit3D }))
);

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
  theme3D: ViewportTheme3D;
  onChangeTheme3D: (theme: ViewportTheme3D) => void;
  comparisonTable?: ReactNode;
}

const RADIUS_STEPS = [0.05, 0.1, 0.2, 0.4, 0.8];

export function StageOrientation({ ctx, preset, theme3D, onChangeTheme3D, comparisonTable }: Props) {
  const m = ctx.machine;
  const d = m.demo;
  const isSwiss = m.id === 'sowin-sz-205e2';
  const comp = m.outerContourComp;
  const defaultTip = m.primaryTipNumber;

  const [viewTab, setViewTab] = useState<'cad' | '3d'>('cad');
  const [mode, setMode] = useState<'g40' | 'comp-ok' | 'comp-t0'>('g40');
  const [radiusMm, setRadiusMm] = useState<number>(m.defaultNoseRadiusMm);
  const [selectedTip, setSelectedTip] = useState<number>(defaultTip);
  const [progress, setProgress] = useState(0.325); // 45° peak on convex sphere
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);

  useEffect(() => {
    setSelectedTip(defaultTip);
    setRadiusMm(m.defaultNoseRadiusMm);
  }, [defaultTip, m.defaultNoseRadiusMm]);

  useEffect(() => {
    if (!preset) return;
    if (preset.orientationMode) {
      setMode(preset.orientationMode);
      setSelectedTip(preset.orientationMode === 'comp-t0' ? 0 : defaultTip);
    }
    if (preset.touchStep === 'face') setProgress(0);
    else if (preset.touchStep === 'diam') setProgress(0.82);
    else if (preset.touchStep === 'pointP') setProgress(0.325);
  }, [preset, defaultTip]);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastTs = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.06, (ts - lastTs) / 1000);
      lastTs = ts;
      setProgress((prev) => {
        const next = prev + (dt * speed) / 4.4;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, speed]);

  const tipInfo = analyzeTipCode(selectedTip, isSwiss, radiusMm);
  const isG40 = mode === 'g40';
  const isWrongTip = !isG40 && !tipInfo.isCorrect;
  const effectiveMode: 'g40' | 'comp-ok' | 'comp-t0' = isG40
    ? 'g40'
    : tipInfo.isCorrect
    ? 'comp-ok'
    : 'comp-t0';

  const stepRadius = (delta: 1 | -1) => {
    const idx = RADIUS_STEPS.findIndex((v) => Math.abs(v - radiusMm) < 0.001);
    const cur = idx >= 0 ? idx : 2;
    const nextIdx = Math.max(0, Math.min(RADIUS_STEPS.length - 1, cur + delta));
    setRadiusMm(RADIUS_STEPS[nextIdx]);
  };

  // Stepping Вершина T automatically activates compensation so ALL 9 codes (T=0..8) produce immediate visible motion & diagnosis!
  const stepTip = (delta: 1 | -1) => {
    const next = Math.max(0, Math.min(8, selectedTip + delta));
    setSelectedTip(next);
    setMode(next === defaultTip ? 'comp-ok' : 'comp-t0');
  };

  // Visual nose radius scales smoothly with R so tangent arc, Point P lines & Δ crescent stay crisp
  const visualNoseR = Math.max(8, Math.min(20, 7 + radiusMm * 28));
  const sphereCfg = {
    arcCx: 256,
    arcCy: 172,
    sphereR: 62,
    cylLen: 158,
    noseR: visualNoseR,
    noseRadiusMm: radiusMm,
  };

  const geom = buildSphereContourGeometry(sphereCfg);
  const progressiveG40Crescent = buildProgressiveSphereG40CrescentSvgPath(sphereCfg, progress);
  const baseSample = sampleSphereContourTool(sphereCfg, progress, isG40 ? 'g40' : 'comp-ok');

  // Exact FANUC T=0..8 geometric shift applied when compensation is active
  const shiftPxX = isG40 ? 0 : tipInfo.shiftUnitSvg.x * visualNoseR;
  const shiftPxY = isG40 ? 0 : tipInfo.shiftUnitSvg.y * visualNoseR;

  const actOx = baseSample.ox + shiftPxX;
  const actOy = baseSample.oy + shiftPxY;
  const actContactX = baseSample.contactX + shiftPxX;
  const actContactY = baseSample.contactY + shiftPxY;
  const actPhysPx = actOx - visualNoseR;
  const actPhysPy = actOy + visualNoseR;

  // Assumed virtual point P(T) where FANUC believes the sharp tip sits
  const assumedPx = actOx + tipInfo.assumedPUnitSvg.x * visualNoseR;
  const assumedPy = actOy + tipInfo.assumedPUnitSvg.y * visualNoseR;

  // Build shaded steel quarter-sphere + cylinder polygon
  const shaftPolyPts = (() => {
    const pts: string[] = [
      `86,234`,
      `86,110`,
      ...geom.nominalPoints
        .slice(0, -1)
        .reverse()
        .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`),
    ];
    for (let i = 1; i <= 16; i++) {
      const th = (i / 16) * (Math.PI / 2);
      const x = sphereCfg.arcCx + sphereCfg.sphereR * Math.cos(th);
      const y = sphereCfg.arcCy + sphereCfg.sphereR * Math.sin(th);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    pts.push(`${sphereCfg.arcCx},234`);
    return pts.join(' ');
  })();

  // Physically carved steel workpiece & gouged-metal difference zones (when wrong T cuts into steel!)
  const cutProfile = buildActualCutProfile2D({
    cylLeftX: 86,
    arcCx: sphereCfg.arcCx,
    arcCy: sphereCfg.arcCy,
    sphereR: sphereCfg.sphereR,
    noseR: visualNoseR,
    actOx,
    actOy,
    actContactX,
    shiftPxX,
    shiftPxY,
    progress,
    isGouging: isWrongTip,
  });

  const nominalLineStr = geom.nominalPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  // Dark high-contrast raw stock ahead of cutter
  const stockLeftX = 86;
  const stockTopY = 98;
  const cutRightX = Math.max(stockLeftX, Math.min(sphereCfg.arcCx + sphereCfg.sphereR, actContactX));
  const rawStockPoly = (() => {
    if (cutRightX <= stockLeftX + 1.5) return null;
    const pts: string[] = [
      `${stockLeftX},${stockTopY}`,
      `${cutRightX.toFixed(1)},${stockTopY}`,
      `${cutRightX.toFixed(1)},${Math.max(110, baseSample.nomY).toFixed(1)}`,
    ];
    if (cutRightX > sphereCfg.arcCx) {
      for (const p of geom.nominalPoints) {
        if (p.x < cutRightX && p.x >= sphereCfg.arcCx) {
          pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
        }
      }
      pts.push(`${sphereCfg.arcCx},110`);
    }
    pts.push(`${stockLeftX},110`);
    return pts.join(' ');
  })();

  // Machined profile highlight behind cutter (reflecting exact T=0..8 offset!)
  const machinedPts = (() => {
    const pts: string[] = [];
    const totalSamples = 36;
    for (let i = 0; i <= totalSamples; i++) {
      const sp = (i / totalSamples) * progress;
      const st = sampleSphereContourTool(sphereCfg, sp, isG40 ? 'g40' : 'comp-ok');
      const clampedY = Math.min(sphereCfg.arcCy, st.contactY + shiftPxY);
      pts.push(`${(st.contactX + shiftPxX).toFixed(1)},${clampedY.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  // Circular Macro-Loupe (right side cx=504, cy=118, r=74) zooming 2.05x on the active cutting contact & P(T)!
  const loupeCx = 504;
  const loupeCy = 118;
  const loupeZoom = 2.05;
  const loupeFocusX = (baseSample.nomX + actOx) * 0.5;
  const loupeFocusY = (baseSample.nomY + actOy) * 0.5;

  const liveErrMm = baseSample.errorNormalMm;
  const liveDiamErrMm = baseSample.errorDiamMm;
  const isExactStraightInG40 = isG40 && liveErrMm < 0.0005;
  const showRedAlert = isWrongTip || (isG40 && !isExactStraightInG40);

  const wrongTipDeltaLabel = (() => {
    const parts: string[] = [];
    if (Math.abs(tipInfo.errXMm) > 0.0005) parts.push(`X ${tipInfo.errXMm.toFixed(2)}`);
    if (Math.abs(tipInfo.errZMm) > 0.0005) parts.push(`Z ${tipInfo.errZMm.toFixed(2)}`);
    return parts.join(' · ') || '0.00';
  })();

  // Compact docked playback footer rendered right at the bottom rim of the blueprint!
  const dockedPlaybackBar = (
    <div className="flex flex-wrap items-center gap-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            if (progress >= 0.99) setProgress(0);
            setPlaying((p) => !p);
          }}
          aria-label={playing ? 'Пауза' : 'Проточить контур'}
          className="inline-flex items-center justify-center w-9 h-7 rounded-md bg-[#00b4d2] hover:bg-[#009cb8] text-white border border-[#007c94] cursor-pointer transition-colors"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setProgress((p) => Math.min(1, p + 0.12));
          }}
          aria-label="Шаг вперёд"
          className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#fbf8f0]/65 hover:bg-[#e5dfd0]/80 text-[#1c1e1a] border border-[#7c7566] cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setProgress(0);
          }}
          aria-label="В начало прохода"
          className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#fbf8f0]/65 hover:bg-[#e5dfd0]/80 text-[#1c1e1a] border border-[#7c7566] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))}
          className="px-1.5 h-7 rounded-md bg-[#fbf8f0]/65 hover:bg-[#e5dfd0]/80 border border-[#7c7566] font-mono text-[10.5px] font-extrabold text-[#1c1e1a] cursor-pointer tabular-nums"
        >
          ×{speed.toFixed(1)}
        </button>
      </div>

      <input
        type="range"
        aria-label="Положение резца по контуру"
        min={0}
        max={1}
        step={0.005}
        value={progress}
        onChange={(e) => {
          setPlaying(false);
          setProgress(Number(e.target.value));
        }}
        className="flex-1 min-w-[90px] accent-[#00a8c6] cursor-pointer"
      />

      <span className="px-2 py-0.5 rounded-md bg-[#fbf8f0]/65 border border-[#7c7566] font-mono text-[10.5px] font-bold text-[#1c1e1a] tabular-nums whitespace-nowrap">
        {isWrongTip
          ? `T=${selectedTip} · ${wrongTipDeltaLabel} мм`
          : `φ=${Math.round(baseSample.contactAngleDeg)}° · Δ=${liveErrMm >= 0 ? `+${liveErrMm.toFixed(3)}` : liveErrMm.toFixed(3)} мм`}
      </span>
    </div>
  );

  // Quick position buttons right in the top bar of the blueprint
  const topPositionPresets = (
    <div className="inline-flex rounded-lg border border-[#7c7566] bg-[#fbf8f0]/60 overflow-hidden divide-x divide-[#9a9282] text-[10.5px] font-bold">
      <button
        type="button"
        onClick={() => {
          setPlaying(false);
          setProgress(0);
        }}
        className={`px-2 py-1 cursor-pointer transition-colors ${
          progress < 0.04 ? 'bg-[#dcfce7]/85 text-[#14532d]' : 'text-[#3c3b35] hover:bg-[#ebe4d4]/70'
        }`}
      >
        Торец 0°
      </button>
      <button
        type="button"
        onClick={() => {
          setPlaying(false);
          setProgress(0.325);
        }}
        className={`px-2 py-1 cursor-pointer transition-colors ${
          progress >= 0.04 && progress < 0.65 ? 'bg-[#fee2e2]/85 text-[#991b1b]' : 'text-[#3c3b35] hover:bg-[#ebe4d4]/70'
        }`}
      >
        Сфера 45°
      </button>
      <button
        type="button"
        onClick={() => {
          setPlaying(false);
          setProgress(0.84);
        }}
        className={`px-2 py-1 cursor-pointer transition-colors ${
          progress >= 0.65 ? 'bg-[#dcfce7]/85 text-[#14532d]' : 'text-[#3c3b35] hover:bg-[#ebe4d4]/70'
        }`}
      >
        Цилиндр 90°
      </button>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
      {/* LEFT 7 COLS: 2D Zoomable Drafting Album OR 1-to-1 Exact 3D Lathe (with docked playback!) */}
      <div className="lg:col-span-7 min-w-0">
        {viewTab === '3d' ? (
          <Suspense
            fallback={
              <div className="drafting-paper rounded-xl border border-[#6b6457] h-[340px] flex items-center justify-center text-xs font-mono text-[#5b584f]">
                Загрузка 3D-узла станка…
              </div>
            }
          >
            <LatheUnit3D
              ctx={ctx}
              sceneMode="orientation"
              theme3D={theme3D}
              onChangeTheme3D={onChangeTheme3D}
              onSwitchTo2D={() => setViewTab('cad')}
              orientationMode={effectiveMode}
              selectedTip={selectedTip}
              radiusMm={radiusMm}
              compActive={!isG40}
              progress={progress}
              onProgressChange={setProgress}
              playing={playing}
              onTogglePlay={() => {
                if (progress >= 0.99) setProgress(0);
                setPlaying((p) => !p);
              }}
            />
          </Suspense>
        ) : (
          <BlueprintViewport
            viewTab={viewTab}
            onChangeViewTab={setViewTab}
            topExtra={topPositionPresets}
            bottomBar={dockedPlaybackBar}
          >
            <svg
              viewBox="0 0 600 284"
              className="w-full h-auto block"
              role="img"
              aria-label={`Инженерный чертёж сферического радиуса с касательными линиями точки P и точным контуром VBMT 35° (${m.shortName})`}
            >
              <DraftingSvgDefs prefix="s1" />
              <defs>
                <clipPath id="s1-sphere-loupe-clip">
                  <circle cx={loupeCx} cy={loupeCy} r="73" />
                </clipPath>
              </defs>

              {/* 1. LEFT HOLDING UNIT (Guide Bushing OR 3-Jaw Chuck) */}
              {isSwiss ? (
                <g>
                  <rect x="14" y="76" width="44" height="192" rx="4" fill="url(#s1-chuck)" stroke="#23221d" strokeWidth="1.25" />
                  <rect x="14" y="76" width="44" height="192" rx="4" fill="url(#s1-hatch)" />
                  <rect x="58" y="92" width="16" height="160" rx="2" fill="#a9afb6" stroke="#23221d" strokeWidth="1.15" />
                  <rect x="74" y="102" width="12" height="140" fill="#c6cbd1" stroke="#23221d" strokeWidth="1.05" />
                  <text x="36" y="67" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#3f3e38" fontFamily="IBM Plex Mono, monospace">
                    Люнет
                  </text>
                </g>
              ) : (
                <g>
                  <rect x="14" y="68" width="48" height="208" rx="5" fill="url(#s1-chuck)" stroke="#23221d" strokeWidth="1.25" />
                  <rect x="14" y="68" width="48" height="208" rx="5" fill="url(#s1-hatch)" />
                  <path d="M62,84 H86 V108 H76 V112 H62 Z" fill="#8f959c" stroke="#23221d" strokeWidth="1.15" />
                  <path d="M62,260 H86 V236 H76 V232 H62 Z" fill="#8f959c" stroke="#23221d" strokeWidth="1.15" />
                  <circle cx="38" cy="108" r="5" fill="#585d64" stroke="#23221d" strokeWidth="1" />
                  <circle cx="38" cy="236" r="5" fill="#585d64" stroke="#23221d" strokeWidth="1" />
                  <text x="38" y="60" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#3f3e38" fontFamily="IBM Plex Mono, monospace">
                    Патрон
                  </text>
                </g>
              )}

              {/* 2. PRECISION SHAFT WITH REAL PHYSICAL CARVING BEHIND THE CUTTER! */}
              {/* When wrong T gouges steel, keep translucent dashed ghost of the original blueprint part + red hatch on the shaved-off metal */}
              {isWrongTip && cutProfile.gougedUpperSvgPath && (
                <g>
                  <polygon
                    points={shaftPolyPts}
                    fill="#f8f4ea"
                    fillOpacity="0.32"
                    stroke="#3f3e38"
                    strokeWidth="1.15"
                    strokeDasharray="4 2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d={cutProfile.gougedUpperSvgPath}
                    fill="url(#s1-error-hatch)"
                    stroke="#dc2626"
                    strokeWidth="0.95"
                    strokeLinejoin="round"
                    opacity="0.92"
                  />
                  {cutProfile.gougedLowerSvgPath && (
                    <path
                      d={cutProfile.gougedLowerSvgPath}
                      fill="url(#s1-error-hatch)"
                      stroke="#dc2626"
                      strokeWidth="0.95"
                      strokeLinejoin="round"
                      opacity="0.72"
                    />
                  )}
                </g>
              )}
              <polygon
                points={cutProfile.actualShaftPolygon}
                fill="url(#s1-steel)"
                stroke="#23221d"
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <polygon points={cutProfile.actualShaftPolygon} fill="url(#s1-turn-grain)" />
              <line x1={sphereCfg.arcCx} y1="110" x2={sphereCfg.arcCx} y2="234" stroke="#2c2e2b" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.55" />
              <line x1="8" y1={sphereCfg.arcCy} x2="362" y2={sphereCfg.arcCy} stroke="#3f433d" strokeDasharray="10 4 2 4" strokeWidth="0.95" />

              {/* 3. DARK HIGH-CONTRAST RAW STOCK BLOCK ahead of the cutter */}
              {rawStockPoly && (
                <polygon points={rawStockPoly} fill="url(#s1-stock)" stroke="#083344" strokeWidth="1.2" />
              )}

              {/* 4. PROGRESSIVE G40 UNDERCUT CRESCENT ON SPHERE (ONLY behind cutter!) */}
              {isG40 && progressiveG40Crescent && (
                <g>
                  <path
                    d={progressiveG40Crescent}
                    fill="url(#s1-error-hatch)"
                    stroke="#dc2626"
                    strokeWidth="1.5"
                    strokeDasharray="4 2.5"
                  />
                  {progress >= 0.31 && (
                    <line
                      x1={geom.peakNomPt.x}
                      y1={geom.peakNomPt.y}
                      x2={geom.peakG40Pt.x}
                      y2={geom.peakG40Pt.y}
                      stroke="#b91c1c"
                      strokeWidth="1.75"
                    />
                  )}
                </g>
              )}

              {/* Nominal blueprint line & actual machined trajectory */}
              <polyline points={nominalLineStr} fill="none" stroke="#23221d" strokeWidth="1.4" />
              {/* Explicit emerald highlight showing straight cylinder cuts to 0.000 even in G40! */}
              {isG40 && progress >= 0.65 && (
                <line
                  x1={sphereCfg.arcCx}
                  y1={110}
                  x2={actContactX}
                  y2={110}
                  stroke="#16a34a"
                  strokeWidth="3.2"
                />
              )}
              <polyline
                points={machinedPts}
                fill="none"
                stroke={isWrongTip || isG40 ? '#dc2626' : '#16a34a'}
                strokeWidth="2.9"
                strokeLinejoin="round"
                strokeDasharray={isG40 || isWrongTip ? '5 3' : undefined}
              />

              {/* 5. DIAMETER, SPHERE RADIUS & STRAIGHT-ACCURACY DIMENSIONS */}
              <g fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="800" fill="#23221d">
                <line x1="142" y1="114" x2="142" y2="230" stroke="#23221d" strokeWidth="0.95" markerStart="url(#s1-dim-start)" markerEnd="url(#s1-dim-end)" />
                <text x="134" y="172" textAnchor="middle" transform="rotate(-90 134 172)">
                  Ø{d.stockDiameterMm}
                </text>
                <line
                  x1={sphereCfg.arcCx}
                  y1={sphereCfg.arcCy}
                  x2={sphereCfg.arcCx + sphereCfg.sphereR * Math.cos(Math.PI / 5)}
                  y2={sphereCfg.arcCy + sphereCfg.sphereR * Math.sin(Math.PI / 5)}
                  stroke="#23221d"
                  strokeWidth="0.95"
                  markerEnd="url(#s1-dim-end)"
                />
                <text x={sphereCfg.arcCx + 15} y={sphereCfg.arcCy + 34} fontSize="9.2" fontWeight="800">
                  SR{(d.stockDiameterMm / 2).toFixed(1)}
                </text>
              </g>

              {/* Horizontal dimensions below shaft explicitly proving G40 = 0.000 on straight cylinder! */}
              <g stroke="#23221d" strokeWidth="0.9" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" fill="#23221d">
                <line x1="86" y1="236" x2="86" y2="266" opacity="0.6" />
                <line x1={sphereCfg.arcCx} y1="236" x2={sphereCfg.arcCx} y2="266" opacity="0.6" />
                <line x1={sphereCfg.arcCx + sphereCfg.sphereR} y1="176" x2={sphereCfg.arcCx + sphereCfg.sphereR} y2="266" opacity="0.6" />
                <line x1="89" y1="258" x2={sphereCfg.arcCx - 3} y2="258" markerStart="url(#s1-dim-start)" markerEnd="url(#s1-dim-end)" />
                <line x1={sphereCfg.arcCx + 3} y1="258" x2={sphereCfg.arcCx + sphereCfg.sphereR - 3} y2="258" markerStart="url(#s1-dim-start)" markerEnd="url(#s1-dim-end)" />
                <text x={(86 + sphereCfg.arcCx) / 2} y="253" textAnchor="middle" stroke="none" fill="#146c32">
                  Цилиндр: G40 = 0.000
                </text>
                <text x={sphereCfg.arcCx + sphereCfg.sphereR / 2} y="253" textAnchor="middle" stroke="none">
                  Сфера 90°
                </text>
              </g>

              {/* 6. EXACT ISO VBMT 35° + SVJBR 93° CUTTER WITH 2 INTERSECTING TANGENT LINES TO POINT P! */}
              <CadInsertSvg
                cx={actOx}
                cy={actOy}
                r={visualNoseR}
                dirX={1}
                dirY={-1}
                danger={isWrongTip}
                showCenter
                showTangentLines
                tangentLineExtend={16}
              />

              {/* Error shift vector from nominal compensated contact to gouged actual contact when wrong T is selected */}
              {isWrongTip && (
                <line
                  x1={baseSample.nomX}
                  y1={baseSample.nomY}
                  x2={actContactX}
                  y2={actContactY}
                  stroke="#dc2626"
                  strokeWidth="1.8"
                  strokeDasharray="3 2"
                />
              )}

              {/* Rolling Contact Point dot + Normal radius vector O -> Contact */}
              <line
                x1={actOx}
                y1={actOy}
                x2={actContactX}
                y2={actContactY}
                stroke={isWrongTip || (isG40 && liveErrMm > 0.001) ? '#dc2626' : '#16a34a'}
                strokeWidth="2"
              />
              <circle
                cx={actContactX}
                cy={actContactY}
                r="4.2"
                fill={isWrongTip || (isG40 && liveErrMm > 0.001) ? '#dc2626' : '#16a34a'}
                stroke="#ffffff"
                strokeWidth="1.5"
              />

              {/* Vector P(T) -> O showing exactly where FANUC places virtual tip P for chosen T=0..8 */}
              {!isG40 && (
                <line
                  x1={assumedPx}
                  y1={assumedPy}
                  x2={actOx}
                  y2={actOy}
                  stroke="#0284c7"
                  strokeWidth="1.35"
                  strokeDasharray="2.5 2"
                />
              )}
              <circle
                cx={isG40 ? actPhysPx : assumedPx}
                cy={isG40 ? actPhysPy : assumedPy}
                r="3.6"
                fill="#0284c7"
                stroke="#ffffff"
                strokeWidth="1.2"
              />

              {/* Unobstructed live peak 45° dimension callout once cutter reaches 45° */}
              {isG40 && progress >= 0.31 && (
                <g>
                  <polyline
                    points={`${geom.peakG40Pt.x.toFixed(1)},${geom.peakG40Pt.y.toFixed(1)} 326,184 331,184`}
                    fill="none"
                    stroke="#b91c1c"
                    strokeWidth="1.2"
                  />
                  <circle cx={geom.peakG40Pt.x} cy={geom.peakG40Pt.y} r="2.2" fill="#b91c1c" />
                  <rect x="331" y="175" width="86" height="18" rx="4" fill="#fee2e2" fillOpacity="0.92" stroke="#dc2626" strokeWidth="1" />
                  <text
                    x="374"
                    y="187.2"
                    textAnchor="middle"
                    fontSize="9.2"
                    fontWeight="800"
                    fill="#991b1b"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    Δ +{geom.peakNormalErrorMm.toFixed(3)} мм
                  </text>
                </g>
              )}

              {/* Top-left live status banner (clearly explaining G40 or active T=0..8 diagnosis!) */}
              <rect
                x="12"
                y="8"
                width="300"
                height="40"
                rx="7"
                fill={showRedAlert ? '#fee2e2' : '#dcfce7'}
                fillOpacity="0.9"
                stroke={showRedAlert ? '#dc2626' : '#16a34a'}
                strokeWidth="1.1"
              />
              <text
                x="19"
                y="23"
                fontSize="8.6"
                fontWeight="800"
                fill={showRedAlert ? '#991b1b' : '#14532d'}
              >
                {isWrongTip
                  ? tipInfo.bannerTitle
                  : isExactStraightInG40
                  ? `✓ G40 на прямой (${Math.round(baseSample.contactAngleDeg)}°): точно 0.000 мм`
                  : isG40
                  ? `✕ G40 НЕДОРЕЗ: Δ = +${liveErrMm.toFixed(3)} мм (Ø +${liveDiamErrMm.toFixed(3)})`
                  : `✓ ${comp} + T=${selectedTip}: ТОЧНЫЙ КОНТУР (Δ = 0.000)`}
              </text>
              <text x="19" y="38" fontSize="8" fill="#3c3b35" fontFamily="IBM Plex Mono, monospace">
                {isWrongTip
                  ? tipInfo.verdictShort
                  : isExactStraightInG40
                  ? 'Касание на линии привязки (Z0 / Ø) — без коррекции'
                  : `Точка P = Z0 ⊥ Ø (синие касательные) · φ = ${Math.round(baseSample.contactAngleDeg)}°`}
              </text>

              {/* Coordinate triad X+ / Z+ */}
              <g transform="translate(388, 240)">
                <line x1="0" y1="20" x2="0" y2="-6" stroke="#16a34a" strokeWidth="1.9" />
                <polygon points="0,-10 -3.5,-2 3.5,-2" fill="#16a34a" />
                <text x="-8" y="-13" fontSize="9.8" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">
                  X+
                </text>
                <line x1="0" y1="20" x2={isSwiss ? -24 : 24} y2="20" stroke="#009cb8" strokeWidth="1.9" />
                <polygon
                  points={isSwiss ? '-28,20 -20,16.5 -20,23.5' : '28,20 20,16.5 20,23.5'}
                  fill="#009cb8"
                />
                <text
                  x={isSwiss ? -32 : 32}
                  y="23.5"
                  textAnchor={isSwiss ? 'end' : 'start'}
                  fontSize="9.8"
                  fontWeight="800"
                  fill="#096c80"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Z+
                </text>
              </g>

              {/* 7. LIVE 2.05x CIRCULAR MACRO-LOUPE SHOWING TANGENT LINES, P(T) & ROLLING CONTACT! */}
              <g>
                <circle cx={loupeCx} cy={loupeCy} r="74" fill="#faf6ec" fillOpacity="0.82" stroke="#23221d" strokeWidth="1.35" strokeDasharray="4 3" />
                <g clipPath="url(#s1-sphere-loupe-clip)">
                  <g
                    transform={`translate(${loupeCx}, ${loupeCy}) scale(${loupeZoom}) translate(${-loupeFocusX}, ${-loupeFocusY})`}
                  >
                    {isWrongTip && cutProfile.gougedUpperSvgPath && (
                      <g>
                        <polygon
                          points={shaftPolyPts}
                          fill="#f8f4ea"
                          fillOpacity="0.35"
                          stroke="#3f3e38"
                          strokeWidth="0.85"
                          strokeDasharray="2.5 1.8"
                        />
                        <path
                          d={cutProfile.gougedUpperSvgPath}
                          fill="url(#s1-error-hatch)"
                          stroke="#dc2626"
                          strokeWidth="0.75"
                          strokeLinejoin="round"
                        />
                      </g>
                    )}
                    <polygon points={cutProfile.actualShaftPolygon} fill="url(#s1-steel)" stroke="#23221d" strokeWidth="0.85" />
                    <polygon points={cutProfile.actualShaftPolygon} fill="url(#s1-hatch)" />
                    {isG40 && progressiveG40Crescent && (
                      <path
                        d={progressiveG40Crescent}
                        fill="url(#s1-error-hatch)"
                        stroke="#dc2626"
                        strokeWidth="1.1"
                        strokeDasharray="2.5 1.5"
                      />
                    )}
                    <polyline points={nominalLineStr} fill="none" stroke="#23221d" strokeWidth="1.05" />
                    <polyline
                      points={machinedPts}
                      fill="none"
                      stroke={showRedAlert ? '#dc2626' : '#16a34a'}
                      strokeWidth="1.75"
                    />
                    <CadInsertSvg
                      cx={actOx}
                      cy={actOy}
                      r={visualNoseR}
                      dirX={1}
                      dirY={-1}
                      danger={isWrongTip}
                      showCenter
                      showTangentLines
                      tangentLineExtend={22}
                    />
                    <line
                      x1={actOx}
                      y1={actOy}
                      x2={actContactX}
                      y2={actContactY}
                      stroke={isWrongTip || (isG40 && liveErrMm > 0.001) ? '#dc2626' : '#16a34a'}
                      strokeWidth="1.35"
                    />
                    {!isG40 && (
                      <line
                        x1={assumedPx}
                        y1={assumedPy}
                        x2={actOx}
                        y2={actOy}
                        stroke="#0284c7"
                        strokeWidth="1.1"
                        strokeDasharray="2 1.5"
                      />
                    )}
                    {isG40 && liveErrMm > 0.001 && (
                      <line
                        x1={baseSample.nomX}
                        y1={baseSample.nomY}
                        x2={actContactX}
                        y2={actContactY}
                        stroke="#b91c1c"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={actContactX}
                      cy={actContactY}
                      r="2.6"
                      fill={isWrongTip || (isG40 && liveErrMm > 0.001) ? '#dc2626' : '#16a34a'}
                      stroke="#ffffff"
                      strokeWidth="0.85"
                    />
                    <circle
                      cx={isG40 ? actPhysPx : assumedPx}
                      cy={isG40 ? actPhysPy : assumedPy}
                      r="2.3"
                      fill="#0284c7"
                      stroke="#ffffff"
                      strokeWidth="0.7"
                    />
                    <text
                      x={(isG40 ? actPhysPx : assumedPx) - 6}
                      y={(isG40 ? actPhysPy : assumedPy) + 8}
                      fontSize="5.6"
                      fontWeight="900"
                      fill="#0369a1"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {isG40 ? 'P' : `P(T${selectedTip})`}
                    </text>
                  </g>
                </g>

                {/* Clean angle badge right above loupe ring */}
                <rect x={loupeCx - 52} y={loupeCy - 96} width="104" height="17" rx="4" fill="#faf6ec" fillOpacity="0.92" stroke="#7c7566" strokeWidth="0.9" />
                <text x={loupeCx} y={loupeCy - 84.5} textAnchor="middle" fontSize="9" fontWeight="800" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
                  {isWrongTip ? `Лупа: код T=${selectedTip}` : `Касание φ=${Math.round(baseSample.contactAngleDeg)}°`}
                </text>

                {/* Loupe dimension badge underneath */}
                <rect
                  x="422"
                  y="200"
                  width="164"
                  height="25"
                  rx="6"
                  fill={isWrongTip || (isG40 && liveErrMm > 0.001) ? '#fee2e2' : '#dcfce7'}
                  fillOpacity="0.92"
                  stroke={isWrongTip || (isG40 && liveErrMm > 0.001) ? '#dc2626' : '#16a34a'}
                  strokeWidth="1.05"
                />
                <text
                  x="504"
                  y="216"
                  textAnchor="middle"
                  fontSize="9.3"
                  fontWeight="800"
                  fill={isWrongTip || (isG40 && liveErrMm > 0.001) ? '#991b1b' : '#14532d'}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {isWrongTip
                    ? `Зарез: ${wrongTipDeltaLabel} мм`
                    : isG40 && liveErrMm > 0.001
                    ? `Недорез Δ: +${liveErrMm.toFixed(3)} мм`
                    : '✓ Точно: Δ = 0.000 мм'}
                </text>
                <text x="504" y="236" textAnchor="middle" fontSize="8.1" fontWeight="700" fill="#524f46" fontFamily="IBM Plex Mono, monospace">
                  {isWrongTip ? `Синяя точка P(T=${selectedTip}) ≠ резец` : 'Синие линии: Z0 ⊥ Ø → точка P'}
                </text>
              </g>
            </svg>
          </BlueprintViewport>
        )}
      </div>

      {/* RIGHT 5 COLS: ZERO-SCROLL CONTROL COCKPIT (Mode + R/T Steppers + 826 Comparison Table!) */}
      <aside className="lg:col-span-5 min-w-0 space-y-2.5">
        {/* 1. Compact 826 Compensation Mode Bar */}
        <div className="drafting-card rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1c1e1a]">
            <TargetIconSvg className="w-4 h-4 text-[#1c1e1a] shrink-0" />
            <span>Режим компенсации</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setMode('g40')}
              className={`py-1.5 px-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                isG40
                  ? 'bg-[#baf3fc]/80 border-[#0ea5c6] text-[#053642]'
                  : 'bg-[#faf6ec]/45 border-[#8f8778] text-[#35342f] hover:bg-[#ebe4d4]/70'
              }`}
            >
              <div className="font-mono text-xs font-extrabold">G40</div>
              <div className="text-[9.5px] font-semibold opacity-80">Без корр.</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedTip(defaultTip);
                setMode('comp-ok');
              }}
              className={`py-1.5 px-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                effectiveMode === 'comp-ok'
                  ? 'bg-[#b4efc1]/85 border-[#16a34a] text-[#14532d]'
                  : 'bg-[#faf6ec]/45 border-[#8f8778] text-[#35342f] hover:bg-[#ebe4d4]/70'
              }`}
            >
              <div className="font-mono text-xs font-extrabold">
                {effectiveMode === 'comp-ok' ? '✓ ' : ''}
                {comp} + T{defaultTip}
              </div>
              <div className="text-[9.5px] font-semibold opacity-80">Точно 0.000</div>
            </button>

            <button
              type="button"
              onClick={() => {
                if (selectedTip === defaultTip) setSelectedTip(0);
                setMode('comp-t0');
              }}
              className={`py-1.5 px-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                isWrongTip
                  ? 'bg-[#fee2e2]/88 border-[#dc2626] text-[#991b1b]'
                  : 'bg-[#faf6ec]/45 border-[#8f8778] text-[#35342f] hover:bg-[#ebe4d4]/70'
              }`}
            >
              <div className="font-mono text-xs font-extrabold">
                {comp} + T{selectedTip !== defaultTip ? selectedTip : 0}
              </div>
              <div className="text-[9.5px] font-semibold opacity-80">
                {isWrongTip ? 'Ошибка T!' : 'Зарез T=0'}
              </div>
            </button>
          </div>
        </div>

        {/* 2. Dual 826 Steppers (Радиус R | Вершина T=0..8 with LIVE role & error verdict!) */}
        <div className="grid grid-cols-2 gap-2">
          <div className="drafting-card rounded-xl p-2 flex items-start gap-1.5 sm:gap-2">
            <RadiusIconSvg className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 text-[#1c1e1a] mt-0.5" />
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="text-[10.5px] font-bold text-[#3f3e38] leading-tight">Радиус R</div>
              <div className="flex items-center justify-between rounded-lg border border-[#7c7566] bg-[#fbf8f0]/55 px-2 py-0.5">
                <div className="font-mono text-xs font-extrabold text-[#1c1e1a] tabular-nums">
                  {radiusMm.toFixed(2)} <span className="text-[10px] font-semibold text-[#5b584f]">мм</span>
                </div>
                <div className="flex flex-col -my-0.5">
                  <button
                    type="button"
                    onClick={() => stepRadius(1)}
                    aria-label="Увеличить радиус инструмента R"
                    className="text-[#3f3e38] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepRadius(-1)}
                    aria-label="Уменьшить радиус инструмента R"
                    className="text-[#3f3e38] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div className="text-[9.5px] font-mono text-[#5b584f] leading-tight">
                2R = {(radiusMm * 2).toFixed(2)} мм
              </div>
            </div>
          </div>

          <div
            className={`drafting-card rounded-xl p-2 flex items-start gap-1.5 sm:gap-2 ${
              isWrongTip ? '!border-[#dc2626]' : ''
            }`}
          >
            <InsertIconSvg className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 text-[#1c1e1a] mt-0.5" />
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="text-[10.5px] font-bold text-[#3f3e38] leading-tight">Вершина T (0–8)</div>
              <div className="flex items-center justify-between rounded-lg border border-[#7c7566] bg-[#fbf8f0]/55 px-2 py-0.5">
                <div className="font-mono text-xs font-extrabold text-[#1c1e1a] tabular-nums">
                  T={selectedTip}
                </div>
                <div className="flex flex-col -my-0.5">
                  <button
                    type="button"
                    onClick={() => stepTip(1)}
                    aria-label="Увеличить номер вершины T"
                    className="text-[#3f3e38] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepTip(-1)}
                    aria-label="Уменьшить номер вершины T"
                    className="text-[#3f3e38] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <div
                className={`text-[9.5px] font-bold leading-tight ${
                  isG40
                    ? 'text-[#5b584f]'
                    : tipInfo.isCorrect
                    ? 'text-[#146c32]'
                    : 'text-[#b91c1c]'
                }`}
                title={tipInfo.verdictShort}
              >
                {isG40 ? 'В G40 не читается (▲/▼ вкл.)' : tipInfo.roleLabel}
              </div>
            </div>
          </div>
        </div>

        {/* 3. 826 4-Row Comparison Table docked cleanly underneath the steppers */}
        {comparisonTable}
      </aside>
    </div>
  );
}

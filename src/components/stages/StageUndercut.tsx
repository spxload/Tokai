import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronUp, FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import type { ViewportTheme3D } from '../../App';
import { computeTaperUndercut } from '../../math/radiusComp';
import {
  buildCylinderConeGeometry,
  buildProgressiveRisingG40UncutSvgPath,
  sampleCylinderConeTool,
} from '../../math/contourPath';
import {
  buildFallingConeGeometry,
  buildFallingCutProfile2D,
  sampleFallingConeTool,
} from '../../math/fallingConePath';
import {
  buildProgressiveSphereG40CrescentSvgPath,
  buildSphereContourGeometry,
  sampleSphereContourTool,
} from '../../math/spherePath';
import { CadInsertSvg } from './CadInsertSvg';
import { BlueprintViewport } from './BlueprintViewport';
import {
  DraftingSvgDefs,
  InsertIconSvg,
  RadiusIconSvg,
  TargetIconSvg,
} from './DraftingPatterns';

const LatheUnit3D = lazy(() =>
  import('../three/LatheUnit3D').then((mod) => ({ default: mod.LatheUnit3D }))
);

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
  theme3D: ViewportTheme3D;
  onChangeTheme3D: (theme: ViewportTheme3D) => void;
  comparisonTable?: ReactNode;
}

type ProfileMode = 'sphere' | 'rising' | 'falling';
const RADIUS_STEPS = [0.05, 0.1, 0.2, 0.4, 0.8];
const ANGLE_STEPS = [0, 15, 22.5, 30, 45];

export function StageUndercut({ ctx, preset, theme3D, onChangeTheme3D, comparisonTable }: Props) {
  const m = ctx.machine;
  const isSwiss = m.zAxisDirection === -1;
  const comp = m.outerContourComp;
  const [viewTab, setViewTab] = useState<'cad' | '3d'>('cad');
  const [profileMode, setProfileMode] = useState<ProfileMode>('sphere');
  const [compEnabled, setCompEnabled] = useState(false);
  const [angleDeg, setAngleDeg] = useState(22.5);
  const [radiusMm, setRadiusMm] = useState(m.defaultNoseRadiusMm);
  const [progress, setProgress] = useState(0.325);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    setRadiusMm(m.defaultNoseRadiusMm);
  }, [m.defaultNoseRadiusMm]);

  useEffect(() => {
    if (!preset) return;
    setPlaying(false);
    if (preset.undercutMode !== undefined) {
      setProfileMode(preset.undercutMode);
      setProgress(preset.progress ?? 0.62);
    }
    if (preset.compActive !== undefined) setCompEnabled(preset.compActive);
    if (preset.angleDeg !== undefined) setAngleDeg(preset.angleDeg);
    if (preset.radiusMm !== undefined) setRadiusMm(preset.radiusMm);
    if (preset.progress !== undefined) setProgress(preset.progress);
  }, [preset]);

  useEffect(() => {
    if (!playing || viewTab === '3d') {
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min(0.05, (ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;
      setProgress((prev) => {
        const next = prev + (dt * speed) / 4.2;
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
  }, [playing, speed, viewTab]);

  const calc = computeTaperUndercut(radiusMm, angleDeg);
  const visR = Math.max(10, Math.min(20, 8 + radiusMm * 28));

  const isSphere = profileMode === 'sphere';
  const isRising = profileMode === 'rising';
  const sphereCfg = {
    arcCx: 248,
    arcCy: 204,
    sphereR: 78,
    cylLen: 162,
    noseR: visR,
    noseRadiusMm: radiusMm,
  };
  const sphereGeom = buildSphereContourGeometry(sphereCfg);
  const progressiveSphereG40 = buildProgressiveSphereG40CrescentSvgPath(sphereCfg, progress);
  const sphereSample = sampleSphereContourTool(sphereCfg, progress, compEnabled ? 'comp-ok' : 'g40');

  const coneCfg = isRising
    ? { cylX0: 76, cylX1: 214, cylY: 196, coneLen: 184, angleDeg, radiusPx: visR }
    : { cylX0: 76, cylX1: 210, cylY: 122, coneLen: 170, angleDeg, radiusPx: visR };
  const risingGeom = buildCylinderConeGeometry(coneCfg);
  const risingTool = sampleCylinderConeTool(coneCfg, progress, compEnabled);
  const progressiveRisingG40 = buildProgressiveRisingG40UncutSvgPath(coneCfg, progress);
  const fallingGeom = buildFallingConeGeometry(coneCfg);
  const fallingTool = sampleFallingConeTool(coneCfg, progress, compEnabled);
  const fallingCut = buildFallingCutProfile2D(coneCfg, progress, compEnabled, 252, 440);

  // Unified RIGHT -> LEFT cutting across ALL 3 profiles (mirror X around 258 for cones: mx(x) = 516 - x)
  const MIRROR_SUM = 516;
  const mx = (x: number) => MIRROR_SUM - x;

  const v0 = isRising ? risingGeom.v0 : fallingGeom.v0;
  const v1 = isRising ? risingGeom.v1 : fallingGeom.v1;
  const v2 = isRising ? risingGeom.v2 : fallingGeom.v2;
  const rawOx = isRising ? risingTool.ox : fallingTool.ox;
  const rawOy = isRising ? risingTool.oy : fallingTool.oy;
  const rawPx = isRising ? risingTool.px : fallingTool.px;
  const rawPy = isRising ? risingTool.py : fallingTool.py;
  const rawContactX = isRising ? risingTool.contactX : fallingTool.contactX;
  const rawContactY = isRising ? risingTool.contactY : fallingTool.contactY;

  const ox = isSphere ? sphereSample.ox : mx(rawOx);
  const oy = isSphere ? sphereSample.oy : rawOy;
  const px = isSphere ? sphereSample.px : mx(rawPx);
  const py = isSphere ? sphereSample.py : rawPy;
  const contactX = isSphere ? sphereSample.contactX : mx(rawContactX);
  const contactY = isSphere ? sphereSample.contactY : rawContactY;
  const segment = isSphere ? sphereSample.segment : isRising ? risingTool.segment : fallingTool.segment;

  const contactAngleDeg = isSphere
    ? sphereSample.contactAngleDeg
    : segment === 'cylinder'
    ? 90
    : isRising
    ? 90 - angleDeg
    : 90 + angleDeg;

  const fallingOvercutMm = radiusMm * fallingGeom.overcutRatio;

  const stockTopY = Math.min(v0.y, v2.y) - 24;
  const cutEdgeX = Math.max(v0.x, Math.min(440, rawContactX));
  const rawStockRightPoly = (() => {
    if (isSphere || cutEdgeX >= 436) return '';
    const pts: string[] = [`${cutEdgeX.toFixed(1)},${stockTopY.toFixed(1)}`, `440,${stockTopY.toFixed(1)}`];
    pts.push(`440,${v2.y.toFixed(1)}`);
    if (cutEdgeX < v2.x) pts.push(`${v2.x.toFixed(1)},${v2.y.toFixed(1)}`);
    if (cutEdgeX < v1.x) {
      pts.push(`${v1.x.toFixed(1)},${v1.y.toFixed(1)}`, `${cutEdgeX.toFixed(1)},${v0.y.toFixed(1)}`);
    } else if (cutEdgeX < v2.x) {
      const frac = (cutEdgeX - v1.x) / Math.max(1, v2.x - v1.x);
      pts.push(`${cutEdgeX.toFixed(1)},${(v1.y + (v2.y - v1.y) * frac).toFixed(1)}`);
    } else {
      pts.push(`${cutEdgeX.toFixed(1)},${v2.y.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  // Exact curved spherical raw-stock polygon ahead of cutter (no straight chord clipping!)
  const sphereRawStockPoly = (() => {
    if (!isSphere) return null;
    const stockLeftX = 86;
    const stockTop = 108;
    const cutRightX = Math.max(stockLeftX, Math.min(sphereCfg.arcCx + sphereCfg.sphereR, sphereSample.contactX));
    if (cutRightX <= stockLeftX + 1.5) return null;
    const pts: string[] = [
      `${stockLeftX},${stockTop}`,
      `${cutRightX.toFixed(1)},${stockTop}`,
      `${cutRightX.toFixed(1)},${Math.max(sphereCfg.arcCy - sphereCfg.sphereR, sphereSample.nomY).toFixed(1)}`,
    ];
    if (cutRightX > sphereCfg.arcCx) {
      for (const p of sphereGeom.nominalPoints) {
        if (p.x < cutRightX && p.x >= sphereCfg.arcCx) {
          pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
        }
      }
      pts.push(`${sphereCfg.arcCx},${sphereCfg.arcCy - sphereCfg.sphereR}`);
    }
    pts.push(`${stockLeftX},${sphereCfg.arcCy - sphereCfg.sphereR}`);
    return pts.join(' ');
  })();

  const machinedContourPoints = (() => {
    if (isSphere) {
      const pts: string[] = [];
      for (let i = 0; i <= 32; i++) {
        const st = sampleSphereContourTool(sphereCfg, (i / 32) * progress, compEnabled ? 'comp-ok' : 'g40');
        pts.push(`${st.contactX.toFixed(1)},${st.contactY.toFixed(1)}`);
      }
      return pts.join(' ');
    }
    const pts: string[] = [`${v0.x},${v0.y}`];
    if (cutEdgeX <= v1.x) {
      pts.push(`${cutEdgeX.toFixed(1)},${v0.y}`);
    } else if (cutEdgeX <= v2.x) {
      pts.push(`${v1.x},${v1.y}`);
      const frac = (cutEdgeX - v1.x) / Math.max(1, v2.x - v1.x);
      pts.push(`${cutEdgeX.toFixed(1)},${(v1.y + (v2.y - v1.y) * frac).toFixed(1)}`);
    } else {
      pts.push(`${v1.x},${v1.y}`, `${v2.x.toFixed(1)},${v2.y.toFixed(1)}`, `${cutEdgeX.toFixed(1)},${v2.y.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  const sphereSteelPoly = [
    `86,252`,
    `86,${sphereCfg.arcCy - sphereCfg.sphereR}`,
    ...sphereGeom.nominalPoints
      .slice()
      .reverse()
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`),
    `${sphereCfg.arcCx + sphereCfg.sphereR},252`,
  ].join(' ');
  const sphereNomLine = sphereGeom.nominalPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const coneNominalPoly = `${v0.x},252 ${v0.x},${v0.y} ${v1.x},${v1.y} ${v2.x.toFixed(1)},${v2.y.toFixed(1)} 440,${v2.y.toFixed(1)} 440,252`;

  const liveErrText = compEnabled
    ? '0.0000 мм'
    : isSphere
    ? `+${sphereSample.errorNormalMm.toFixed(4)} мм`
    : angleDeg === 0
    ? '0.0000 мм'
    : isRising
    ? `+${calc.diameterErrorMm.toFixed(4)} мм`
    : `−${fallingOvercutMm.toFixed(4)} мм`;

  const loupeCx = 502;
  const loupeCy = 86;

  const stepRadius = (delta: 1 | -1) => {
    const idx = RADIUS_STEPS.findIndex((v) => Math.abs(v - radiusMm) < 0.001);
    const cur = idx >= 0 ? idx : 2;
    setRadiusMm(RADIUS_STEPS[Math.max(0, Math.min(RADIUS_STEPS.length - 1, cur + delta))]);
  };

  const stepAngle = (delta: 1 | -1) => {
    if (isSphere) {
      setPlaying(false);
      setProgress((p) => Math.max(0, Math.min(0.65, p + delta * 0.08)));
      return;
    }
    const idx = ANGLE_STEPS.findIndex((v) => Math.abs(v - angleDeg) < 0.1);
    const cur = idx >= 0 ? idx : 2;
    setAngleDeg(ANGLE_STEPS[Math.max(0, Math.min(ANGLE_STEPS.length - 1, cur + delta))]);
  };

  const profileSelectorBar = (
    <div className="inline-flex rounded-lg border border-[#a9a08f] bg-[#f8f4ea]/90 overflow-hidden divide-x divide-[#c5bcac] text-[10.5px] font-bold">
      <button
        type="button"
        onClick={() => {
          setProfileMode('sphere');
          setPlaying(false);
          setProgress(0.325);
        }}
        className={`px-2 py-1 cursor-pointer transition-colors ${
          profileMode === 'sphere' ? 'bg-[#1c1e1a] text-[#faf6ec]' : 'text-[#46453e] hover:bg-[#ebe4d4]'
        }`}
      >
        Сфера / R
      </button>
      <button
        type="button"
        onClick={() => {
          setProfileMode('rising');
          setPlaying(false);
          setProgress(0.64);
        }}
        className={`px-2 py-1 cursor-pointer transition-colors ${
          profileMode === 'rising' ? 'bg-[#1c1e1a] text-[#faf6ec]' : 'text-[#46453e] hover:bg-[#ebe4d4]'
        }`}
      >
        Подъём
      </button>
      <button
        type="button"
        onClick={() => {
          setProfileMode('falling');
          setPlaying(false);
          setProgress(0.64);
        }}
        className={`px-2 py-1 cursor-pointer transition-colors ${
          profileMode === 'falling' ? 'bg-[#1c1e1a] text-[#faf6ec]' : 'text-[#46453e] hover:bg-[#ebe4d4]'
        }`}
      >
        Спуск
      </button>
    </div>
  );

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
          className="inline-flex items-center justify-center w-9 h-7 rounded-md bg-[#00b4d2] hover:bg-[#009cb8] text-white border border-[#0088a3] cursor-pointer transition-colors"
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
          className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#f8f4ea] hover:bg-[#e5dfd0] text-[#1c1e1a] border border-[#a9a08f] cursor-pointer"
        >
          <FastForward className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setPlaying(false);
            setProgress(0);
          }}
          aria-label="Сбросить проход"
          className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#f8f4ea] hover:bg-[#e5dfd0] text-[#1c1e1a] border border-[#a9a08f] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))}
          className="px-1.5 h-7 rounded-md bg-[#f8f4ea] hover:bg-[#e5dfd0] border border-[#a9a08f] font-mono text-[10.5px] font-extrabold text-[#1c1e1a] cursor-pointer tabular-nums"
        >
          ×{speed.toFixed(1)}
        </button>
      </div>

      <input
        type="range"
        aria-label="Ход резца вдоль контура"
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

      <span className="px-2 py-0.5 rounded-md bg-[#f8f4ea] border border-[#a9a08f] font-mono text-[10.5px] font-bold text-[#1c1e1a] tabular-nums whitespace-nowrap">
        φ={Math.round(contactAngleDeg)}° · {liveErrText}
      </span>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
      {/* LEFT 7 COLS: Zoomable 2D Blueprint OR Exact 3D Lathe */}
      <div className="lg:col-span-7 min-w-0">
        {viewTab === '3d' ? (
          <Suspense
            fallback={
              <div className="drafting-paper rounded-xl border border-[#8f8778] h-[340px] flex items-center justify-center text-xs font-mono text-[#5b584f]">
                Загрузка 3D-симуляции резания…
              </div>
            }
          >
            <LatheUnit3D
              ctx={ctx}
              sceneMode="undercut"
              profileMode={profileMode}
              angleDeg={angleDeg}
              radiusMm={radiusMm}
              theme3D={theme3D}
              onChangeTheme3D={onChangeTheme3D}
              onSwitchTo2D={() => setViewTab('cad')}
              compActive={compEnabled}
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
            topExtra={profileSelectorBar}
            bottomBar={dockedPlaybackBar}
          >
            <svg
              viewBox="0 0 580 282"
              className="w-full h-auto block"
              role="img"
              aria-label="Интерактивный чертёж сферы и конуса с бегущей точкой касания и точным резцом VBMT 35°"
            >
              <DraftingSvgDefs prefix="s2" />
              <defs>
                <clipPath id="s2-loupe-clip">
                  <circle cx={loupeCx} cy={loupeCy} r="62" />
                </clipPath>
              </defs>

              {isSphere ? (
                <>
                  <polygon points={sphereSteelPoly} fill="url(#s2-steel)" stroke="#1c1e1a" strokeWidth="1.55" />
                  <polygon points={sphereSteelPoly} fill="url(#s2-hatch)" />
                  <line x1="66" y1="246" x2="365" y2="246" stroke="#3f433d" strokeDasharray="8 4 2 4" strokeWidth="1.05" />

                  {sphereRawStockPoly && (
                    <polygon
                      points={sphereRawStockPoly}
                      fill="url(#s2-stock)"
                      stroke="#083344"
                      strokeWidth="1.35"
                    />
                  )}

                  {!compEnabled && progressiveSphereG40 && (
                    <g>
                      <path
                        d={progressiveSphereG40}
                        fill="url(#s2-error-hatch)"
                        stroke="#dc2626"
                        strokeWidth="1.7"
                        strokeDasharray="4 2.5"
                      />
                      {progress >= 0.31 && (
                        <line
                          x1={sphereGeom.peakNomPt.x}
                          y1={sphereGeom.peakNomPt.y}
                          x2={sphereGeom.peakG40Pt.x}
                          y2={sphereGeom.peakG40Pt.y}
                          stroke="#b91c1c"
                          strokeWidth="2"
                        />
                      )}
                    </g>
                  )}

                  <polyline points={sphereNomLine} fill="none" stroke="#1c1e1a" strokeWidth="1.8" />
                  <polyline
                    points={machinedContourPoints}
                    fill="none"
                    stroke={compEnabled ? '#16a34a' : '#dc2626'}
                    strokeWidth="3.2"
                    strokeDasharray={compEnabled ? undefined : '5 3'}
                  />

                  <g stroke="#1c1e1a" strokeWidth="0.95" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="800" fill="#1c1e1a">
                    <line x1="86" y1="252" x2="86" y2="275" opacity="0.65" />
                    <line x1={sphereCfg.arcCx} y1="252" x2={sphereCfg.arcCx} y2="275" opacity="0.65" />
                    <line x1={sphereCfg.arcCx + sphereCfg.sphereR} y1="252" x2={sphereCfg.arcCx + sphereCfg.sphereR} y2="275" opacity="0.65" />
                    <line x1="89" y1="268" x2={sphereCfg.arcCx - 3} y2="268" markerStart="url(#s2-dim-start)" markerEnd="url(#s2-dim-end)" />
                    <line x1={sphereCfg.arcCx + 3} y1="268" x2={sphereCfg.arcCx + sphereCfg.sphereR - 3} y2="268" markerStart="url(#s2-dim-start)" markerEnd="url(#s2-dim-end)" />
                    <text x={(86 + sphereCfg.arcCx) / 2} y="263" textAnchor="middle" stroke="none" fill="#146c32">
                      Цилиндр Ø{m.demo.stockDiameterMm} (0.000)
                    </text>
                    <text x={sphereCfg.arcCx + sphereCfg.sphereR / 2} y="263" textAnchor="middle" stroke="none">
                      Сфера 0°–90°
                    </text>
                  </g>
                </>
              ) : (
                <>
                  {/* Mirrored X (516 - x) so BOTH rising & falling cones cut RIGHT -> LEFT identically to Sphere & 3D! */}
                  <g transform={`translate(${MIRROR_SUM}, 0) scale(-1, 1)`}>
                    {/* When G40 gouges falling cone, show translucent ghost blueprint + red carved sliver behind nose */}
                    {!isRising && !compEnabled && fallingCut.gougedSvgPath && (
                      <>
                        <polygon
                          points={coneNominalPoly}
                          fill="#f8f4ea"
                          fillOpacity="0.35"
                          stroke="#3f3e38"
                          strokeWidth="1.2"
                          strokeDasharray="4 2.5"
                        />
                        <path
                          d={fallingCut.gougedSvgPath}
                          fill="url(#s2-error-hatch)"
                          stroke="#dc2626"
                          strokeWidth="1.35"
                        />
                      </>
                    )}
                    <polygon
                      points={isRising ? coneNominalPoly : fallingCut.actualSteelPolygon}
                      fill="url(#s2-steel)"
                      stroke="#1c1e1a"
                      strokeWidth="1.55"
                    />
                    <polygon
                      points={isRising ? coneNominalPoly : fallingCut.actualSteelPolygon}
                      fill="url(#s2-hatch)"
                    />

                    {rawStockRightPoly && (
                      <polygon points={rawStockRightPoly} fill="url(#s2-stock)" stroke="#083344" strokeWidth="1.4" />
                    )}

                    {/* Progressive G40 rising-cone uncut wedge strictly behind cutter */}
                    {!compEnabled && isRising && progressiveRisingG40 && (
                      <path
                        d={progressiveRisingG40}
                        fill="url(#s2-error-hatch)"
                        stroke="#dc2626"
                        strokeWidth="1.7"
                        strokeDasharray="5 3"
                      />
                    )}

                    <polyline
                      points={`${v0.x},${v0.y} ${v1.x},${v1.y} ${v2.x.toFixed(1)},${v2.y.toFixed(1)} 440,${v2.y.toFixed(1)}`}
                      fill="none"
                      stroke="#1c1e1a"
                      strokeWidth="1.8"
                    />
                    <polyline
                      points={machinedContourPoints}
                      fill="none"
                      stroke={compEnabled ? '#16a34a' : '#dc2626'}
                      strokeWidth="3.2"
                      strokeDasharray={compEnabled ? undefined : '6 3'}
                    />
                  </g>

                  <line x1="60" y1="246" x2="452" y2="246" stroke="#3f433d" strokeDasharray="8 4 2 4" strokeWidth="1.05" />

                  <g stroke="#1c1e1a" strokeWidth="0.95" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="800" fill="#1c1e1a">
                    <line x1="76" y1="252" x2="76" y2="275" opacity="0.65" />
                    <line x1={mx(v1.x)} y1="252" x2={mx(v1.x)} y2="275" opacity="0.65" />
                    <line x1={mx(v0.x)} y1="252" x2={mx(v0.x)} y2="275" opacity="0.65" />
                    <line x1="79" y1="268" x2={mx(v1.x) - 3} y2="268" markerStart="url(#s2-dim-start)" markerEnd="url(#s2-dim-end)" />
                    <line x1={mx(v1.x) + 3} y1="268" x2={mx(v0.x) - 3} y2="268" markerStart="url(#s2-dim-start)" markerEnd="url(#s2-dim-end)" />
                    <text x={(76 + mx(v1.x)) / 2} y="263" textAnchor="middle" stroke="none">
                      {isRising ? `Подъём α=${angleDeg}°` : `Спуск α=${angleDeg}°`}
                    </text>
                    <text x={(mx(v1.x) + mx(v0.x)) / 2} y="263" textAnchor="middle" stroke="none">
                      Цилиндр 0° · Ø{m.demo.smallDiameterMm}
                    </text>
                  </g>
                </>
              )}

              {/* Exact ISO VBMT 35° + SVJBR 93° Cutter — unified RIGHT -> LEFT cutting across ALL 3 profiles! */}
              <CadInsertSvg
                cx={ox}
                cy={oy}
                r={visR}
                dirX={1}
                dirY={-1}
                danger={!compEnabled && !isSphere && !isRising && angleDeg > 0 && fallingCut.maxGougeDepthPx > 0.5}
                showCenter
                showTangentLines
                tangentLineExtend={14}
              />

              {/* Rolling Contact Point ray O -> Contact */}
              <line
                x1={ox}
                y1={oy}
                x2={contactX}
                y2={contactY}
                stroke={compEnabled || segment === 'cylinder' ? '#16a34a' : '#dc2626'}
                strokeWidth="2"
              />
              <circle
                cx={contactX}
                cy={contactY}
                r="4.2"
                fill={compEnabled || segment === 'cylinder' ? '#16a34a' : '#dc2626'}
                stroke="#ffffff"
                strokeWidth="1.6"
              />
              <circle cx={px} cy={py} r="3.4" fill="#0284c7" stroke="#ffffff" strokeWidth="1.2" />

              {/* Unobstructed sphere peak Δ callout once cutter reaches 45° */}
              {isSphere && !compEnabled && progress >= 0.31 && (
                <g>
                  <polyline
                    points={`${sphereGeom.peakG40Pt.x.toFixed(1)},${sphereGeom.peakG40Pt.y.toFixed(1)} 338,188 344,188`}
                    fill="none"
                    stroke="#b91c1c"
                    strokeWidth="1.3"
                  />
                  <circle cx={sphereGeom.peakG40Pt.x} cy={sphereGeom.peakG40Pt.y} r="2.2" fill="#b91c1c" />
                  <rect x="344" y="179" width="90" height="18" rx="4" fill="#fee2e2" stroke="#dc2626" strokeWidth="1.05" />
                  <text
                    x="389"
                    y="191.2"
                    textAnchor="middle"
                    fontSize="9.2"
                    fontWeight="800"
                    fill="#991b1b"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    Δ +{sphereGeom.peakNormalErrorMm.toFixed(3)} мм
                  </text>
                </g>
              )}

              {/* Top-left compact readout banner */}
              <rect
                x="12"
                y="10"
                width="364"
                height="40"
                rx="8"
                fill={compEnabled || (!isSphere && angleDeg === 0) ? '#dcfce7' : '#fee2e2'}
                stroke={compEnabled || (!isSphere && angleDeg === 0) ? '#16a34a' : '#dc2626'}
                strokeWidth="1.2"
              />
              <text
                x="20"
                y="26.5"
                fontSize="9.8"
                fontWeight="800"
                fill={compEnabled || (!isSphere && angleDeg === 0) ? '#14532d' : '#991b1b'}
              >
                {compEnabled
                  ? `✓ ${comp} ВКЛ: профиль проточен точно (Δ = 0.0000 мм)`
                  : isSphere
                  ? `✕ G40 СФЕРА: недорез Δ = +${sphereSample.errorNormalMm.toFixed(4)} мм (макс. +${sphereGeom.peakNormalErrorMm.toFixed(3)})`
                  : angleDeg === 0
                  ? 'Прямой цилиндр: ошибка = 0.0000 мм'
                  : isRising
                  ? `✕ G40 НЕДОРЕЗ: лишний металл ΔX = +${calc.diameterErrorMm.toFixed(4)} мм`
                  : `✕ G40 ЗАРЕЗ: врезание в конус −${fallingOvercutMm.toFixed(4)} мм`}
              </text>
              <text x="20" y="42.5" fontSize="8.9" fill="#46453e" fontFamily="IBM Plex Mono, monospace">
                Касание R{radiusMm.toFixed(2)}: φ = {Math.round(contactAngleDeg)}° ·{' '}
                {compEnabled ? 'строго на контуре' : 'зарез/зазор в лупе справа'}
              </text>

              {/* CIRCULAR MAGNIFIED MACRO-LOUPE */}
              <g>
                <circle cx={loupeCx} cy={loupeCy} r="63" fill="#faf6ec" stroke="#1c1e1a" strokeWidth="1.6" strokeDasharray="4 3" />
                <g clipPath="url(#s2-loupe-clip)">
                  {isSphere ? (
                    <g
                      transform={`translate(${loupeCx}, ${loupeCy}) scale(1.9) translate(${-sphereSample.nomX}, ${-sphereSample.nomY})`}
                    >
                      <polygon points={sphereSteelPoly} fill="url(#s2-steel)" stroke="#1c1e1a" strokeWidth="0.9" />
                      <polygon points={sphereSteelPoly} fill="url(#s2-hatch)" />
                      {!compEnabled && progressiveSphereG40 && (
                        <path d={progressiveSphereG40} fill="url(#s2-error-hatch)" stroke="#dc2626" strokeWidth="1.15" />
                      )}
                      <polyline points={sphereNomLine} fill="none" stroke="#1c1e1a" strokeWidth="1.1" />
                      <CadInsertSvg
                        cx={ox}
                        cy={oy}
                        r={visR}
                        dirX={1}
                        dirY={-1}
                        showCenter
                        showTangentLines
                        tangentLineExtend={18}
                      />
                      <line
                        x1={ox}
                        y1={oy}
                        x2={contactX}
                        y2={contactY}
                        stroke={compEnabled ? '#16a34a' : '#dc2626'}
                        strokeWidth="1.5"
                      />
                      <circle cx={contactX} cy={contactY} r="2.7" fill={compEnabled ? '#16a34a' : '#dc2626'} stroke="#fff" strokeWidth="0.9" />
                      <circle cx={px} cy={py} r="2.2" fill="#0284c7" stroke="#fff" strokeWidth="0.7" />
                    </g>
                  ) : (
                    <g transform={`translate(${loupeCx}, ${loupeCy}) scale(1.45) translate(${-mx(v1.x)}, ${-(v1.y - 6)})`}>
                      <g transform={`translate(${MIRROR_SUM}, 0) scale(-1, 1)`}>
                        {!isRising && !compEnabled && fallingCut.gougedSvgPath && (
                          <path d={fallingCut.gougedSvgPath} fill="url(#s2-error-hatch)" stroke="#dc2626" strokeWidth="1.2" />
                        )}
                        <polygon
                          points={isRising ? coneNominalPoly : fallingCut.actualSteelPolygon}
                          fill="url(#s2-steel)"
                          stroke="#1c1e1a"
                          strokeWidth="1"
                        />
                        <polygon
                          points={isRising ? coneNominalPoly : fallingCut.actualSteelPolygon}
                          fill="url(#s2-hatch)"
                        />
                        {!compEnabled && isRising && progressiveRisingG40 && (
                          <path d={progressiveRisingG40} fill="url(#s2-error-hatch)" stroke="#dc2626" strokeWidth="1.1" />
                        )}
                        <polyline
                          points={`${v0.x},${v0.y} ${v1.x},${v1.y} ${v2.x.toFixed(1)},${v2.y.toFixed(1)}`}
                          fill="none"
                          stroke={compEnabled ? '#16a34a' : '#1c1e1a'}
                          strokeWidth="1.5"
                        />
                      </g>
                      <CadInsertSvg
                        cx={ox}
                        cy={oy}
                        r={visR}
                        dirX={1}
                        dirY={-1}
                        danger={!compEnabled && !isRising && angleDeg > 0 && fallingCut.maxGougeDepthPx > 0.5}
                        showCenter
                        showTangentLines
                        tangentLineExtend={16}
                      />
                      <circle cx={contactX} cy={contactY} r="2.8" fill={compEnabled ? '#16a34a' : '#dc2626'} stroke="#fff" strokeWidth="0.9" />
                    </g>
                  )}
                </g>

                <rect x="444" y="156" width="116" height="20" rx="5" fill="#faf6ec" stroke="#9f9684" strokeWidth="0.95" />
                <text x="502" y="169" textAnchor="middle" fontSize="9.2" fontWeight="800" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
                  Лупа · {liveErrText}
                </text>
              </g>

              {/* Coordinate Triad X+ / Z+ */}
              <g transform="translate(508, 224)">
                <line x1="0" y1="22" x2="0" y2="-4" stroke="#16a34a" strokeWidth="2.1" />
                <polygon points="0,-8 -3.5,0 3.5,0" fill="#16a34a" />
                <text x="-8" y="-11" fontSize="9.8" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">
                  X+
                </text>
                <line x1="0" y1="22" x2={(isSwiss ? -1 : 1) * 26} y2="22" stroke="#009cb8" strokeWidth="2.1" />
                <polygon
                  points={isSwiss ? '-30,22 -22,18.5 -22,25.5' : '30,22 22,18.5 22,25.5'}
                  fill="#009cb8"
                />
                <text
                  x={isSwiss ? -34 : 34}
                  y="25.5"
                  textAnchor={isSwiss ? 'end' : 'start'}
                  fontSize="9.8"
                  fontWeight="800"
                  fill="#096c80"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Z+
                </text>
              </g>
            </svg>
          </BlueprintViewport>
        )}
      </div>

      {/* RIGHT 5 COLS: ZERO-SCROLL CONTROL COCKPIT (Mode + R/φ Steppers + 826 Comparison Table) */}
      <aside className="lg:col-span-5 min-w-0 space-y-2.5">
        <div className="drafting-card rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#1c1e1a]">
            <TargetIconSvg className="w-3.5 h-3.5 text-[#1c1e1a] shrink-0" />
            <span>Режим компенсации</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setCompEnabled(false)}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                !compEnabled
                  ? 'bg-[#fee2e2]/95 text-[#991b1b] border-[#dc2626]'
                  : 'bg-[#f8f4ea]/85 text-[#46453e] border-[#b5ad9d] hover:bg-[#ebe4d4]'
              }`}
            >
              G40 (без корр.)
            </button>
            <button
              type="button"
              onClick={() => setCompEnabled(true)}
              className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                compEnabled
                  ? 'bg-[#b4efc1]/95 text-[#14532d] border-[#16a34a]'
                  : 'bg-[#f8f4ea]/85 text-[#46453e] border-[#b5ad9d] hover:bg-[#ebe4d4]'
              }`}
            >
              {compEnabled && <Check className="w-3.5 h-3.5" />}
              {comp} (с корр.)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="drafting-card rounded-xl p-2 flex items-start gap-1.5 sm:gap-2">
            <RadiusIconSvg className="w-6 h-6 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="text-[10.5px] font-bold text-[#46453e] leading-tight">Радиус R</div>
              <div className="flex items-center justify-between rounded-lg border border-[#a9a08f] bg-[#fbf8f0]/90 px-2 py-0.5">
                <div className="font-mono text-xs font-extrabold text-[#1c1e1a] tabular-nums">
                  {radiusMm.toFixed(2)} <span className="text-[10px] font-semibold text-[#5b584f]">мм</span>
                </div>
                <div className="flex flex-col -my-0.5">
                  <button
                    type="button"
                    onClick={() => stepRadius(1)}
                    aria-label="Увеличить радиус R"
                    className="text-[#46453e] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepRadius(-1)}
                    aria-label="Уменьшить радиус R"
                    className="text-[#46453e] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="drafting-card rounded-xl p-2 flex items-start gap-1.5 sm:gap-2">
            <InsertIconSvg className="w-6 h-6 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="text-[10.5px] font-bold text-[#46453e] leading-tight">
                {isSphere ? 'Точка касания φ' : 'Угол конуса α'}
              </div>
              <div className="flex items-center justify-between rounded-lg border border-[#a9a08f] bg-[#fbf8f0]/90 px-2 py-0.5">
                <div className="font-mono text-xs font-extrabold text-[#1c1e1a] tabular-nums">
                  {isSphere ? `${Math.round(contactAngleDeg)}°` : `${angleDeg}°`}
                </div>
                <div className="flex flex-col -my-0.5">
                  <button
                    type="button"
                    onClick={() => stepAngle(1)}
                    aria-label={isSphere ? 'Сдвинуть точку касания вверх' : 'Увеличить угол конуса'}
                    className="text-[#46453e] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepAngle(-1)}
                    aria-label={isSphere ? 'Сдвинуть точку касания вниз' : 'Уменьшить угол конуса'}
                    className="text-[#46453e] hover:text-[#1c1e1a] cursor-pointer leading-none p-0.5"
                  >
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {comparisonTable}
      </aside>
    </div>
  );
}

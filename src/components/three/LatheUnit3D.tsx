import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Lock, Moon, Pause, Play, RotateCcw, Sun, Unlock } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { ViewportTheme3D } from '../../App';
import { BlueprintSheetIconSvg, CubeIconSvg, TargetIconSvg } from '../stages/DraftingPatterns';
import { buildVbmt35LocalGeometry } from '../../math/vbmtGeometry';
import { analyzeTipCode } from '../../math/tipVector';
import { buildActualCutLatheProfile3D, buildConeCut3D } from '../../math/cutProfile';

const SPHERE_R_3D = 0.52;
const CYL_LEN_3D = 1.48;

function noseRadius3DFromMm(radiusMm: number): number {
  return Math.max(0.06, Math.min(0.16, 0.055 + radiusMm * 0.22));
}

export interface LatheUnit3DProps {
  ctx: ResolvedContext;
  sceneMode: 'orientation' | 'undercut' | 'g41-rule';
  /** Shared Вариант 1 (Чертёж) vs Вариант 2 (Тёмный 3D) */
  theme3D: ViewportTheme3D;
  onChangeTheme3D: (theme: ViewportTheme3D) => void;
  /** Optional quick button right inside the 3D top bar to switch back to 2D blueprint */
  onSwitchTo2D?: () => void;
  /** Step 1 states */
  orientationMode?: 'g40' | 'comp-ok' | 'comp-t0';
  selectedTip?: number;
  touchStep?: 'face' | 'diam' | 'pointP';
  /** Step 2 live cutting states */
  profileMode?: 'sphere' | 'rising' | 'falling';
  angleDeg?: number;
  radiusMm?: number;
  compActive?: boolean;
  progress?: number;
  onProgressChange?: (p: number) => void;
  playing?: boolean;
  onTogglePlay?: () => void;
  /** Step 3 states */
  isInner?: boolean;
  isFrontTurret?: boolean;
  negativeR?: boolean;
}

type CameraPresetId = 'iso' | 'xz' | 'zx' | 'yz' | 'closeup' | 'alongFeed';

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return true;
  }
}

/** Generate subtle brushed-steel radial bump texture procedurally (zero external assets) */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 112 + Math.floor(Math.sin(y * 1.7) * 14 + Math.cos(y * 4.3) * 10);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  return tex;
}

/**
 * Build an authentic ISO VBMT 160402 (35° rhombic «лодочка») seated in an
 * SVJBR 93° dark-oxide steel holder directly from `vbmtGeometry.ts`.
 *
 * Local origin (0, 0, 0) is the EXACT center O of the rounded nose arc of radius NOSE_R_3D!
 * Cutting edges have exact 93° entering angle (3° face clearance) and 52° back clearance —
 * 1-to-1 contour hitbox match with 2D SVG!
 */
function createVbmt35ToolAssembly(danger: boolean, noseR3D: number, mirrorX: 1 | -1 = 1): {
  group: THREE.Group;
  edgeLines: THREE.LineSegments[];
} {
  const group = new THREE.Group();
  const edgeLines: THREE.LineSegments[] = [];
  const geom = buildVbmt35LocalGeometry(noseR3D, false, 6.8);

  // Convert SVG local (+Y down) -> Three.js local (+Y up), preserving CCW winding when mirrored
  const makeShape = (pts: { x: number; y: number }[]) => {
    const ordered = mirrorX < 0 ? [...pts].reverse() : pts;
    const sh = new THREE.Shape();
    ordered.forEach((p, idx) => {
      const px = mirrorX * p.x;
      const py = -p.y;
      if (idx === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    });
    sh.closePath();
    return sh;
  };

  // 1. Exact VBMT 35° TiN carbide insert (exact tangent arc of radius NOSE_R_3D around (0,0)!)
  const insertShape = makeShape(geom.insertContour);
  const insertGeo = new THREE.ExtrudeGeometry(insertShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  insertGeo.translate(0, 0, -0.06);

  const insertMat = new THREE.MeshPhysicalMaterial({
    color: danger ? 0xdc2626 : 0xeab308,
    metalness: 0.84,
    roughness: 0.22,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    emissive: danger ? 0x7f1d1d : 0x5c3c04,
    emissiveIntensity: 0.2,
  });
  const insertMesh = new THREE.Mesh(insertGeo, insertMat);

  // 2. Recessed chipbreaker terrace
  const grooveShape = makeShape(geom.chipbreakerContour);
  const grooveGeo = new THREE.ExtrudeGeometry(grooveShape, {
    depth: 0.012,
    bevelEnabled: false,
  });
  grooveGeo.translate(0, 0, 0.068);
  const grooveMat = new THREE.MeshStandardMaterial({
    color: danger ? 0x991b1b : 0xb47b08,
    metalness: 0.72,
    roughness: 0.45,
  });
  const grooveMesh = new THREE.Mesh(grooveGeo, grooveMat);

  // 3. Countersunk black Torx clamping screw centered in the 35° diamond
  const screwRimMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    metalness: 0.78,
    roughness: 0.35,
  });
  const screwInnerMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e13,
    metalness: 0.45,
    roughness: 0.7,
  });
  const sRad = geom.screwRadius;
  const screwRim = new THREE.Mesh(new THREE.CylinderGeometry(sRad, sRad, 0.036, 18), screwRimMat);
  screwRim.rotation.x = Math.PI / 2;
  screwRim.position.set(mirrorX * geom.screwCenter.x, -geom.screwCenter.y, 0.072);

  const screwStar = new THREE.Mesh(new THREE.CylinderGeometry(sRad * 0.56, sRad * 0.56, 0.044, 6), screwInnerMat);
  screwStar.rotation.x = Math.PI / 2;
  screwStar.position.set(mirrorX * geom.screwCenter.x, -geom.screwCenter.y, 0.076);

  // 4. Authentic SVJBR 93° dark-oxide steel toolholder cradling the V-pocket
  const holderShape = makeShape(geom.holderContour);
  const holderGeo = new THREE.ExtrudeGeometry(holderShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  holderGeo.translate(0, 0, -0.22);

  const holderMat = new THREE.MeshStandardMaterial({
    color: 0x2f3540,
    metalness: 0.68,
    roughness: 0.46,
  });
  const holderMesh = new THREE.Mesh(holderGeo, holderMat);

  // Machined carbide shim underneath insert
  const shimGeo = new THREE.ExtrudeGeometry(insertShape, {
    depth: 0.035,
    bevelEnabled: false,
  });
  shimGeo.translate(0, 0, -0.095);
  const shimMesh = new THREE.Mesh(shimGeo, screwRimMat);

  // Crisp drafting ink outlines for Variant 1 light mode
  const inkLineMat = new THREE.LineBasicMaterial({ color: 0x22211d, transparent: true, opacity: 0.85 });
  const insertEdges = new THREE.LineSegments(new THREE.EdgesGeometry(insertGeo, 28), inkLineMat);
  const holderEdges = new THREE.LineSegments(new THREE.EdgesGeometry(holderGeo, 28), inkLineMat);
  edgeLines.push(insertEdges, holderEdges);

  group.add(holderMesh, holderEdges, shimMesh, insertMesh, insertEdges, grooveMesh, screwRim, screwStar);
  return { group, edgeLines };
}

/** Build a clean 3D axis arrow */
function createAxisArrow(dir: THREE.Vector3, length: number, colorHex: number, radius = 0.022): THREE.Group {
  const group = new THREE.Group();
  const unit = dir.clone().normalize();
  const shaftLen = Math.max(0.1, length - 0.18);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.15,
    emissive: colorHex,
    emissiveIntensity: 0.18,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, shaftLen, 10), mat);
  shaft.position.y = shaftLen / 2;
  group.add(shaft);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.5, 0.18, 12), mat);
  cone.position.y = shaftLen + 0.09;
  group.add(cone);

  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  return group;
}

interface Sample3DResult {
  /** Exact nose circle center O in world coords */
  ox: number;
  oy: number;
  /** Exact active cutting contact point on the golden VBMT nose arc */
  contactX: number;
  contactY: number;
  /** Exact imaginary tool tip P */
  px: number;
  py: number;
  /** Current sphere angle theta in [0 .. pi/2] */
  theta: number;
}

/**
 * Exact 1-to-1 analytical 3D kinematics matching `spherePath.ts` & `vbmtGeometry.ts`:
 *  - Workpiece: convex quarter-sphere (R = SPHERE_R_3D) + precision straight cylinder (CYL_LEN_3D).
 *  - Uses the EXACT same nose radius NOSE_R_3D as the extruded 3D VBMT insert so the golden
 *    cutting edge touches the machined trajectory and progressive G40 undercut with ZERO gap!
 */
function sampleCut3D(
  progress: number,
  isSwiss: boolean,
  mode: 'g40' | 'comp-ok' | 'comp-t0',
  noseR3D: number,
  selectedTip?: number
): Sample3DResult {
  const t = Math.max(0, Math.min(1, progress));
  const sphereFrac = 0.65;
  const r = noseR3D;
  // Unified canonical frame matching 2D blueprint: holding unit LEFT (-1.00), free nose RIGHT (+1.00)
  const arcCx = 1.0 - SPHERE_R_3D; // +0.48

  let nomX: number;
  let nomY: number;
  let theta: number;

  if (t <= sphereFrac) {
    const u = t / sphereFrac;
    theta = u * (Math.PI / 2);
    nomX = arcCx + SPHERE_R_3D * Math.cos(theta);
    nomY = SPHERE_R_3D * Math.sin(theta);
  } else {
    theta = Math.PI / 2;
    const u = (t - sphereFrac) / (1 - sphereFrac);
    nomX = arcCx - u * CYL_LEN_3D;
    nomY = SPHERE_R_3D;
  }

  // Outward unit normal in Three.js (+Y up)
  const nx = Math.cos(theta);
  const ny = Math.sin(theta);

  let ox: number;
  let oy: number;
  let px: number;
  let py: number;
  let contactX: number;
  let contactY: number;

  if (mode === 'g40') {
    px = nomX;
    py = nomY;
    ox = px + r;
    oy = py + r;
    contactX = ox - r * nx;
    contactY = oy - r * ny;
  } else {
    const activeTip = selectedTip !== undefined ? selectedTip : mode === 'comp-t0' ? 0 : isSwiss ? 4 : 3;
    const tipInfo = analyzeTipCode(activeTip, isSwiss, 0.2);
    const shiftX = tipInfo.shiftUnitSvg.x * r;
    const shiftY = -tipInfo.shiftUnitSvg.y * r;
    ox = nomX + r * nx + shiftX;
    oy = nomY + r * ny + shiftY;
    px = ox + tipInfo.assumedPUnitSvg.x * r;
    py = oy - tipInfo.assumedPUnitSvg.y * r;
    contactX = ox - r * nx;
    contactY = oy - r * ny;
  }

  return {
    ox,
    oy,
    contactX,
    contactY,
    px,
    py,
    theta,
  };
}

/** Build progressive crimson G40 undercut lathe shell ONLY behind the cutter (0 .. maxTheta) */
function buildProgressiveG40CrescentGeometry(maxTheta: number, noseR3D: number): THREE.BufferGeometry {
  const clamped = Math.max(0.02, Math.min(Math.PI / 2, maxTheta));
  const segs = Math.max(4, Math.round((clamped / (Math.PI / 2)) * 24));
  const arcCx = 1.0 - SPHERE_R_3D;
  const pts: THREE.Vector2[] = [];

  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * clamped;
    const nomU = arcCx + SPHERE_R_3D * Math.cos(th);
    const nomR = SPHERE_R_3D * Math.sin(th);
    const cutU = nomU + noseR3D * (1 - Math.cos(th));
    const cutR = nomR + noseR3D * (1 - Math.sin(th));
    pts.push(new THREE.Vector2(Math.max(0.005, cutR), cutU));
  }
  for (let i = segs; i >= 0; i--) {
    const th = (i / segs) * clamped;
    const nomU = arcCx + SPHERE_R_3D * Math.cos(th);
    const nomR = SPHERE_R_3D * Math.sin(th);
    pts.push(new THREE.Vector2(Math.max(0.005, nomR), nomU));
  }
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.rotateZ(-Math.PI / 2);
  return geo;
}

export function LatheUnit3D({
  ctx,
  sceneMode,
  theme3D,
  onChangeTheme3D,
  onSwitchTo2D,
  orientationMode = 'comp-ok',
  selectedTip,
  profileMode = 'sphere',
  angleDeg = 22.5,
  radiusMm,
  compActive = true,
  progress: externalProgress,
  onProgressChange,
  playing: externalPlaying,
  onTogglePlay,
  isInner = false,
  isFrontTurret = false,
  negativeR = false,
}: LatheUnit3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const [internalProgress, setInternalProgress] = useState(0.56);
  const [internalPlaying, setInternalPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2>(1);

  const progress = externalProgress !== undefined ? externalProgress : internalProgress;
  const playing = externalPlaying !== undefined ? externalPlaying : internalPlaying;

  const setProgressSafe = (next: number) => {
    if (onProgressChange) onProgressChange(next);
    else setInternalProgress(next);
  };

  const togglePlaySafe = () => {
    if (onTogglePlay) {
      onTogglePlay();
    } else {
      if (progress >= 0.99) setInternalProgress(0);
      setInternalPlaying((p) => !p);
    }
  };

  // Locked by default on ALL devices (identical to 2D 🔒 Чертёж): unlock for 1-finger orbit + 2-finger pinch zoom!
  const [orbitUnlocked, setOrbitUnlocked] = useState<boolean>(false);

  const defaultPreset: CameraPresetId = sceneMode === 'g41-rule' ? 'alongFeed' : 'iso';
  const [activePreset, setActivePreset] = useState<CameraPresetId>(defaultPreset);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  // Dynamic scene refs updated without tearing down WebGL!
  const sceneRef = useRef<THREE.Scene | null>(null);
  const gridLightRef = useRef<THREE.GridHelper | null>(null);
  const gridDarkRef = useRef<THREE.GridHelper | null>(null);
  const edgeLinesRef = useRef<THREE.LineSegments[]>([]);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const toolGroupRef = useRef<THREE.Group | null>(null);
  const stockMeshRef = useRef<THREE.Mesh | null>(null);
  const sparkMeshRef = useRef<THREE.Mesh | null>(null);
  const pointPMeshRef = useRef<THREE.Mesh | null>(null);
  const toolpathLineRef = useRef<THREE.Line | null>(null);
  const g40RidgeRef = useRef<THREE.Mesh | null>(null);
  const shaftMeshRef = useRef<THREE.Mesh | null>(null);
  const shaftEdgesRef = useRef<THREE.LineSegments | null>(null);
  const ghostShaftGroupRef = useRef<THREE.Group | null>(null);
  const lastShaftSigRef = useRef<string>('');

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const compActiveRef = useRef(compActive);
  compActiveRef.current = compActive;
  const effective3DMode: 'g40' | 'comp-ok' | 'comp-t0' =
    sceneMode === 'orientation' ? orientationMode : compActive ? 'comp-ok' : 'g40';
  const modeRef = useRef(effective3DMode);
  modeRef.current = effective3DMode;
  const selectedTipRef = useRef(selectedTip);
  selectedTipRef.current = selectedTip;
  const profileModeRef = useRef(profileMode);
  profileModeRef.current = profileMode;
  const angleDegRef = useRef(angleDeg);
  angleDegRef.current = angleDeg;
  const effRadiusMm = radiusMm ?? ctx.machine.defaultNoseRadiusMm;
  const noseR3D = noseRadius3DFromMm(effRadiusMm);
  const noseR3DRef = useRef(noseR3D);
  noseR3DRef.current = noseR3D;

  const isSwiss = ctx.machine.id === 'sowin-sz-205e2';
  const isLight = theme3D === 'drafting';
  const supportsCuttingMotion = sceneMode === 'undercut' || sceneMode === 'orientation';
  const isConeScene = sceneMode === 'undercut' && (profileMode === 'rising' || profileMode === 'falling');

  const applyCameraPreset = (preset: CameraPresetId) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setActivePreset(preset);

    if (preset === 'iso') {
      cam.position.set(2.05, 1.95, 3.85);
      ctrl.target.set(0.0, 0.25, 0);
    } else if (preset === 'xz') {
      cam.position.set(0.0, 0.25, 4.35);
      ctrl.target.set(0.0, 0.2, 0);
    } else if (preset === 'zx') {
      cam.position.set(0.0, 4.35, 0.35);
      ctrl.target.set(0.0, 0.0, 0);
    } else if (preset === 'yz') {
      cam.position.set(4.2, 0.45, 0.45);
      ctrl.target.set(0.0, 0.15, 0);
    } else if (preset === 'closeup') {
      const r3d = noseR3DRef.current;
      const pm = profileModeRef.current;
      if (sceneMode === 'undercut' && (pm === 'rising' || pm === 'falling')) {
        const coneRes = buildConeCut3D({
          profileMode: pm,
          angleDeg: angleDegRef.current,
          noseR: r3d,
          progress: progressRef.current,
          compEnabled: compActiveRef.current,
        });
        cam.position.set(coneRes.contactX + 0.35, coneRes.contactY + 0.4, 1.65);
        ctrl.target.set(coneRes.contactX, coneRes.contactY + 0.02, 0);
      } else {
        const tipPos = sampleCut3D(progressRef.current, isSwiss, modeRef.current, r3d, selectedTipRef.current);
        cam.position.set(tipPos.contactX + 0.35, tipPos.contactY + 0.4, 1.65);
        ctrl.target.set(tipPos.contactX, tipPos.contactY + 0.02, 0);
      }
    } else if (preset === 'alongFeed') {
      cam.position.set(2.1, 2.2, 3.05);
      ctrl.target.set(-0.08, 0.2, 0);
    }
    ctrl.update();
    requestRenderRef.current?.();
  };

  // Exact tangent-contact sync: tool placed by nose center O, contact bead & cut ribbon strictly on surface!
  const syncCutVisuals = (p: number) => {
    if (sceneMode === 'g41-rule') return;
    const tool = toolGroupRef.current;
    const stock = stockMeshRef.current;
    const spark = sparkMeshRef.current;
    const pointP = pointPMeshRef.current;
    const pathLine = toolpathLineRef.current;
    const ridge = g40RidgeRef.current;
    const shaftMesh = shaftMeshRef.current;
    const shaftEdges = shaftEdgesRef.current;
    const ghostGroup = ghostShaftGroupRef.current;

    if (!tool) return;

    const r3d = noseR3DRef.current;
    const pm = profileModeRef.current;

    // CASE 1: Real 3D Rising / Falling Tapered Cone in Step 2!
    if (sceneMode === 'undercut' && (pm === 'rising' || pm === 'falling')) {
      const compOn = compActiveRef.current;
      const cone = buildConeCut3D({
        profileMode: pm,
        angleDeg: angleDegRef.current,
        noseR: r3d,
        progress: p,
        compEnabled: compOn,
      });

      tool.position.set(cone.ox, cone.oy, 0);

      if (spark) {
        spark.position.set(cone.contactX, cone.contactY, 0.015);
        (spark.material as THREE.MeshBasicMaterial).color.setHex(compOn ? 0x16a34a : 0xdc2626);
        spark.visible = true;
      }

      if (pointP) {
        pointP.position.set(cone.px, cone.py, 0.018);
        pointP.visible = true;
      }

      if (pathLine) {
        const linePts = cone.toolpathPoints.map((pt) => new THREE.Vector3(pt.x, pt.y - r3d + 0.005, 0.014));
        pathLine.geometry.dispose();
        pathLine.geometry = new THREE.BufferGeometry().setFromPoints(linePts);
        (pathLine.material as THREE.LineBasicMaterial).color.setHex(compOn ? 0x16a34a : 0xdc2626);
      }

      if (stock) {
        if (cone.stockShellProfile.length >= 3) {
          const sGeo = new THREE.LatheGeometry(
            cone.stockShellProfile.map((pt) => new THREE.Vector2(pt.r, pt.u)),
            32
          );
          sGeo.rotateZ(-Math.PI / 2);
          stock.geometry.dispose();
          stock.geometry = sGeo;
          stock.scale.set(1, 1, 1);
          stock.position.set(0, 0, 0);
          stock.rotation.set(0, 0, 0);
          stock.visible = true;
        } else {
          stock.visible = false;
        }
      }

      if (ridge) {
        if (cone.errorShellProfile.length >= 3) {
          const rGeo = new THREE.LatheGeometry(
            cone.errorShellProfile.map((pt) => new THREE.Vector2(pt.r, pt.u)),
            32
          );
          rGeo.rotateZ(-Math.PI / 2);
          ridge.geometry.dispose();
          ridge.geometry = rGeo;
          ridge.visible = true;
        } else {
          ridge.visible = false;
        }
      }

      if (shaftMesh) {
        const isFallingGouge = pm === 'falling' && !compOn && angleDegRef.current > 0.1;
        if (ghostGroup) ghostGroup.visible = isFallingGouge;
        const sig = `cone:${pm}:${angleDegRef.current}:${compOn ? 1 : 0}:${Math.round(p * 100)}:${r3d.toFixed(3)}`;
        if (sig !== lastShaftSigRef.current) {
          lastShaftSigRef.current = sig;
          const nextGeo = new THREE.LatheGeometry(
            cone.actualShaftProfile.map((pt) => new THREE.Vector2(pt.r, pt.u)),
            40
          );
          nextGeo.rotateZ(-Math.PI / 2);
          shaftMesh.geometry.dispose();
          shaftMesh.geometry = nextGeo;
          if (shaftEdges) {
            shaftEdges.geometry.dispose();
            shaftEdges.geometry = new THREE.EdgesGeometry(nextGeo, 28);
          }
        }
      }
      return;
    }

    // CASE 2: Sphere + Cylinder (Step 1 Orientation & Step 2 Sphere)
    const curMode = modeRef.current;
    const curTip = selectedTipRef.current;
    const tipCheck = analyzeTipCode(curTip ?? (isSwiss ? 4 : 3), isSwiss, 0.2);
    const isExactComp = curMode !== 'g40' && tipCheck.isCorrect;
    const pos = sampleCut3D(p, isSwiss, curMode, r3d, curTip);
    tool.position.set(pos.ox, pos.oy, 0);

    // Raw-stock allowance peeling cleanly right->left at contactX
    if (stock) {
      const stockEnd = -1.0;
      const cutX = pos.contactX;
      const remLen = Math.max(0.02, cutX - stockEnd);
      const frac = Math.min(1, remLen / 2.0);
      stock.scale.set(1, frac, 1);
      stock.position.set((cutX + stockEnd) * 0.5, 0, 0);
      stock.rotation.set(0, 0, -Math.PI / 2);
      stock.visible = frac > 0.03;
    }

    if (spark) {
      spark.position.set(pos.contactX, pos.contactY, 0.015);
      const sm = spark.material as THREE.MeshBasicMaterial;
      sm.color.setHex(isExactComp ? 0x16a34a : 0xdc2626);
      spark.visible = true;
    }

    if (pointP) {
      pointP.position.set(pos.px, pos.py, 0.018);
      pointP.visible = true;
    }

    if (pathLine) {
      const pts: THREE.Vector3[] = [];
      const stepsCount = 56;
      for (let i = 0; i <= stepsCount; i++) {
        const sp = (i / stepsCount) * p;
        const pt = sampleCut3D(sp, isSwiss, curMode, r3d, curTip);
        pts.push(new THREE.Vector3(pt.contactX, pt.contactY + 0.004, 0.012));
      }
      pathLine.geometry.dispose();
      pathLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = pathLine.material as THREE.LineBasicMaterial;
      mat.color.setHex(isExactComp ? 0x16a34a : 0xdc2626);
    }

    // Progressive crimson G40 undercut crescent revealed STRICTLY behind the cutter (0 .. pos.theta)!
    if (ridge) {
      const showRidge = curMode === 'g40' && pos.theta > 0.06;
      ridge.visible = showRidge;
      if (showRidge) {
        ridge.geometry.dispose();
        ridge.geometry = buildProgressiveG40CrescentGeometry(pos.theta, r3d);
      }
    }

    // REAL PHYSICAL METAL CARVING IN 3D + TRANSLUCENT NOMINAL BLUEPRINT GHOST SHELL!
    if (shaftMesh) {
      const isGouging3D = curMode !== 'g40' && !tipCheck.isCorrect;
      if (ghostGroup) {
        ghostGroup.visible = isGouging3D;
      }
      const sig = isGouging3D
        ? `${curMode}:${curTip ?? 'd'}:${Math.round(p * 120)}:${r3d.toFixed(3)}`
        : 'nominal';
      if (sig !== lastShaftSigRef.current) {
        lastShaftSigRef.current = sig;
        const canonShiftX = isGouging3D ? tipCheck.shiftUnitSvg.x * r3d : 0;
        const canonShiftY = isGouging3D ? -tipCheck.shiftUnitSvg.y * r3d : 0;
        const pts2d = buildActualCutLatheProfile3D({
          sphereR: SPHERE_R_3D,
          noseR: r3d,
          isSwiss,
          canonOx: pos.ox,
          canonOy: pos.oy,
          canonContactX: pos.contactX,
          canonShiftX,
          canonShiftY,
          progress: p,
          isGouging: isGouging3D,
        }).map((pt) => new THREE.Vector2(pt.r, pt.u));

        const nextGeo = new THREE.LatheGeometry(pts2d, 40);
        nextGeo.rotateZ(-Math.PI / 2);
        shaftMesh.geometry.dispose();
        shaftMesh.geometry = nextGeo;

        if (shaftEdges) {
          shaftEdges.geometry.dispose();
          shaftEdges.geometry = new THREE.EdgesGeometry(nextGeo, 28);
        }
      }
    }
  };

  // Sync orbit lock (1-finger rotate + 2-finger pinch-zoom/pan + wheel zoom when unlocked!)
  useEffect(() => {
    const ctrl = controlsRef.current;
    if (ctrl) {
      ctrl.enabled = orbitUnlocked;
      ctrl.enableZoom = orbitUnlocked;
      ctrl.enablePan = orbitUnlocked;
      requestRenderRef.current?.();
    }
  }, [orbitUnlocked]);

  // Sync Вариант 1 (Чертёж) vs Вариант 2 (Тёмный 3D) instantly without rebuilding WebGL
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.background = new THREE.Color(isLight ? 0xf7f2e4 : 0x101620);
    if (gridLightRef.current) gridLightRef.current.visible = isLight;
    if (gridDarkRef.current) gridDarkRef.current.visible = !isLight;
    edgeLinesRef.current.forEach((line) => {
      line.visible = isLight;
    });
    if (hemiLightRef.current) {
      hemiLightRef.current.color.setHex(isLight ? 0xfffdf5 : 0xdbeafe);
      hemiLightRef.current.groundColor.setHex(isLight ? 0xd9d1c0 : 0x1e293b);
      hemiLightRef.current.intensity = isLight ? 1.25 : 0.9;
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = isLight ? 2.1 : 2.3;
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.setHex(isLight ? 0x94a3b8 : 0x38bdf8);
      rimLightRef.current.intensity = isLight ? 0.65 : 1.15;
    }
    if (stockMeshRef.current) {
      const smat = stockMeshRef.current.material as THREE.MeshStandardMaterial;
      smat.color.setHex(isLight ? 0x0a5870 : 0x22d3ee);
      smat.opacity = isLight ? 0.44 : 0.30;
      smat.emissive.setHex(isLight ? 0x083344 : 0x06b6d4);
      smat.emissiveIntensity = isLight ? 0.22 : 0.35;
    }
    requestRenderRef.current?.();
  }, [isLight]);

  // Sync cutting progress, compActive, profileMode, angleDeg, radiusMm, and selectedTip live
  useEffect(() => {
    syncCutVisuals(progress);
    requestRenderRef.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, compActive, orientationMode, selectedTip, profileMode, angleDeg, effRadiusMm]);

  // Animation playback loop (GPU rAF / software-WebGL friendly)
  useEffect(() => {
    if (!playing || !supportsCuttingMotion) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min(0.06, (ts - lastTs) / 1000);
      lastTs = ts;
      const next = progressRef.current + (dt * speedRef.current) / 4.2;
      if (next >= 1) {
        setProgressSafe(1);
        if (onTogglePlay) onTogglePlay();
        else setInternalPlaying(false);
        return;
      }
      setProgressSafe(next);
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, supportsCuttingMotion]);

  // Build WebGL scene once per structural mode/machine change
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoft = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoft,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(260, container.clientWidth);
    const height = Math.max(230, container.clientHeight);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoft ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = false;

    container.innerHTML = '';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isLight ? 0xfbf8f0 : 0x101620);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 60);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = false;
    controls.enableZoom = orbitUnlocked;
    controls.enablePan = orbitUnlocked;
    controls.minDistance = 1.65;
    controls.maxDistance = 8.5;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.enabled = orbitUnlocked;
    controlsRef.current = controls;

    // Warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(
      isLight ? 0xfffdf5 : 0xdbeafe,
      isLight ? 0xd9d1c0 : 0x1e293b,
      isLight ? 1.25 : 0.9
    );
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const keyLight = new THREE.DirectionalLight(0xfff6e5, isLight ? 2.1 : 2.3);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.DirectionalLight(isLight ? 0x94a3b8 : 0x38bdf8, isLight ? 0.65 : 1.15);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Dual Floor Grids (instant swap between Variant 1 drafting paper & Variant 2 dark studio)
    const gridLight = new THREE.GridHelper(9, 22, 0xc3b9a6, 0xe3dccb);
    gridLight.position.y = -1.18;
    gridLight.visible = isLight;
    scene.add(gridLight);
    gridLightRef.current = gridLight;

    const gridDark = new THREE.GridHelper(9, 22, 0x334155, 0x1e293b);
    gridDark.position.y = -1.18;
    gridDark.visible = !isLight;
    scene.add(gridDark);
    gridDarkRef.current = gridDark;

    const assembly = new THREE.Group();
    scene.add(assembly);

    const brushedBump = createBrushedMetalTexture();
    const collectedEdges: THREE.LineSegments[] = [];
    const inkEdgeMat = new THREE.LineBasicMaterial({ color: 0x22211d, transparent: true, opacity: 0.78 });

    const steelBarMat = new THREE.MeshStandardMaterial({
      color: 0xc9d0d8,
      metalness: 0.74,
      roughness: 0.34,
      bumpMap: brushedBump,
      bumpScale: 0.014,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x454d59,
      metalness: 0.78,
      roughness: 0.36,
    });
    const chuckBodyMat = new THREE.MeshStandardMaterial({
      color: 0x626b78,
      metalness: 0.82,
      roughness: 0.32,
    });
    const bushingSleeveMat = new THREE.MeshStandardMaterial({
      color: 0xa1abb8,
      metalness: 0.88,
      roughness: 0.24,
    });

    // 1. HOLDING UNIT — Unified LEFT holding for BOTH Sowin Guide Bushing & Classic 3-Jaw Chuck (1-to-1 with 2D blueprint!)
    const spindleGroup = new THREE.Group();
    if (isSwiss) {
      const housingGeo = new THREE.CylinderGeometry(1.04, 1.04, 0.52, 32);
      const housing = new THREE.Mesh(housingGeo, darkSteelMat);
      housing.rotation.z = Math.PI / 2;
      housing.position.x = -1.68;
      spindleGroup.add(housing);

      const nutGeo = new THREE.CylinderGeometry(0.92, 0.84, 0.26, 6);
      const nut = new THREE.Mesh(nutGeo, chuckBodyMat);
      nut.rotation.z = Math.PI / 2;
      nut.position.x = -1.32;
      const nutEdges = new THREE.LineSegments(new THREE.EdgesGeometry(nutGeo, 25), inkEdgeMat);
      nutEdges.rotation.z = Math.PI / 2;
      nutEdges.position.copy(nut.position);
      collectedEdges.push(nutEdges);
      spindleGroup.add(nut, nutEdges);

      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.66, 0.3, 28), bushingSleeveMat);
      sleeve.rotation.z = Math.PI / 2;
      sleeve.position.x = -1.1;
      spindleGroup.add(sleeve);
    } else {
      const chuckGeo = new THREE.CylinderGeometry(1.08, 1.08, 0.58, 32);
      const chuckDrum = new THREE.Mesh(chuckGeo, chuckBodyMat);
      chuckDrum.rotation.z = Math.PI / 2;
      chuckDrum.position.x = -1.72;
      spindleGroup.add(chuckDrum);

      const flange = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.14, 32), darkSteelMat);
      flange.rotation.z = Math.PI / 2;
      flange.position.x = -2.06;
      spindleGroup.add(flange);

      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const jawGeo = new THREE.BoxGeometry(0.46, 0.32, 0.24);
        const jaw = new THREE.Mesh(jawGeo, darkSteelMat);
        jaw.position.set(-1.24, Math.cos(ang) * 0.72, Math.sin(ang) * 0.72);
        jaw.rotation.x = ang;
        const jawEdges = new THREE.LineSegments(new THREE.EdgesGeometry(jawGeo, 25), inkEdgeMat);
        jawEdges.position.copy(jaw.position);
        jawEdges.rotation.copy(jaw.rotation);
        collectedEdges.push(jawEdges);
        spindleGroup.add(jaw, jawEdges);
      }
    }
    assembly.add(spindleGroup);

    // 2. PRECISION WORKPIECE (Sphere OR Rising/Falling Tapered Cone — 1-to-1 with 2D!)
    const profilePoints: THREE.Vector2[] = [];
    if (sceneMode === 'g41-rule' && isInner) {
      profilePoints.push(
        new THREE.Vector2(0.4, -1.08),
        new THREE.Vector2(0.72, -1.08),
        new THREE.Vector2(0.72, 1.02),
        new THREE.Vector2(0.4, 1.02),
        new THREE.Vector2(0.4, -1.08)
      );
      const sleeveGeo = new THREE.LatheGeometry(profilePoints, 28, Math.PI * 0.15, Math.PI * 1.15);
      sleeveGeo.rotateZ(-Math.PI / 2);
      assembly.add(new THREE.Mesh(sleeveGeo, steelBarMat));
    } else if (isConeScene && (profileMode === 'rising' || profileMode === 'falling')) {
      const coneInit = buildConeCut3D({
        profileMode,
        angleDeg,
        noseR: noseR3D,
        progress: progressRef.current,
        compEnabled: compActiveRef.current,
      });
      coneInit.nominalShaftProfile.forEach((pt) => profilePoints.push(new THREE.Vector2(pt.r, pt.u)));
      const shaftGeo = new THREE.LatheGeometry(profilePoints, 40);
      shaftGeo.rotateZ(-Math.PI / 2);
      const shaftMesh = new THREE.Mesh(shaftGeo, steelBarMat);
      const shaftEdges = new THREE.LineSegments(new THREE.EdgesGeometry(shaftGeo, 28), inkEdgeMat);
      collectedEdges.push(shaftEdges);
      assembly.add(shaftMesh, shaftEdges);
      shaftMeshRef.current = shaftMesh;
      shaftEdgesRef.current = shaftEdges;
      lastShaftSigRef.current = 'init-cone';
    } else {
      // Exact 1-to-1 match with 2D blueprint: holding LEFT (-1.00), convex quarter-sphere RIGHT (+1.00)!
      const arcSegs = 24;
      const arcCx = 1.0 - SPHERE_R_3D;
      profilePoints.push(
        new THREE.Vector2(0.0, -1.0),
        new THREE.Vector2(SPHERE_R_3D, -1.0)
      );
      for (let i = arcSegs; i >= 0; i--) {
        const th = (i / arcSegs) * (Math.PI / 2);
        const u = arcCx + SPHERE_R_3D * Math.cos(th);
        const r = SPHERE_R_3D * Math.sin(th);
        profilePoints.push(new THREE.Vector2(r, u));
      }
      const shaftGeo = new THREE.LatheGeometry(profilePoints, 40);
      shaftGeo.rotateZ(-Math.PI / 2);
      const shaftMesh = new THREE.Mesh(shaftGeo, steelBarMat);
      const shaftEdges = new THREE.LineSegments(new THREE.EdgesGeometry(shaftGeo, 28), inkEdgeMat);
      collectedEdges.push(shaftEdges);
      assembly.add(shaftMesh, shaftEdges);
      shaftMeshRef.current = shaftMesh;
      shaftEdgesRef.current = shaftEdges;
      lastShaftSigRef.current = 'nominal';
    }

    if (!(sceneMode === 'g41-rule' && isInner) && shaftMeshRef.current) {
      const ghostGeo = shaftMeshRef.current.geometry.clone();
      const ghostMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0.22,
        roughness: 0.45,
        metalness: 0.05,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ghostWireMat = new THREE.LineBasicMaterial({
        color: 0xb91c1c,
        transparent: true,
        opacity: 0.55,
      });
      const ghostGroup = new THREE.Group();
      ghostGroup.add(
        new THREE.Mesh(ghostGeo, ghostMat),
        new THREE.LineSegments(new THREE.EdgesGeometry(ghostGeo, 24), ghostWireMat)
      );
      ghostGroup.visible = false;
      assembly.add(ghostGroup);
      ghostShaftGroupRef.current = ghostGroup;

      // Realistic slim dark contrasting raw-stock finish allowance peeling cleanly at contactX!
      const stockGeo = new THREE.CylinderGeometry(SPHERE_R_3D + 0.075, SPHERE_R_3D + 0.075, 2.0, 36, 1, false);
      const stockMat = new THREE.MeshStandardMaterial({
        color: isLight ? 0x0a5870 : 0x22d3ee,
        transparent: true,
        opacity: isLight ? 0.42 : 0.28,
        roughness: 0.26,
        metalness: 0.14,
        emissive: isLight ? 0x083344 : 0x06b6d4,
        emissiveIntensity: isLight ? 0.2 : 0.35,
        depthWrite: false,
      });
      const stockMesh = new THREE.Mesh(stockGeo, stockMat);
      stockMesh.rotation.z = -Math.PI / 2;
      stockMesh.visible = sceneMode !== 'g41-rule';
      assembly.add(stockMesh);
      stockMeshRef.current = stockMesh;

      // Progressive curved crimson G40 undercut/gouge shell (geometry rebuilt cleanly behind cutter in syncCutVisuals!)
      const ridgeMesh = new THREE.Mesh(
        buildProgressiveG40CrescentGeometry(0.1, noseR3D),
        new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.62,
          roughness: 0.28,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      ridgeMesh.visible = false;
      assembly.add(ridgeMesh);
      g40RidgeRef.current = ridgeMesh;
    }

    // Centerline
    const centerLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-2.15, 0, 0),
        new THREE.Vector3(2.15, 0, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x64748b })
    );
    assembly.add(centerLine);

    // 3. AUTHENTIC 35° VBMT «ЛОДОЧКА» + SVJBR (93°) HOLDER (unified RIGHT -> LEFT cutting!)
    const isDanger = negativeR || (sceneMode === 'orientation' && orientationMode === 'comp-t0');
    const { group: toolGroup, edgeLines: toolEdges } = createVbmt35ToolAssembly(isDanger, noseR3D, 1);
    collectedEdges.push(...toolEdges);

    if (sceneMode === 'g41-rule') {
      const sideSign = isFrontTurret ? -1 : 1;
      toolGroup.scale.set(1, isInner ? -sideSign : sideSign, 1);
      const radialOffset = isInner ? (negativeR ? 0.56 : 0.28) : negativeR ? 0.26 : 0.56;
      toolGroup.position.set(0.32, radialOffset * sideSign, 0);

      const feedArrow = createAxisArrow(new THREE.Vector3(-1, 0, 0), 1.48, 0x06b6d4, 0.03);
      feedArrow.position.set(0.72, (isInner ? 0.36 : 0.66) * sideSign, 0.42);
      assembly.add(feedArrow);

      const sidePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.65, 0.46),
        new THREE.MeshBasicMaterial({
          color: negativeR ? 0xef4444 : 0x16a34a,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
        })
      );
      sidePlane.position.set(
        0,
        (isInner ? (negativeR ? 0.6 : 0.16) : negativeR ? 0.28 : 0.86) * sideSign,
        0
      );
      assembly.add(sidePlane);
    }
    assembly.add(toolGroup);
    toolGroupRef.current = toolGroup;

    // Exact active cutting contact bead + imaginary tip P bead + live green/red toolpath line
    const spark = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x16a34a })
    );
    spark.visible = sceneMode !== 'g41-rule';
    assembly.add(spark);
    sparkMeshRef.current = spark;

    const pointP = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x0284c7 })
    );
    pointP.visible = sceneMode !== 'g41-rule';
    assembly.add(pointP);
    pointPMeshRef.current = pointP;

    const toolpathLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)]),
      new THREE.LineBasicMaterial({ color: 0x16a34a })
    );
    toolpathLine.visible = sceneMode !== 'g41-rule';
    assembly.add(toolpathLine);
    toolpathLineRef.current = toolpathLine;

    // 4. 3D MACHINE AXES (+X upward, +Z left for Sowin / right for Classic)
    const axesGroup = new THREE.Group();
    axesGroup.position.set(isSwiss ? 0.62 : -0.62, -0.92, 0.86);
    axesGroup.add(
      createAxisArrow(new THREE.Vector3(0, 1, 0), 0.72, 0x16a34a, 0.02),
      createAxisArrow(new THREE.Vector3(isSwiss ? -1 : 1, 0, 0), 0.84, 0x009cb8, 0.02)
    );
    scene.add(axesGroup);

    edgeLinesRef.current = collectedEdges;
    collectedEdges.forEach((l) => {
      l.visible = isLight;
    });

    // Apply initial tool & stock position
    syncCutVisuals(progressRef.current);

    // Software WebGL clean flush
    const gl = renderer.getContext();
    const afterDraw = () => {
      if (!isSoft) return;
      if (gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        if (sync) {
          gl.clientWaitSync(sync, 0, 0);
          gl.deleteSync(sync);
        }
      } else {
        gl.finish();
      }
    };

    let rafPending = false;
    const renderNow = () => {
      rafPending = false;
      controls.update();
      renderer.render(scene, camera);
      afterDraw();
    };
    const requestRender = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(renderNow);
    };
    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    applyCameraPreset(activePreset);
    renderNow();

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 40 || rect.height < 40) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
      requestRender();
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      brushedBump.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      sceneRef.current = null;
      requestRenderRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;
      toolGroupRef.current = null;
      stockMeshRef.current = null;
      sparkMeshRef.current = null;
      pointPMeshRef.current = null;
      toolpathLineRef.current = null;
      g40RidgeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSwiss, sceneMode, orientationMode, isInner, isFrontTurret, negativeR, isConeScene, profileMode, angleDeg, noseR3D]);

  const presets: { id: CameraPresetId; label: string; isTarget?: boolean }[] =
    sceneMode === 'g41-rule'
      ? [
          { id: 'alongFeed', label: 'Вдоль' },
          { id: 'iso', label: '3D' },
          { id: 'zx', label: 'ZX' },
          { id: 'yz', label: 'YZ' },
        ]
      : [
          { id: 'iso', label: '3D' },
          { id: 'xz', label: 'XZ' },
          { id: 'zx', label: 'ZX' },
          { id: 'yz', label: 'YZ' },
          { id: 'closeup', label: 'Вид', isTarget: true },
        ];

  if (webglError) {
    return (
      <div className="drafting-paper rounded-xl border border-[#9d9585] p-6 text-center text-xs text-[#4e4d46]">
        WebGL недоступен — используйте 2D-чертёж ниже.
      </div>
    );
  }

  return (
    <div
      data-testid="lathe-3d-viewport"
      data-theme3d={theme3D}
      className={`rounded-xl overflow-hidden border transition-colors ${
        isLight ? 'border-[#8f8778] bg-[#faf6ec]' : 'border-[#2b3545] bg-[#101620]'
      }`}
    >
      {/* Top 1-to-1 826 Camera View Bar: 3D | XZ | ZX | YZ | Вид + Light/Dark + Orbit Lock */}
      <div
        className={`flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 border-b ${
          isLight ? 'border-[#c5bcac] bg-[#efe9dc]' : 'border-[#263042] bg-[#0b1018]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {onSwitchTo2D && (
            <button
              type="button"
              onClick={onSwitchTo2D}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                isLight
                  ? 'border-[#9f9684] bg-[#f8f4ea] text-[#3c3b36] hover:bg-[#e7dfd0]'
                  : 'border-slate-700 bg-[#161e2c] text-slate-200 hover:bg-slate-800'
              }`}
            >
              <BlueprintSheetIconSvg className="w-3.5 h-3.5" />
              Чертёж 2D
            </button>
          )}
          <div
            className={`inline-flex items-center rounded-lg border divide-x overflow-hidden ${
              isLight
                ? 'border-[#9f9684] bg-[#f8f4ea] divide-[#c5bcac]'
                : 'border-slate-700 bg-[#161e2c] divide-slate-700'
            }`}
          >
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyCameraPreset(p.id)}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activePreset === p.id
                    ? 'bg-[#baf3fc] text-[#094754]'
                    : isLight
                    ? 'text-[#46453e] hover:bg-[#e7dfd0]'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {p.isTarget ? <TargetIconSvg className="w-3.5 h-3.5" /> : <CubeIconSvg className="w-3.5 h-3.5" />}
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live 1-Click Switch: Вариант 1 (Чертёж 3D) vs Вариант 2 (Тёмный 3D) */}
        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Стиль фона 3D-сцены"
            className={`inline-flex rounded-lg p-0.5 border ${
              isLight ? 'bg-[#faf7f0] border-[#b5ad9d]' : 'bg-[#161e2c] border-slate-700'
            }`}
          >
            <button
              type="button"
              onClick={() => onChangeTheme3D('drafting')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                isLight
                  ? 'bg-[#baf3fc] text-[#094754]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sun className="w-3 h-3" /> Вар. 1: Чертёж
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme3D('dark')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                !isLight
                  ? 'bg-[#0ea5c6] text-slate-950'
                  : 'text-[#5b584f] hover:text-[#1f211d]'
              }`}
            >
              <Moon className="w-3 h-3" /> Вар. 2: Тёмный
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOrbitUnlocked((v) => !v)}
            aria-pressed={orbitUnlocked}
            aria-label={orbitUnlocked ? 'Заблокировать 3D сцену' : 'Разблокировать 3D сцену для вращения и зума'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              orbitUnlocked
                ? 'bg-[#dcfce7] text-[#14532d] border-[#16a34a]'
                : isLight
                ? 'bg-[#faf7f0] text-[#3c3b36] border-[#9f9684] hover:bg-[#ebe4d4]'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
            }`}
            title={
              orbitUnlocked
                ? '1 палец — вращать, 2 пальца / колесо — зум. Нажмите, чтобы заблокировать'
                : 'Разблокировать вращение 1 пальцем и зум 2 пальцами'
            }
          >
            {orbitUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
            <span>{orbitUnlocked ? '3D ВКЛ' : '3D'}</span>
          </button>
        </div>
      </div>

      {/* 3D Canvas Container */}
      <div className="relative">
        <div
          ref={containerRef}
          data-testid="lathe-3d-canvas"
          data-unlocked={orbitUnlocked ? 'true' : 'false'}
          className={`w-full h-[250px] sm:h-[295px] relative select-none ${
            orbitUnlocked ? 'cursor-grab active:cursor-grabbing touch-none' : 'touch-pan-y'
          }`}
          aria-label={`3D-симуляция точения лодочкой VBMT 35° R${effRadiusMm.toFixed(2)} (${ctx.machine.shortName})`}
        />
        {/* Clean corner spec tag */}
        <div
          className={`pointer-events-none absolute top-2 left-2.5 px-2 py-1 rounded-md border font-mono text-[10px] font-bold ${
            isLight
              ? 'bg-[#faf7f0]/95 border-[#9f9684] text-[#1f211d]'
              : 'bg-[#0d131d]/92 border-slate-700 text-slate-200'
          }`}
        >
          VBMT 35° · R{effRadiusMm.toFixed(2)} · SVJBR (93°)
        </div>
        {orbitUnlocked && (
          <div className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-[#dcfce7]/95 border border-[#16a34a] text-[10px] font-mono font-bold text-[#14532d]">
            1 палец — вращать · 2 / колесо — зум
          </div>
        )}
      </div>

      {/* Built-in Live Stock-Removal Playback Bar (like 826 bottom bar!) */}
      {supportsCuttingMotion && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 border-t ${
            isLight ? 'border-[#cbc3b4] bg-[#f1ece0]' : 'border-[#263042] bg-[#0b1018]'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlaySafe}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00b4d2] hover:bg-[#009cb8] text-[#052c35] font-bold text-xs cursor-pointer transition-colors"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Пауза' : 'Проточить'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (playing) togglePlaySafe();
                setProgressSafe(0);
              }}
              aria-label="Сбросить проход"
              className={`p-1.5 rounded-lg border cursor-pointer ${
                isLight
                  ? 'bg-[#faf7f0] border-[#b5ad9d] text-[#4e4d46] hover:text-[#1f211d]'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSpeed((s) => (s === 0.5 ? 1 : s === 1 ? 2 : 0.5))}
              className={`px-2 py-1 rounded-lg border font-mono text-[11px] font-bold cursor-pointer tabular-nums ${
                isLight
                  ? 'bg-[#faf7f0] border-[#b5ad9d] text-[#1f211d]'
                  : 'bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              ×{speed.toFixed(1)}
            </button>
          </div>

          <input
            type="range"
            aria-label="Позиция прохода резца"
            min={0}
            max={1}
            step={0.01}
            value={progress}
            onChange={(e) => {
              if (playing) togglePlaySafe();
              setProgressSafe(Number(e.target.value));
            }}
            className="flex-1 min-w-[100px] accent-[#00a8c6] cursor-pointer"
          />

          <span
            className={`font-mono text-[10.5px] tabular-nums whitespace-nowrap ${
              isLight ? 'text-[#5b584f]' : 'text-slate-400'
            }`}
          >
            +X ▲ · {isSwiss ? '+Z ◄ (люнет)' : '+Z ► (патрон)'}
          </span>
        </div>
      )}
    </div>
  );
}

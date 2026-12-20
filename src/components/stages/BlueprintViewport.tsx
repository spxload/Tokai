import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Lock, LockOpen, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { BlueprintSheetIconSvg, CubeIconSvg } from './DraftingPatterns';

interface BlueprintViewportProps {
  /** Active view tab (2D or 3D) */
  viewTab?: 'cad' | '3d';
  onChangeViewTab?: (tab: 'cad' | '3d') => void;
  /** Hide 3D switcher for pure 2D CAD drafting stages */
  hide3dTab?: boolean;
  /** Optional extra compact controls centered/right in top toolbar */
  topExtra?: ReactNode;
  /** Docked slim playback / scrubber footer rendered directly at the bottom rim of the blueprint */
  bottomBar?: ReactNode;
  /** The 2D SVG blueprint content */
  children: ReactNode;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

/**
 * Unified 826 Drafting Blueprint Frame with Natural Lock-First Touch Gestures (identical to 3D!):
 *  - Locked by default (`🔒 Чертёж`): page scrolls freely (`touch-action: pan-y`).
 *  - Unlocked (`🔓 Чертёж`): ONE intuitive gesture mode (no extra sub-mode toggle!):
 *      • 1 finger / mouse drag -> PAN / move the blueprint
 *      • 2 fingers pinch -> ZOOM IN / OUT (`100% ↔ 350%`) + midpoint pan
 *      • Mouse wheel / trackpad pinch -> ZOOM IN / OUT
 *      • Double-tap / double-click -> quick toggle `100% ↔ 220%`
 */
export function BlueprintViewport({
  viewTab = 'cad',
  onChangeViewTab,
  hide3dTab = false,
  topExtra,
  bottomBar,
  children,
}: BlueprintViewportProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startMidX: number;
    startMidY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    startDist: 1,
    startZoom: 1,
    startMidX: 0,
    startMidY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const clampPan = (nx: number, ny: number, z: number) => {
    // Allow generous panning when zoomed, plus subtle inspection shift even near 100%
    const limitX = Math.max(40, (z - 1) * 280);
    const limitY = Math.max(24, (z - 1) * 185);
    return {
      x: Math.max(-limitX, Math.min(limitX, nx)),
      y: Math.max(-limitY, Math.min(limitY, ny)),
    };
  };

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));
    setZoom(clamped);
    if (clamped <= 1.01) {
      setPan({ x: 0, y: 0 });
    } else {
      setPan((prev) => clampPan(prev.x, prev.y, clamped));
    }
    return clamped;
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Non-passive native wheel listener so wheel-zoom prevents page scroll with zero passive-listener console errors
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !unlocked) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      applyZoom(zoomRef.current + (e.deltaY < 0 ? 0.2 : -0.2));
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!unlocked) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsInteracting(true);

    if (pointersRef.current.size === 2) {
      // 2 fingers -> pinch zoom + midpoint pan
      panDragRef.current.active = false;
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      pinchRef.current = {
        active: true,
        startDist: dist,
        startZoom: zoom,
        startMidX: (pts[0].x + pts[1].x) / 2,
        startMidY: (pts[0].y + pts[1].y) / 2,
        origPanX: pan.x,
        origPanY: pan.y,
      };
    } else if (pointersRef.current.size === 1) {
      // 1 finger / mouse drag -> pan / move
      pinchRef.current.active = false;
      panDragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!unlocked || !pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinchRef.current.active && pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const nextZ = applyZoom(pinchRef.current.startZoom * (dist / pinchRef.current.startDist));
      setPan(
        clampPan(
          pinchRef.current.origPanX + (midX - pinchRef.current.startMidX),
          pinchRef.current.origPanY + (midY - pinchRef.current.startMidY),
          nextZ
        )
      );
      return;
    }

    if (panDragRef.current.active) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      setPan(clampPan(panDragRef.current.origPanX + dx, panDragRef.current.origPanY + dy, zoom));
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current.active = false;
    }
    if (pointersRef.current.size === 0) {
      panDragRef.current.active = false;
      setIsInteracting(false);
    }
  };

  return (
    <div className="drafting-paper rounded-xl border border-[#6b6457] overflow-hidden flex flex-col">
      {/* DOCKED TOP TOOLBAR: View Switcher + Optional Presets + Lockable Touch Zoom/Pan */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 border-b border-[#8f8778] bg-[#ebe4d4]/58">
        {/* Left: 2D | 3D hairline segmented toggle (or clean 2D sheet label for 2D-only stages) */}
        {hide3dTab ? (
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 text-[11px] font-bold text-[#1f211d]">
            <BlueprintSheetIconSvg className="w-3.5 h-3.5 shrink-0 text-[#096c80]" />
            <span>Чертёж 2D</span>
          </div>
        ) : (
          <div className="inline-flex rounded-lg border border-[#7c7566] bg-[#faf6ec]/55 overflow-hidden divide-x divide-[#9a9282]">
            <button
              type="button"
              onClick={() => onChangeViewTab?.('cad')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                viewTab === 'cad' ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
              }`}
            >
              <BlueprintSheetIconSvg className="w-3.5 h-3.5 shrink-0" />
              Чертёж 2D
            </button>
            <button
              type="button"
              onClick={() => onChangeViewTab?.('3d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                viewTab === '3d' ? 'bg-[#a6edf7] text-[#053642]' : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
              }`}
            >
              <CubeIconSvg className="w-3.5 h-3.5 shrink-0" />
              3D
            </button>
          </div>
        )}

        {/* Center: Optional Step-specific quick presets */}
        {topExtra && <div className="flex items-center gap-1">{topExtra}</div>}

        {/* Right: Single-mode Lockable Touch Control (1 finger pan, 2 fingers pinch zoom, wheel zoom) */}
        {viewTab === 'cad' && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setUnlocked((v) => !v)}
              aria-pressed={unlocked}
              aria-label={unlocked ? 'Заблокировать чертёж' : 'Разблокировать чертёж для зума и движения'}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                unlocked
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#f8f4ea]/90 border-[#a9a08f] text-[#3c3b36] hover:bg-[#ebe4d4]'
              }`}
              title={
                unlocked
                  ? '1 палец — двигать, 2 пальца / колесо — зум. Нажмите, чтобы заблокировать'
                  : 'Разблокировать движение 1 пальцем и зум 2 пальцами'
              }
            >
              {unlocked ? <LockOpen className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>{unlocked ? 'Чертёж' : 'Чертёж'}</span>
              <span className="font-mono text-[10px] opacity-80 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
            </button>

            {unlocked && (
              <div className="inline-flex items-center rounded-lg border border-[#a9a08f] bg-[#f8f4ea]/95 overflow-hidden divide-x divide-[#c5bcac]">
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.35)}
                  disabled={zoom <= MIN_ZOOM + 0.01}
                  aria-label="Уменьшить масштаб чертежа"
                  className="px-1.5 py-1 text-[#1c1e1a] hover:bg-[#ebe4d4] disabled:opacity-35 cursor-pointer disabled:cursor-default"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.35)}
                  disabled={zoom >= MAX_ZOOM - 0.01}
                  aria-label="Увеличить масштаб чертежа"
                  className="px-1.5 py-1 text-[#1c1e1a] hover:bg-[#ebe4d4] disabled:opacity-35 cursor-pointer disabled:cursor-default"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                {(zoom > 1.01 || Math.abs(pan.x) > 1 || Math.abs(pan.y) > 1) && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Сбросить масштаб чертежа"
                    className="px-1.5 py-1 text-[#096c80] hover:bg-[#ebe4d4] cursor-pointer"
                    title="Сбросить вид (100%)"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {!unlocked && (zoom > 1.01 || Math.abs(pan.x) > 1 || Math.abs(pan.y) > 1) && (
              <button
                type="button"
                onClick={handleReset}
                aria-label="Сбросить масштаб чертежа"
                className="p-1 rounded-lg border border-[#a9a08f] bg-[#f8f4ea]/90 text-[#096c80] hover:bg-[#ebe4d4] cursor-pointer"
                title="Сбросить вид (100%)"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* MAIN ZOOMABLE / PANNABLE BLUEPRINT CANVAS */}
      <div
        ref={canvasRef}
        data-testid="blueprint-canvas"
        data-unlocked={unlocked ? 'true' : 'false'}
        data-zoom={Math.round(zoom * 100)}
        data-pan-x={Math.round(pan.x)}
        className={`relative overflow-hidden p-1.5 sm:p-2 select-none ${
          unlocked ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{ touchAction: unlocked ? 'none' : 'pan-y' }}
        onDoubleClick={() => {
          if (!unlocked) return;
          if (zoom > 1.2) handleReset();
          else applyZoom(2.1);
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        <div
          style={{
            transform: `translate3d(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isInteracting ? 'none' : 'transform 140ms ease-out',
          }}
        >
          {children}
        </div>

        {/* Crisp corner gesture hint ONLY while unlocked */}
        {unlocked && (
          <div className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-[#dcfce7]/95 border border-[#16a34a] text-[10px] font-mono font-bold text-[#14532d]">
            1 палец — двигать · 2 / колесо — зум · {Math.round(zoom * 100)}%
          </div>
        )}
      </div>

      {/* DOCKED SLIM BOTTOM PLAYBACK BAR */}
      {bottomBar && (
        <div className="px-2.5 py-2 border-t border-[#8f8778] bg-[#ebe4d4]/58">
          {bottomBar}
        </div>
      )}
    </div>
  );
}

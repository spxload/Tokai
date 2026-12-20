import { buildVbmt35LocalGeometry, buildVbmtSvgPath } from '../../math/vbmtGeometry';

/**
 * Authentic ISO VBMT 160402 (35° rhombic «лодочка», R0.2) seated in a tapered
 * dark-oxide SVJBR (93° entering angle) external turning toolholder.
 *
 * Driven directly by `vbmtGeometry.ts` (shared 1-to-1 with Three.js 3D!) so:
 *  - Active nose arc has EXACT mathematical radius `r` centered at `(cx, cy)`
 *  - Front flank is strictly tangent at 93° (3° clearance off vertical face)
 *  - Back flank is strictly tangent at 52° clearance off horizontal cylinder (35° rhombus)
 *  - Optional `showTangentLines` draws the two perpendicular touch-off lines (Z0 & Ø)
 *    intersecting at imaginary tip P = (cx - r, cy + r) with a crisp right-angle square ∟!
 */
interface CadInsertSvgProps {
  /** Nose radius circle center (O) in SVG coordinates */
  cx: number;
  cy: number;
  /** Visual radius R of the rounded nose arc in SVG px */
  r: number;
  /** Horizontal orientation: +1 = holder extends right-up, -1 = extends left-up */
  dirX?: 1 | -1;
  /** Vertical orientation: -1 = outer turning from above (+X), +1 = inner boring from below */
  dirY?: 1 | -1;
  /** Highlight gouge / collision error in crimson */
  danger?: boolean;
  /** Hide outer SVJBR shank for ultra-compact mini thumbnails */
  compact?: boolean;
  /** Show crosshair at nose center O */
  showCenter?: boolean;
  /** Draw the two perpendicular tangent lines (Z0 & Ø) intersecting at imaginary tip P with ∟ marker */
  showTangentLines?: boolean;
  /** Extra length of tangent extension lines (px) */
  tangentLineExtend?: number;
  /** Opacity override */
  opacity?: number;
}

export function CadInsertSvg({
  cx,
  cy,
  r,
  dirX = 1,
  dirY = -1,
  danger = false,
  compact = false,
  showCenter = true,
  showTangentLines = false,
  tangentLineExtend = 18,
  opacity = 1,
}: CadInsertSvgProps) {
  const geom = buildVbmt35LocalGeometry(r, compact);
  const sx = dirX;
  const sy = dirY === -1 ? 1 : -1;

  const mapPt = (p: { x: number; y: number }) => ({
    x: cx + sx * p.x,
    y: cy + sy * p.y,
  });
  const toPoly = (pts: { x: number; y: number }[]) =>
    pts.map((p) => {
      const m = mapPt(p);
      return `${m.x.toFixed(1)},${m.y.toFixed(1)}`;
    }).join(' ');

  const insertPathD = buildVbmtSvgPath(geom, cx, cy, dirX, dirY);
  const screw = mapPt(geom.screwCenter);
  const screwR = Math.max(2.6, Math.min(geom.screwRadius, 7.2));

  const fillGold = danger ? '#ef4444' : '#f2c12e';
  const fillGoldDark = danger ? '#b91c1c' : '#c99310';
  const inkStroke = danger ? '#7f1d1d' : '#3d2904';

  // Exact tangent lines for imaginary tip P
  const pPt = mapPt(geom.pointP);
  const touchFace = mapPt(geom.touchFace);
  const touchDiam = mapPt(geom.touchDiam);
  const sq = Math.max(4, Math.min(r * 0.42, 7.5));

  // 6-lobe Torx star socket points inside screw
  const torxPts = Array.from({ length: 12 }, (_, idx) => {
    const a = (idx * Math.PI) / 6;
    const rad = idx % 2 === 0 ? screwR * 0.56 : screwR * 0.34;
    return `${(screw.x + rad * Math.cos(a)).toFixed(1)},${(screw.y + rad * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

  return (
    <g opacity={opacity}>
      {/* 1. AUTHENTIC SVJBR 93° DARK-OXIDE STEEL HOLDER */}
      {!compact && (
        <g>
          <polygon
            points={toPoly(geom.holderContour)}
            fill="#464d57"
            stroke="#1c1e1a"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Beveled V-pocket seat ridge */}
          <polyline
            points={toPoly(geom.holderPocketSeam)}
            fill="none"
            stroke="#242930"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Subtle machined chamfer highlight along upper shank */}
          <line
            x1={mapPt(geom.holderContour[1]).x}
            y1={mapPt(geom.holderContour[1]).y}
            x2={mapPt(geom.holderContour[2]).x}
            y2={mapPt(geom.holderContour[2]).y}
            stroke="#8a93a0"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
        </g>
      )}

      {/* 2. EXACT SINGLE-PATH ISO VBMT 35° CARBIDE INSERT (C1 TANGENT NOSE ARC = EXACT HITBOX!) */}
      <path
        d={insertPathD}
        fill={fillGold}
        stroke={inkStroke}
        strokeWidth="1.45"
        strokeLinejoin="round"
      />

      {/* 3. RECESSED CHIPBREAKER TERRACE */}
      {!compact && (
        <polygon
          points={toPoly(geom.chipbreakerContour)}
          fill={fillGoldDark}
          fillOpacity="0.46"
          stroke="#fef08a"
          strokeOpacity="0.58"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      )}

      {/* 4. COUNTERSUNK BLACK TORX CLAMPING SCREW */}
      {!compact && (
        <g>
          <circle cx={screw.x} cy={screw.y} r={screwR} fill="#252930" stroke="#111317" strokeWidth="1.05" />
          <circle cx={screw.x} cy={screw.y} r={screwR * 0.72} fill="#181b20" stroke="#525b68" strokeWidth="0.6" />
          <polygon points={torxPts} fill="#090b0e" />
        </g>
      )}

      {/* 5. EXACT PERPENDICULAR TANGENT LINES INTERSECTING AT IMAGINARY TIP P (Z0 & Ø) */}
      {showTangentLines && (
        <g>
          {/* Vertical face tangent line (x = px) touching nose arc at touchFace */}
          <line
            x1={pPt.x}
            y1={touchFace.y - sy * tangentLineExtend}
            x2={pPt.x}
            y2={pPt.y + sy * (tangentLineExtend * 0.55)}
            stroke="#0284c7"
            strokeWidth="1.15"
            strokeDasharray="3.5 2.5"
          />
          {/* Horizontal diameter tangent line (y = py) touching nose arc at touchDiam */}
          <line
            x1={pPt.x - sx * (tangentLineExtend * 0.55)}
            y1={pPt.y}
            x2={touchDiam.x + sx * tangentLineExtend}
            y2={pPt.y}
            stroke="#0284c7"
            strokeWidth="1.15"
            strokeDasharray="3.5 2.5"
          />
          {/* Right-angle square marker ∟ at intersection P */}
          <polyline
            points={`${(pPt.x + sx * sq).toFixed(1)},${pPt.y.toFixed(1)} ${(pPt.x + sx * sq).toFixed(1)},${(pPt.y - sy * sq).toFixed(1)} ${pPt.x.toFixed(1)},${(pPt.y - sy * sq).toFixed(1)}`}
            fill="none"
            stroke="#0284c7"
            strokeWidth="1"
          />
          {/* Subtle hollow tangent touch dots on the nose arc (Z0 face & Ø diameter) */}
          <circle cx={touchFace.x} cy={touchFace.y} r="2.2" fill="#faf6ec" stroke="#0284c7" strokeWidth="1.1" />
          <circle cx={touchDiam.x} cy={touchDiam.y} r="2.2" fill="#faf6ec" stroke="#0284c7" strokeWidth="1.1" />
        </g>
      )}

      {/* 6. EXACT NOSE CENTER O CROSSHAIR */}
      {showCenter && (
        <g>
          <line x1={cx - 3.2} y1={cy} x2={cx + 3.2} y2={cy} stroke="#1c1e1a" strokeWidth="1.1" />
          <line x1={cx} y1={cy - 3.2} x2={cx} y2={cy + 3.2} stroke="#1c1e1a" strokeWidth="1.1" />
          <circle cx={cx} cy={cy} r="1.8" fill="#1c1e1a" stroke="#ffffff" strokeWidth="0.7" />
        </g>
      )}
    </g>
  );
}

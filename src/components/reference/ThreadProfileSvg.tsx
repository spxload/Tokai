import type { MetricThreadCalcResult } from '../../math/threadStandards';

export type ProfileDrawingKind = 'metric60' | 'whitworth55' | 'trapezoid30';

interface MetricProps {
  kind: 'metric60';
  calc: MetricThreadCalcResult;
  roundedRoot: boolean;
}

interface WhitworthProps {
  kind: 'whitworth55';
  title: string;
  tpi: number;
  P: number;
  H: number;
  h: number;
  r: number;
  dMajor: number;
  dPitch: number;
  dMinor: number;
}

interface TrapezoidProps {
  kind: 'trapezoid30';
  title: string;
  P: number;
  ac: number;
  H1: number;
  h3: number;
  d: number;
  d2: number;
  d3: number;
  D1: number;
  D4: number;
}

export type ThreadProfileSvgProps = MetricProps | WhitworthProps | TrapezoidProps;

function fmt(n: number): string {
  return n.toFixed(3);
}

export function ThreadProfileSvg(props: ThreadProfileSvgProps) {
  if (props.kind === 'whitworth55') {
    return <WhitworthProfileSvg {...props} />;
  }
  if (props.kind === 'trapezoid30') {
    return <TrapezoidProfileSvg {...props} />;
  }
  return <MetricProfileSvg calc={props.calc} roundedRoot={props.roundedRoot} />;
}

function MetricProfileSvg({
  calc,
  roundedRoot,
}: {
  calc: MetricThreadCalcResult;
  roundedRoot: boolean;
}) {
  // Coordinate system: 2 full pitches across x = 130..530 (P_px = 200)
  // H_px = 173.2 (exact 60 deg: sqrt(3)/2 * 200)
  const Ppx = 200;
  const Hpx = 173.2;
  const yTriTop = 64;                      // sharp triangle apex (top)
  const yTriBot = yTriTop + Hpx;           // 237.2 (sharp triangle apex bottom)
  const yMajor = yTriTop + Hpx / 8;        // 85.65 (d = D, crest of bolt / H/8 from top)
  const yPitch = yTriTop + Hpx * 0.5;      // 150.6 (d2 = D2, pitch line)
  const yMinorD1 = yTriBot - Hpx / 4;      // 193.9 (D1 = d1, minor of nut / flat bolt root)
  const yMinorD3 = yTriBot - Hpx / 6;      // 208.33 (d3, rounded bolt root bottom)
  const yBoltBase = 286;
  const yNutTop = 26;
  const yAxis = 334;

  // Bolt & nut x-vertices for 2 periods starting at x0 = 130
  const x0 = 130;
  const xCrestHalf = Ppx / 16; // H/8 truncation gives flat crest width P/8 (half = P/16 = 12.5)
  const xFlatRootHalf = Ppx / 8; // H/4 truncation gives flat width P/4 (half = P/8 = 25)
  const xRoundHalf = Ppx / 12; // Tangent zone for R = H/6

  // Build bolt profile path across x = 95 .. 565
  const boltPath = (() => {
    const segs: string[] = [`M 95 ${yBoltBase}`, `L 95 ${yMinorD1}`];
    for (let k = 0; k < 2; k++) {
      const xc = x0 + 100 + k * Ppx; // crest center: 230, 430
      const xv = x0 + k * Ppx;       // valley center: 130, 330
      // Valley around xv
      if (k === 0) {
        if (roundedRoot) {
          segs.push(`L ${xv - xRoundHalf} ${yMinorD1}`);
          segs.push(`Q ${xv} ${yMinorD3 + 12} ${xv + xRoundHalf} ${yMinorD1}`);
        } else {
          segs.push(`L ${xv + xFlatRootHalf} ${yMinorD1}`);
        }
      }
      // Left flank up to crest
      segs.push(`L ${xc - xCrestHalf} ${yMajor}`);
      // Flat crest (P/8)
      segs.push(`L ${xc + xCrestHalf} ${yMajor}`);
      // Right flank down into next valley
      const xvNext = xv + Ppx;
      if (roundedRoot) {
        segs.push(`L ${xvNext - xRoundHalf} ${yMinorD1}`);
        segs.push(`Q ${xvNext} ${yMinorD3 + 12} ${xvNext + xRoundHalf} ${yMinorD1}`);
      } else {
        segs.push(`L ${xvNext - xFlatRootHalf} ${yMinorD1}`);
        segs.push(`L ${xvNext + xFlatRootHalf} ${yMinorD1}`);
      }
    }
    segs.push(`L 565 ${yMinorD1}`, `L 565 ${yBoltBase}`, 'Z');
    return segs.join(' ');
  })();

  // Build nut profile (slight visual clearance gap above bolt flanks so mating is crystal clear)
  const gap = 4.5;
  const nutPath = (() => {
    const segs: string[] = [`M 95 ${yNutTop}`, `L 565 ${yNutTop}`, `L 565 ${yMinorD1 - gap}`];
    for (let k = 1; k >= 0; k--) {
      const xc = x0 + 100 + k * Ppx;
      const xvNext = x0 + (k + 1) * Ppx;
      // Nut crest (downward into bolt valley, flat width P/4)
      segs.push(`L ${xvNext + xFlatRootHalf - 2} ${yMinorD1 - gap}`);
      segs.push(`L ${xvNext - xFlatRootHalf + 2} ${yMinorD1 - gap}`);
      // Nut flank up to nut root (above bolt crest)
      segs.push(`L ${xc + xCrestHalf + 2} ${yMajor - gap - 5}`);
      segs.push(`L ${xc - xCrestHalf - 2} ${yMajor - gap - 5}`);
    }
    segs.push(`L ${x0 + xFlatRootHalf - 2} ${yMinorD1 - gap}`, `L 95 ${yMinorD1 - gap}`, 'Z');
    return segs.join(' ');
  })();

  // Tolerance zone mini-chart scaling (right panel x = 615..835)
  const esNeg = Math.abs(calc.extPitch.devUm);
  const eiPos = Math.abs(calc.intPitch.devUm);
  const maxSpan = Math.max(120, esNeg + calc.extPitch.tolUm + eiPos + calc.intPitch.tolUm + 40);
  const pxPerUm = 128 / maxSpan;
  const yZero = 178;
  const intH = Math.max(14, calc.intPitch.tolUm * pxPerUm);
  const intY = yZero - eiPos * pxPerUm - intH;
  const extH = Math.max(14, calc.extPitch.tolUm * pxPerUm);
  const extY = yZero + esNeg * pxPerUm;

  return (
    <svg
      viewBox="0 0 860 368"
      className="w-full h-auto block select-none"
      role="img"
      aria-label={`Чертёж профиля метрической резьбы ${calc.designation} ${roundedRoot ? 'с закруглением впадины' : 'без закругления'}`}
    >
      <defs>
        <pattern id="threadBoltHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#6d675b" strokeWidth="1.2" opacity="0.48" />
        </pattern>
        <pattern id="threadNutHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#0b6b7e" strokeWidth="1.15" opacity="0.34" />
        </pattern>
        <marker id="arrDark" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#1e1d19" />
        </marker>
        <marker id="arrCyan" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 7 4 L 0 7 z" fill="#007a90" />
        </marker>
      </defs>

      {/* Nut body (internal thread) */}
      <path d={nutPath} fill="#d7eff4" fillOpacity="0.45" />
      <path d={nutPath} fill="url(#threadNutHatch)" stroke="#0b6b7e" strokeWidth="1.5" strokeLinejoin="round" />

      {/* Bolt body (external thread) */}
      <path d={boltPath} fill="#d6d0c2" fillOpacity="0.6" />
      <path d={boltPath} fill="url(#threadBoltHatch)" stroke="#1e1d19" strokeWidth="1.8" strokeLinejoin="round" />

      {/* Fundamental 60° triangle dashed construction on tooth #1 */}
      <polygon
        points={`230,${yTriTop} 330,${yTriBot} 130,${yTriBot}`}
        fill="none"
        stroke="#8a5a18"
        strokeWidth="1.1"
        strokeDasharray="5 4"
      />
      {/* 60° angle arc */}
      <path d="M 213 94 A 34 34 0 0 0 247 94" fill="none" stroke="#8a5a18" strokeWidth="1.3" />
      <text x="230" y="114" textAnchor="middle" className="font-mono text-[12px] font-bold" fill="#8a5a18">
        60°
      </text>

      {/* Horizontal reference lines (d, d2, d1, d3, axis) */}
      <line x1="60" y1={yMajor} x2="585" y2={yMajor} stroke="#1e1d19" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.55" />
      <line x1="48" y1={yPitch} x2="588" y2={yPitch} stroke="#b91c1c" strokeWidth="1.25" strokeDasharray="12 4 2 4" />
      <line x1="60" y1={yMinorD1} x2="585" y2={yMinorD1} stroke="#007a90" strokeWidth="0.95" strokeDasharray="4 3" opacity="0.7" />
      {roundedRoot && (
        <line x1="295" y1={yMinorD3} x2="585" y2={yMinorD3} stroke="#b45309" strokeWidth="1.05" strokeDasharray="4 3" />
      )}
      <line x1="45" y1={yAxis} x2="588" y2={yAxis} stroke="#1e1d19" strokeWidth="1.1" strokeDasharray="16 5 3 5" />
      <text x="53" y={yAxis - 5} className="font-mono text-[10.5px] font-semibold" fill="#5c564a">
        Ось резьбы
      </text>

      {/* Pitch P dimension between tooth #1 and #2 */}
      <line x1="230" y1={yMajor} x2="230" y2="18" stroke="#1e1d19" strokeWidth="0.8" opacity="0.6" />
      <line x1="430" y1={yMajor} x2="430" y2="18" stroke="#1e1d19" strokeWidth="0.8" opacity="0.6" />
      <line x1="233" y1="22" x2="427" y2="22" stroke="#1e1d19" strokeWidth="1.25" markerStart="url(#arrDark)" markerEnd="url(#arrDark)" />
      <rect x="292" y="10" width="76" height="17" rx="3" fill="#f7f3e8" />
      <text x="330" y="22" textAnchor="middle" className="font-mono text-[11.5px] font-bold" fill="#1e1d19">
        P = {calc.P}
      </text>

      {/* Left vertical dimensions: d (Major), d2 (Pitch), D1/d1 (Minor) */}
      <line x1="72" y1={yMajor + 2} x2="72" y2={yAxis - 2} stroke="#1e1d19" strokeWidth="1.1" markerStart="url(#arrDark)" markerEnd="url(#arrDark)" />
      <text x="68" y="128" textAnchor="end" className="font-mono text-[11px] font-bold" fill="#1e1d19">
        d, D
      </text>
      <text x="68" y="141" textAnchor="end" className="font-mono text-[10px]" fill="#4e4d46">
        Ø{calc.d}
      </text>

      <line x1="108" y1={yPitch + 2} x2="108" y2={yAxis - 2} stroke="#b91c1c" strokeWidth="1.05" markerStart="url(#arrDark)" markerEnd="url(#arrDark)" />
      <text x="104" y="164" textAnchor="end" className="font-mono text-[10.5px] font-bold" fill="#b91c1c">
        d₂
      </text>

      {/* Right side height callout: H */}
      <line x1="582" y1={yTriTop + 2} x2="582" y2={yTriBot - 2} stroke="#8a5a18" strokeWidth="1" markerStart="url(#arrDark)" markerEnd="url(#arrDark)" />
      <rect x="551" y={yTriTop - 22} width="62" height="16" rx="3" fill="#f7f3e8" />
      <text x="582" y={yTriTop - 10} textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#8a5a18">
        H={fmt(calc.H)}
      </text>

      {/* Working height H1 or h3 highlight on tooth #2 */}
      <line x1="528" y1={yMajor + 2} x2="528" y2={(roundedRoot ? yMinorD3 : yMinorD1) - 2} stroke="#007a90" strokeWidth="1.4" markerStart="url(#arrCyan)" markerEnd="url(#arrCyan)" />
      <rect x="478" y="132" width="90" height="32" rx="4" fill="#faf6ec" stroke="#008fa8" strokeWidth="0.9" />
      <text x="523" y="145" textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#094754">
        {roundedRoot ? `h₃ = ${fmt(calc.h3Rounded)}` : `H₁ = ${fmt(calc.H1)}`}
      </text>
      <text x="523" y="158" textAnchor="middle" className="font-mono text-[9.5px]" fill="#434038">
        {roundedRoot ? `R≥${fmt(calc.rootRadiusMin)}` : 'плоский срез'}
      </text>

      {/* Root highlight callout (rounded vs flat) */}
      {roundedRoot ? (
        <g>
          <circle cx="330" cy={yMinorD3 - 10} r="10" fill="none" stroke="#d97706" strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1="338" y1={yMinorD3 - 2} x2="365" y2="258" stroke="#b45309" strokeWidth="1.1" />
          <rect x="355" y="252" width="154" height="26" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="1" />
          <text x="432" y="264" textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#78350f">
            Закругление R = H/6
          </text>
          <text x="432" y="274" textAnchor="middle" className="font-mono text-[9.5px]" fill="#92400e">
            d₃ = {fmt(calc.extMinorRounded.max)}…{fmt(calc.extMinorRounded.min)}
          </text>
        </g>
      ) : (
        <g>
          <line x1="330" y1={yMinorD1} x2="365" y2="258" stroke="#007a90" strokeWidth="1.1" />
          <rect x="355" y="252" width="166" height="26" rx="4" fill="#e0f7fb" stroke="#008fa8" strokeWidth="1" />
          <text x="438" y="264" textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#094754">
            Плоская впадина (H/4)
          </text>
          <text x="438" y="274" textAnchor="middle" className="font-mono text-[9.5px]" fill="#0b6b7e">
            d₁ = D₁ = {fmt(calc.extMinorFlat.nom)} мм
          </text>
        </g>
      )}

      {/* Top/Bottom part labels */}
      <text x="108" y="44" className="text-[11px] font-bold" fill="#094754">
        Гайка ({calc.internalClass})
      </text>
      <text x="108" y="274" className="text-[11px] font-bold" fill="#1e1d19">
        Болт ({calc.externalClass})
      </text>

      {/* Right Panel: ISO 965-1 Tolerance Zones Visual (d2 / D2) */}
      <g transform="translate(624, 18)">
        <rect x="0" y="0" width="224" height="332" rx="10" fill="#faf6ec" stroke="#8a8273" strokeWidth="1.1" />
        <text x="112" y="22" textAnchor="middle" className="text-[11.5px] font-extrabold" fill="#1e1d19">
          Поля допусков d₂ / D₂
        </text>
        <text x="112" y="37" textAnchor="middle" className="font-mono text-[10px]" fill="#5c564a">
          {calc.internalClass} / {calc.externalClass} · ISO 965-1
        </text>
        <text x="112" y="53" textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#1e1d19">
          Номинал d₂ = Ø{fmt(calc.extPitch.nom)} мм
        </text>

        {/* Zero line */}
        <line x1="22" y1={yZero} x2="210" y2={yZero} stroke="#1e1d19" strokeWidth="1.3" strokeDasharray="6 3" />
        <text x="12" y={yZero + 3.5} textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#1e1d19">
          0
        </text>

        {/* Internal nut tolerance zone (above zero line) */}
        <rect
          x="32"
          y={intY}
          width="64"
          height={intH}
          rx="3"
          fill="#baf3fc"
          stroke="#008fa8"
          strokeWidth="1.4"
        />
        <text x="64" y={intY + intH / 2 + 4} textAnchor="middle" className="font-mono text-[11px] font-extrabold" fill="#094754">
          {calc.internalClass}
        </text>
        <text x="104" y={intY + 10} className="font-mono text-[9.5px] font-bold" fill="#094754">
          TD₂ = {calc.intPitch.tolUm} мкм
        </text>
        <text x="104" y={intY + 23} className="font-mono text-[9.5px]" fill="#434038">
          EI = +{calc.intPitch.devUm} мкм
        </text>

        {/* External bolt tolerance zone (below zero line) */}
        <rect
          x="32"
          y={extY}
          width="64"
          height={extH}
          rx="3"
          fill="#fde68a"
          stroke="#b45309"
          strokeWidth="1.4"
        />
        <text x="64" y={extY + extH / 2 + 4} textAnchor="middle" className="font-mono text-[11px] font-extrabold" fill="#78350f">
          {calc.externalClass}
        </text>
        <text x="104" y={extY + 11} className="font-mono text-[9.5px] font-bold" fill="#78350f">
          Td₂ = {calc.extPitch.tolUm} мкм
        </text>
        <text x="104" y={extY + 24} className="font-mono text-[9.5px]" fill="#434038">
          es = {calc.extPitch.devUm} мкм
        </text>

        {/* Clearance summary box at bottom of tolerance panel */}
        <line x1="14" y1="274" x2="210" y2="274" stroke="#c8c0ae" strokeWidth="1" />
        <text x="112" y="293" textAnchor="middle" className="font-mono text-[10px] font-bold" fill="#1e1d19">
          Гарант. зазор: {esNeg + eiPos} мкм
        </text>
        <text x="112" y="309" textAnchor="middle" className="font-mono text-[9.5px]" fill="#5c564a">
          Макс. зазор: {esNeg + eiPos + calc.extPitch.tolUm + calc.intPitch.tolUm} мкм
        </text>
        <text x="112" y="323" textAnchor="middle" className="text-[9.5px]" fill="#0b6b7e">
          {esNeg + eiPos === 0 ? 'Без зазора (плотная посадка)' : 'Есть зазор под покрытие'}
        </text>
      </g>
    </svg>
  );
}

function WhitworthProfileSvg(props: WhitworthProps) {
  return (
    <svg viewBox="0 0 860 280" className="w-full h-auto block select-none" role="img" aria-label={`Профиль трубной резьбы 55° ${props.title}`}>
      <defs>
        <pattern id="whitHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#6d675b" strokeWidth="1.2" opacity="0.48" />
        </pattern>
      </defs>
      {/* Smooth rounded 55° Whitworth profile (bolt) */}
      <path
        d="M 80 230 L 80 170 Q 130 198 158 148 L 194 82 Q 225 46 256 82 L 292 148 Q 325 198 358 148 L 394 82 Q 425 46 456 82 L 492 148 Q 525 198 560 155 L 560 230 Z"
        fill="#d6d0c2"
        fillOpacity="0.6"
      />
      <path
        d="M 80 230 L 80 170 Q 130 198 158 148 L 194 82 Q 225 46 256 82 L 292 148 Q 325 198 358 148 L 394 82 Q 425 46 456 82 L 492 148 Q 525 198 560 155 L 560 230 Z"
        fill="url(#whitHatch)"
        stroke="#1e1d19"
        strokeWidth="1.9"
      />
      {/* 55° triangle dashed */}
      <polygon points="225,32 325,208 125,208" fill="none" stroke="#8a5a18" strokeWidth="1.1" strokeDasharray="5 4" />
      <text x="225" y="96" textAnchor="middle" className="font-mono text-[13px] font-bold" fill="#8a5a18">55°</text>
      <line x1="65" y1="120" x2="575" y2="120" stroke="#b91c1c" strokeWidth="1.2" strokeDasharray="12 4 2 4" />
      <line x1="65" y1="256" x2="575" y2="256" stroke="#1e1d19" strokeWidth="1" strokeDasharray="16 5 3 5" />

      {/* Right info box */}
      <g transform="translate(605, 22)">
        <rect x="0" y="0" width="236" height="236" rx="10" fill="#faf6ec" stroke="#8a8273" strokeWidth="1.1" />
        <text x="118" y="24" textAnchor="middle" className="text-[12px] font-extrabold" fill="#1e1d19">
          {props.title} · Профиль 55°
        </text>
        <text x="118" y="42" textAnchor="middle" className="font-mono text-[10.5px]" fill="#0b6b7e">
          ISO 228-1 · ГОСТ 6357 ({props.tpi} ниток/дюйм)
        </text>
        <g className="font-mono text-[11px]" fill="#1e1d19">
          <text x="18" y="72">P = 25.4/{props.tpi} = {fmt(props.P)} мм</text>
          <text x="18" y="94">H = 0.9605·P = {fmt(props.H)} мм</text>
          <text x="18" y="116">h = 0.6403·P = {fmt(props.h)} мм</text>
          <text x="18" y="138" fill="#b45309">r = 0.1373·P = {fmt(props.r)} мм</text>
          <line x1="16" y1="152" x2="220" y2="152" stroke="#c8c0ae" />
          <text x="18" y="174">d = D = Ø{fmt(props.dMajor)} мм</text>
          <text x="18" y="196" fill="#b91c1c">d₂ = D₂ = Ø{fmt(props.dPitch)} мм</text>
          <text x="18" y="218" fill="#094754">d₁ = D₁ = Ø{fmt(props.dMinor)} мм</text>
        </g>
      </g>
    </svg>
  );
}

function TrapezoidProfileSvg(props: TrapezoidProps) {
  return (
    <svg viewBox="0 0 860 280" className="w-full h-auto block select-none" role="img" aria-label={`Профиль трапецеидальной резьбы 30° ${props.title}`}>
      <defs>
        <pattern id="trapHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#6d675b" strokeWidth="1.2" opacity="0.48" />
        </pattern>
      </defs>
      {/* 30° trapezoidal profile */}
      <path
        d="M 80 230 L 80 184 L 154 184 L 184 74 L 266 74 L 296 184 L 354 184 L 384 74 L 466 74 L 496 184 L 560 184 L 560 230 Z"
        fill="#d6d0c2"
        fillOpacity="0.6"
      />
      <path
        d="M 80 230 L 80 184 L 154 184 L 184 74 L 266 74 L 296 184 L 354 184 L 384 74 L 466 74 L 496 184 L 560 184 L 560 230 Z"
        fill="url(#trapHatch)"
        stroke="#1e1d19"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* 30° angle reference */}
      <line x1="184" y1="74" x2="225" y2="22" stroke="#8a5a18" strokeWidth="1" strokeDasharray="4 3" />
      <line x1="266" y1="74" x2="225" y2="22" stroke="#8a5a18" strokeWidth="1" strokeDasharray="4 3" />
      <text x="225" y="62" textAnchor="middle" className="font-mono text-[12px] font-bold" fill="#8a5a18">30°</text>
      <line x1="65" y1="129" x2="575" y2="129" stroke="#b91c1c" strokeWidth="1.2" strokeDasharray="12 4 2 4" />
      <line x1="65" y1="256" x2="575" y2="256" stroke="#1e1d19" strokeWidth="1" strokeDasharray="16 5 3 5" />

      <g transform="translate(605, 22)">
        <rect x="0" y="0" width="236" height="236" rx="10" fill="#faf6ec" stroke="#8a8273" strokeWidth="1.1" />
        <text x="118" y="24" textAnchor="middle" className="text-[12px] font-extrabold" fill="#1e1d19">
          {props.title} · Профиль 30°
        </text>
        <text x="118" y="42" textAnchor="middle" className="font-mono text-[10.5px]" fill="#0b6b7e">
          ISO 2901 · ГОСТ 24737 (зазор ac={props.ac})
        </text>
        <g className="font-mono text-[11px]" fill="#1e1d19">
          <text x="18" y="72">H₁ = 0.5·P = {fmt(props.H1)} мм</text>
          <text x="18" y="94">h₃ = 0.5·P + ac = {fmt(props.h3)} мм</text>
          <line x1="16" y1="108" x2="220" y2="108" stroke="#c8c0ae" />
          <text x="18" y="130">d (болт) = Ø{fmt(props.d)} мм</text>
          <text x="18" y="152" fill="#b91c1c">d₂ = D₂ = Ø{fmt(props.d2)} мм</text>
          <text x="18" y="174" fill="#b45309">d₃ (болт дно) = Ø{fmt(props.d3)} мм</text>
          <text x="18" y="196" fill="#094754">D₁ (отв. гайки) = Ø{fmt(props.D1)} мм</text>
          <text x="18" y="218">D₄ (гайка дно) = Ø{fmt(props.D4)} мм</text>
        </g>
      </g>
    </svg>
  );
}

import type { ResolvedContext } from '../../types/cnc';
import type { ExampleVisualId } from '../../data/lessonEngine/types';
import { CadInsertSvg } from '../stages/CadInsertSvg';
import { DraftingSvgDefs } from '../stages/DraftingPatterns';

interface Props {
  visualId: ExampleVisualId;
  ctx: ResolvedContext;
}

export function ExampleVisualSvg({ visualId, ctx }: Props) {
  const m = ctx.machine;
  const d = m.demo;
  const r = m.defaultNoseRadiusMm;
  const comp = m.outerContourComp;
  const opp = d.oppositeComp;
  const tip = m.primaryTipNumber;

  return (
    <div className="drafting-paper rounded-xl border border-[#b5ad9d] p-2 flex items-center justify-center">
      <svg viewBox="0 0 240 132" className="w-full h-auto max-h-36 block" role="img" aria-label="Чертёж ситуации на детали">
        <DraftingSvgDefs prefix={`ex-${visualId}`} />
        {visualId === 'tip-g40-ok' && (
          <>
            <rect x="18" y="72" width="112" height="44" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <rect x="18" y="72" width="112" height="44" fill={`url(#ex-${visualId}-hatch)`} />
            <line x1="18" y1="72" x2="130" y2="72" stroke="#16a34a" strokeWidth="2.8" />
            <CadInsertSvg cx={143} cy={59} r={13} dirX={1} dirY={-1} compact showCenter showTangentLines tangentLineExtend={16} />
            <circle cx="130" cy="72" r="3.6" fill="#16a34a" stroke="#fff" strokeWidth="1.2" />
            <text x="74" y="98" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#1f211d">Ø{d.stockDiameterMm} мм</text>
            <text x="16" y="18" textAnchor="start" fontSize="9" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">G40: прямые в 0.000 мм</text>
          </>
        )}

        {visualId === 'tip-normal' && (
          <>
            <rect x="18" y="72" width="112" height="44" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <rect x="18" y="72" width="112" height="44" fill={`url(#ex-${visualId}-hatch)`} />
            <CadInsertSvg cx={143} cy={59} r={13} dirX={1} dirY={-1} compact showCenter showTangentLines tangentLineExtend={20} />
            <line x1="130" y1="72" x2="143" y2="59" stroke="#16a34a" strokeWidth="1.8" strokeDasharray="3 2" />
            <circle cx="130" cy="72" r="3.6" fill="#0284c7" stroke="#fff" strokeWidth="1.2" />
            <text x="74" y="98" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#1f211d">Ø{d.stockDiameterMm} мм</text>
            <text x="142" y="88" fontSize="8.8" fontWeight="800" fill="#0369a1">P (в воздухе)</text>
            <text x="184" y="54" fontSize="9" fontWeight="800" fill="#4a3204" fontFamily="IBM Plex Mono, monospace">T={tip}</text>
            <text x="16" y="18" textAnchor="start" fontSize="9" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">{comp} + T={tip} → вектор P→O</text>
          </>
        )}

        {visualId === 'tip-zero-error' && (
          <>
            <rect x="18" y="72" width="112" height="44" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <rect x="18" y="72" width="112" height="44" fill={`url(#ex-${visualId}-hatch)`} />
            <CadInsertSvg cx={130} cy={72} r={13} dirX={1} dirY={-1} danger compact showCenter />
            <circle cx="130" cy="72" r="3.8" fill="#dc2626" stroke="#fff" strokeWidth="1.3" />
            <text x="74" y="98" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#1f211d">Заготовка</text>
            <text x="158" y="74" fontSize="8.8" fontWeight="800" fill="#b91c1c">Центр O в P!</text>
            <text x="158" y="87" fontSize="8.5" fill="#dc2626" fontFamily="IBM Plex Mono, monospace">Зарез R{r}</text>
            <text x="16" y="18" textAnchor="start" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">{comp} при T=0 → брак на R</text>
          </>
        )}

        {visualId === 'undercut-cyl' && (
          <>
            <rect x="20" y="78" width="200" height="38" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <rect x="20" y="78" width="200" height="38" fill={`url(#ex-${visualId}-hatch)`} />
            <line x1="20" y1="78" x2="220" y2="78" stroke="#16a34a" strokeWidth="2.4" />
            <CadInsertSvg cx={120} cy={62} r={16} dirX={-1} dirY={-1} compact showCenter />
            <circle cx="120" cy="78" r="3.8" fill="#16a34a" stroke="#fff" strokeWidth="1.3" />
            <text x="120" y="102" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#1f211d">Цилиндр 0° · Ø{d.smallDiameterMm}</text>
            <text x="120" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Прямая линия: 0.0000 мм</text>
          </>
        )}

        {visualId === 'undercut-cone' && (
          <>
            <polygon points="20,116 20,88 90,88 185,46 220,46 220,116" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <polygon points="90,88 185,46 180,36 85,78" fill={`url(#ex-${visualId}-error-hatch)`} stroke="#dc2626" strokeDasharray="3 2" />
            <CadInsertSvg cx={126} cy={52} r={14} dirX={-1} dirY={-1} compact showCenter />
            <text x="120" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">Подъём в G40: НЕДОРЕЗ</text>
          </>
        )}

        {visualId === 'undercut-overcut' && (
          <>
            <polygon points="20,116 20,48 94,48 188,88 220,88 220,116" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <polygon points="94,48 188,88 182,99 88,59" fill={`url(#ex-${visualId}-error-hatch)`} stroke="#dc2626" strokeDasharray="3 2" />
            <CadInsertSvg cx={132} cy={60} r={14} dirX={-1} dirY={-1} danger compact showCenter />
            <text x="120" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">Спуск в G40: ЗАРЕЗ внутрь!</text>
          </>
        )}

        {(visualId === 'g41-outer' || visualId === 'g41-inner' || visualId === 'g41-neg-r') && (
          <>
            <rect
              x="22"
              y={visualId === 'g41-inner' ? 28 : 74}
              width="196"
              height="38"
              rx="2"
              fill={`url(#ex-${visualId}-steel)`}
              stroke="#2a2925"
              strokeWidth="1.2"
            />
            <line
              x1="196"
              y1={visualId === 'g41-inner' ? 66 : 74}
              x2="44"
              y2={visualId === 'g41-inner' ? 66 : 74}
              stroke="#009cb8"
              strokeWidth="2.4"
            />
            <polygon
              points={visualId === 'g41-inner' ? '38,66 48,61 48,71' : '38,74 48,69 48,79'}
              fill="#009cb8"
            />
            <CadInsertSvg
              cx={120}
              cy={visualId === 'g41-inner' ? 84 : visualId === 'g41-neg-r' ? 88 : 56}
              r={13}
              dirX={1}
              dirY={visualId === 'g41-inner' ? 1 : -1}
              danger={visualId === 'g41-neg-r'}
              compact
              showCenter
            />
            <text x="120" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill={visualId === 'g41-neg-r' ? '#b91c1c' : '#146c32'} fontFamily="IBM Plex Mono, monospace">
              {visualId === 'g41-outer'
                ? `Наружный контур → ${comp}`
                : visualId === 'g41-inner'
                ? `Расточка → ${opp}`
                : `−R меняет G41↔G42 (T=0/9!)`}
            </text>
          </>
        )}

        {(visualId === 'startup-air' || visualId === 'startup-on-part' || visualId === 'startup-arc-alarm') && (
          <>
            <rect x="24" y="76" width="118" height="40" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <line x1="142" y1="30" x2="142" y2="116" stroke="#8c8577" strokeDasharray="3 3" />
            {visualId === 'startup-air' && (
              <>
                <polyline points="214,38 164,60 54,60" fill="none" stroke="#16a34a" strokeWidth="2.4" strokeDasharray="4 2" />
                <CadInsertSvg cx={164} cy={60} r={12} dirX={1} dirY={-1} compact showCenter />
                <text x="120" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Пуск В ВОЗДУХЕ до Z0</text>
              </>
            )}
            {visualId === 'startup-on-part' && (
              <>
                <polygon points="134,76 62,76 62,62" fill={`url(#ex-${visualId}-error-hatch)`} />
                <polyline points="134,76 62,60 30,60" fill="none" stroke="#dc2626" strokeWidth="2.4" />
                <CadInsertSvg cx={96} cy={68} r={12} dirX={1} dirY={-1} danger compact showCenter />
                <text x="120" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">Пуск на детали → ступенька</text>
              </>
            )}
            {visualId === 'startup-arc-alarm' && (
              <>
                <path d="M 196 36 Q 160 40 148 76" fill="none" stroke="#dc2626" strokeWidth="2.6" strokeDasharray="4 2" />
                <text x="120" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">G02/G03 + {comp} → PS0034</text>
              </>
            )}
          </>
        )}

        {(visualId === 'lookahead-crash' || visualId === 'lookahead-safe') && (
          <>
            <polygon points="16,116 16,86 116,86 198,46 224,46 224,116" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            {visualId === 'lookahead-crash' ? (
              <>
                <rect x="126" y="34" width="96" height="50" rx="6" fill="#fee2e2" fillOpacity="0.92" stroke="#dc2626" strokeDasharray="3 2" />
                <CadInsertSvg cx={122} cy={70} r={12} dirX={-1} dirY={-1} danger compact showCenter />
                <text x="120" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">M-коды скрыли конус → PS0033</text>
              </>
            ) : (
              <>
                <polyline points="26,70 112,70 192,32" fill="none" stroke="#16a34a" strokeWidth="2.4" strokeDasharray="4 2" />
                <CadInsertSvg cx={112} cy={70} r={12} dirX={-1} dirY={-1} compact showCenter />
                <text x="120" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Чистый контур — угол точный</text>
              </>
            )}
          </>
        )}

        {visualId === 'collision-groove' && (
          <>
            <polygon points="20,116 20,62 104,62 104,102 136,102 136,62 220,62 220,116" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <circle cx="120" cy="78" r="20" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 2" />
            <CadInsertSvg cx={162} cy={46} r={13} dirX={1} dirY={-1} compact showCenter />
            <text x="120" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Канавка &lt; 2R: PS0041 спасла</text>
          </>
        )}

        {visualId === 'collision-microstep' && (
          <>
            <polygon points="20,116 20,76 112,76 112,82 128,82 128,76 220,76 220,116" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <circle cx="120" cy="79" r="14" fill="none" stroke="#d97706" strokeDasharray="3 2" strokeWidth="1.6" />
            <CadInsertSvg cx={120} cy={58} r={13} dirX={1} dirY={-1} compact showCenter />
            <text x="120" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#92400e" fontFamily="IBM Plex Mono, monospace">Микрошаг 0.002 мм → PS0041</text>
          </>
        )}

        {visualId === 'collision-cnv-danger' && (
          <>
            <polygon points="20,116 20,62 104,62 104,102 136,102 136,62 220,62 220,116" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <rect x="94" y="62" width="10" height="40" fill={`url(#ex-${visualId}-error-hatch)`} />
            <rect x="136" y="62" width="10" height="40" fill={`url(#ex-${visualId}-error-hatch)`} />
            <CadInsertSvg cx={120} cy={82} r={16} dirX={1} dirY={-1} danger compact showCenter />
            <text x="120" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">CNV=1 → зарез стенки!</text>
          </>
        )}

        {visualId === 'prog-clean-air' && (
          <>
            <polygon points="22,116 22,64 106,64 168,86 168,116" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <line x1="168" y1="30" x2="168" y2="116" stroke="#8c8577" strokeDasharray="3 3" />
            <polyline points="216,42 186,74 106,50 42,50 42,30" fill="none" stroke="#16a34a" strokeWidth="2.4" strokeDasharray="4 2" />
            <CadInsertSvg cx={186} cy={74} r={10} dirX={1} dirY={-1} compact showCenter />
            <text x="120" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">{comp} до Z0, отвод X, G40</text>
          </>
        )}

        {visualId === 'prog-g40-wall' && (
          <>
            <rect x="22" y="68" width="166" height="48" fill={`url(#ex-${visualId}-steel)`} stroke="#2a2925" strokeWidth="1.2" />
            <polygon points="56,68 118,68 56,56" fill={`url(#ex-${visualId}-error-hatch)`} />
            <polyline points="174,54 118,54 56,68" fill="none" stroke="#dc2626" strokeWidth="2.4" />
            <CadInsertSvg cx={56} cy={68} r={10} dirX={1} dirY={-1} danger compact showCenter />
            <text x="120" y="16" textAnchor="middle" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">G40 на детали → зарез на R!</text>
          </>
        )}
      </svg>
    </div>
  );
}

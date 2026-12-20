import { useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StageType } from '../../data/lessonEngine/types';
import { CadInsertSvg } from '../stages/CadInsertSvg';
import { DraftingSvgDefs } from '../stages/DraftingPatterns';
import {
  buildExtraVisualContent,
  type VisualCardSpec,
  type VisualComparisonSpec,
} from './VisualRuleCardsExtra';

interface Props {
  stageType: StageType;
  ctx: ResolvedContext;
}

/**
 * Beginner-first 3-step visual storyboard placed ABOVE the interactive blueprint:
 * explains the geometry visually in 3 crisp graphite-on-paper sketches BEFORE the user experiments on the drawing.
 */
export function VisualRuleCards({ stageType, ctx }: Props) {
  const m = ctx.machine;
  const r = m.defaultNoseRadiusMm;
  const comp = m.outerContourComp;
  const opp = m.demo.oppositeComp;
  const tip = m.primaryTipNumber;
  const isSwiss = m.zAxisDirection === -1;
  const [open, setOpen] = useState(true);

  const { cards, compare } =
    buildExtraVisualContent(stageType, { r, comp, opp, tip, isSwiss }) ??
    buildVisualContent(stageType, { r, comp, opp, tip });

  return (
    <section
      aria-label="Наглядное объяснение шага перед практикой"
      className="drafting-card rounded-xl overflow-hidden"
    >
      {/* Slim header strip with collapse toggle */}
      <div className="flex items-start sm:items-center justify-between gap-2 px-3 py-1.5 border-b border-[#8f8778] bg-[#ebe4d4]/55">
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          <span className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-[#094754] bg-[#baf3fc]/75 border border-[#0ea5c6] px-1.5 py-0.5 rounded whitespace-nowrap shrink-0">
            1 → 2 → 3
          </span>
          <h2 className="text-xs font-extrabold text-[#1c1e1a] leading-snug">
            Сначала разберёмся на схемах — потом проверим на чертеже
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#46453e] hover:text-[#1c1e1a] cursor-pointer shrink-0 pt-0.5 sm:pt-0"
        >
          {open ? (
            <>
              Свернуть <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Показать схемы <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>

      {open && (
        <div className="p-2.5 space-y-2">
          {/* 3 Visual Graphite CAD Sketch Cards (Step 1 -> Step 2 -> Step 3) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {cards.map((card) => {
              const headerBg =
                card.tone === 'good'
                  ? 'bg-[#b4efc1]/65 text-[#14532d] border-[#6cb87e]'
                  : card.tone === 'warn'
                  ? 'bg-[#fecaca]/65 text-[#7f1d1d] border-[#df8989]'
                  : 'bg-[#e3dccb]/60 text-[#1f211d] border-[#9e9686]';

              return (
                <div
                  key={card.id}
                  className="rounded-lg border border-[#7c7566] bg-[#fbf8f0]/40 overflow-hidden flex flex-col"
                >
                  <div className={`px-2.5 py-1.5 border-b flex items-center justify-between gap-2 ${headerBg}`}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-4 h-4 rounded-full border border-current font-mono text-[10px] font-extrabold inline-flex items-center justify-center shrink-0">
                        {card.stepNum}
                      </span>
                      <span className="text-[11px] font-extrabold leading-tight">
                        {card.title}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-extrabold shrink-0 tabular-nums">
                      {card.badge}
                    </span>
                  </div>

                  {/* Crisp CAD Pencil Mini-Diagram on translucent drafting paper */}
                  <div className="px-1.5 py-1 flex items-center justify-center bg-[#fcf9f1]/35">
                    <svg
                      viewBox="0 0 230 102"
                      className="w-full h-auto max-h-[104px] block"
                      role="img"
                      aria-label={card.title}
                    >
                      <DraftingSvgDefs prefix={`vr-${card.id}`} />
                      {card.svg}
                    </svg>
                  </div>

                  {/* Crystal-clear plain-Russian beginner sentence */}
                  <div className="px-2.5 py-1.5 border-t border-[#b8b0a0] bg-[#f3ede0]/45 text-[11px] font-semibold text-[#23221d] text-center leading-snug">
                    {card.caption}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compact Visual Comparison Strip + Action Cue leading straight to the Blueprint */}
          <div className="rounded-lg border border-[#7c7566] overflow-hidden grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#9a9282]">
            <div className="bg-[#dcfce7]/55 px-3 py-1.5 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-[#16a34a] text-white inline-flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 stroke-[2.8]" />
              </span>
              <div className="min-w-0 text-[11.5px] leading-tight">
                <span className="font-mono font-extrabold text-[#14532d] mr-1.5">{compare.goodLabel}:</span>
                <span className="font-semibold text-[#14532d]">{compare.goodRule}</span>
              </div>
            </div>

            <div className="bg-[#fee2e2]/55 px-3 py-1.5 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-[#dc2626] text-white inline-flex items-center justify-center shrink-0">
                <X className="w-3 h-3 stroke-[2.8]" />
              </span>
              <div className="min-w-0 text-[11.5px] leading-tight">
                <span className="font-mono font-extrabold text-[#991b1b] mr-1.5">{compare.badLabel}:</span>
                <span className="font-semibold text-[#7f1d1d]">{compare.badRule}</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] font-semibold text-[#3f3e38] text-center">
            ↓ {compare.actionCue}
          </div>
        </div>
      )}
    </section>
  );
}

function buildVisualContent(
  stageType: StageType,
  p: { r: number; comp: 'G41' | 'G42'; opp: 'G41' | 'G42'; tip: number }
): { cards: VisualCardSpec[]; compare: VisualComparisonSpec } {
  const { r, comp, opp, tip } = p;

  if (stageType === 'orientation') {
    return {
      cards: [
        {
          id: 's1-point-p',
          stepNum: 1,
          title: 'Откуда берётся точка P',
          badge: `R${r}`,
          tone: 'neutral',
          caption: 'Кончик резца круглый, но привязан по острой точке P в воздухе (Z0 ⊥ Ø)',
          svg: (
            <>
              <rect x="14" y="60" width="84" height="34" fill="url(#vr-s1-point-p-steel)" stroke="#23221d" strokeWidth="1.15" />
              <rect x="14" y="60" width="84" height="34" fill="url(#vr-s1-point-p-hatch)" />
              <CadInsertSvg
                cx={120}
                cy={40}
                r={19}
                dirX={1}
                dirY={-1}
                compact
                showCenter
                showTangentLines
                tangentLineExtend={26}
              />
              {/* Highlighted Z0 & Ø labels + P in air */}
              <text x="95" y="16" textAnchor="end" fontSize="9.5" fontWeight="800" fill="#0284c7" fontFamily="IBM Plex Mono, monospace">Касание Z0</text>
              <text x="152" y="72" fontSize="9.5" fontWeight="800" fill="#0284c7" fontFamily="IBM Plex Mono, monospace">Касание Ø</text>
              <circle cx="101" cy="59" r="3.4" fill="#0284c7" stroke="#fff" strokeWidth="1.1" />
              <text x="94" y="74" textAnchor="end" fontSize="11" fontWeight="900" fill="#0369a1" fontFamily="IBM Plex Mono, monospace">P</text>
              <line x1="122" y1="40" x2="152" y2="33" stroke="#1c1e1a" strokeWidth="0.9" strokeDasharray="2 1.5" />
              <text x="155" y="36" fontSize="9" fontWeight="800" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">O (центр R)</text>
            </>
          ),
        },
        {
          id: 's1-straight-vs-arc',
          stepNum: 2,
          title: 'Почему в G40 сфера врёт',
          badge: '0.000 vs +Δ',
          tone: 'good',
          caption: 'На прямой (торец/цилиндр) G40 точен, а на сфере оставляет бугор +Δ',
          svg: (
            <>
              <path
                d="M 16 92 L 16 44 L 106 44 A 48 48 0 0 1 154 92 Z"
                fill="url(#vr-s1-straight-vs-arc-steel)"
                stroke="#23221d"
                strokeWidth="1.15"
              />
              <path
                d="M 16 92 L 16 44 L 106 44 A 48 48 0 0 1 154 92 Z"
                fill="url(#vr-s1-straight-vs-arc-hatch)"
              />
              {/* Straight cylinder exact green */}
              <line x1="16" y1="44" x2="106" y2="44" stroke="#16a34a" strokeWidth="3.2" />
              <text x="61" y="32" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">✓ Прямая: 0.000</text>
              {/* Sphere undercut red */}
              <path
                d="M 106 44 Q 148 44 154 92 A 48 48 0 0 0 106 44 Z"
                fill="url(#vr-s1-straight-vs-arc-error-hatch)"
                stroke="#dc2626"
                strokeWidth="1.5"
              />
              <line x1="145" y1="54" x2="165" y2="44" stroke="#dc2626" strokeWidth="1.2" />
              <text x="195" y="42" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">✕ Бугор +Δ</text>
              <text x="195" y="54" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#7f1d1d" fontFamily="IBM Plex Mono, monospace">(в G40)</text>
            </>
          ),
        },
        {
          id: 's1-tip-t0',
          stepNum: 3,
          title: `Зачем стойке код T=${tip}`,
          badge: `T=0..8`,
          tone: 'warn',
          caption: `Код T говорит, с какой стороны от P центр дуги O. Неверный T → зарез в деталь!`,
          svg: (
            <>
              {/* Left: Right T */}
              <rect x="10" y="62" width="54" height="30" fill="url(#vr-s1-tip-t0-steel)" stroke="#23221d" strokeWidth="1.1" />
              <CadInsertSvg cx={77} cy={51} r={11} dirX={1} dirY={-1} compact showCenter />
              <line x1="64" y1="62" x2="77" y2="51" stroke="#16a34a" strokeWidth="2" />
              <circle cx="64" cy="62" r="2.8" fill="#0284c7" stroke="#fff" strokeWidth="0.9" />
              <text x="10" y="16" textAnchor="start" fontSize="9.2" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">✓ T={tip}</text>
              <text x="10" y="29" textAnchor="start" fontSize="8" fontWeight="700" fill="#14532d" fontFamily="IBM Plex Mono, monospace">P→O точно</text>
              {/* Divider */}
              <line x1="115" y1="10" x2="115" y2="94" stroke="#9e9686" strokeDasharray="3 2" />
              {/* Right: Wrong T */}
              <rect x="124" y="62" width="54" height="30" fill="url(#vr-s1-tip-t0-steel)" stroke="#23221d" strokeWidth="1.1" />
              <CadInsertSvg cx={178} cy={62} r={11} dirX={1} dirY={-1} danger compact showCenter />
              <circle cx="178" cy="62" r="3" fill="#dc2626" stroke="#fff" strokeWidth="0.9" />
              <text x="120" y="16" textAnchor="start" fontSize="9" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">✕ Чужой T</text>
              <text x="120" y="29" textAnchor="start" fontSize="7.8" fontWeight="700" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">Зарез R/2R</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: `${comp} + T=${tip}`,
        goodRule: 'Стойка знает точный вектор P→O и обкатывает сферу в 0.000 мм',
        badLabel: 'G40 или чужой T',
        badRule: `В G40 на сфере недорез (+Δ), а при неверном T (0, 1, 3…) — зарез на R или 2R`,
        actionCue: `Переключай «G40 / ${comp}» и стрелки «Вершина T (0–8)» на чертеже ниже — посмотри, как сдвигается резец и синяя точка P(T)`,
      },
    };
  }

  if (stageType === 'undercut') {
    return {
      cards: [
        {
          id: 's2-flat',
          stepNum: 1,
          title: 'Прямая линия (0° / 90°)',
          badge: '✓ 0.000',
          tone: 'good',
          caption: 'На прямой точка касания не бежит по дуге — G40 режет точно',
          svg: (
            <>
              <rect x="16" y="60" width="198" height="32" fill="url(#vr-s2-flat-steel)" stroke="#23221d" strokeWidth="1.1" />
              <rect x="16" y="60" width="198" height="32" fill="url(#vr-s2-flat-hatch)" />
              <line x1="16" y1="60" x2="214" y2="60" stroke="#16a34a" strokeWidth="3" />
              <CadInsertSvg cx={115} cy={46} r={14} dirX={1} dirY={-1} compact showCenter />
              <circle cx={115} cy={60} r="3.4" fill="#16a34a" stroke="#fff" strokeWidth="1.1" />
              <text x="115" y="20" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Точка касания на месте</text>
            </>
          ),
        },
        {
          id: 's2-rising',
          stepNum: 2,
          title: 'Подъём / Фаска в G40',
          badge: '✕ Недорез +Δ',
          tone: 'warn',
          caption: 'На подъёме дуга не доходит до линии — остаётся лишний металл',
          svg: (
            <>
              <polygon points="16,92 16,68 80,68 182,28 214,28 214,92" fill="url(#vr-s2-rising-steel)" stroke="#23221d" strokeWidth="1.1" />
              <polygon points="80,68 182,28 176,18 74,58" fill="url(#vr-s2-rising-error-hatch)" stroke="#dc2626" strokeWidth="1.4" />
              <CadInsertSvg cx={118} cy={35} r={12} dirX={-1} dirY={-1} compact showCenter />
              <text x="156" y="80" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">Остаток +Δ</text>
            </>
          ),
        },
        {
          id: 's2-falling',
          stepNum: 3,
          title: 'Спуск / Канавка в G40',
          badge: '✕ Зарез −Δ',
          tone: 'warn',
          caption: 'На спуске дуга залезает в тело детали — размер провален',
          svg: (
            <>
              <polygon points="16,92 16,30 84,30 184,70 214,70 214,92" fill="url(#vr-s2-falling-steel)" stroke="#23221d" strokeWidth="1.1" />
              <polygon points="84,30 184,70 179,80 79,40" fill="url(#vr-s2-falling-error-hatch)" stroke="#dc2626" strokeWidth="1.4" />
              <CadInsertSvg cx={130} cy={45} r={12} dirX={-1} dirY={-1} danger compact showCenter />
              <text x="66" y="80" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">Зарез −Δ!</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: `${comp} ВКЛ`,
        goodRule: 'Дуга обкатывает конус, фаску и сферу строго в 0.000',
        badLabel: 'G40 на уклонах',
        badRule: 'Подъём и сфера дают недорез (+Δ), спуск — зарез (−Δ)',
        actionCue: 'Потяни угол конуса и сравни G40 с включённой компенсацией на чертеже ниже',
      },
    };
  }

  if (stageType === 'g41-rule') {
    return {
      cards: [
        {
          id: 's3-outer',
          stepNum: 1,
          title: 'Наружный контур',
          badge: comp,
          tone: 'good',
          caption: 'Встань по стрелке подачи — посмотри, с какой стороны резец',
          svg: (
            <>
              <rect x="18" y="56" width="194" height="34" fill="url(#vr-s3-outer-steel)" stroke="#23221d" strokeWidth="1.1" />
              <line x1="194" y1="56" x2="42" y2="56" stroke="#009cb8" strokeWidth="2.6" />
              <polygon points="34,56 46,51 46,61" fill="#009cb8" />
              <CadInsertSvg cx={118} cy={41} r={13} dirX={1} dirY={-1} compact showCenter />
              <text x="176" y="34" fontSize="10.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">{comp}</text>
            </>
          ),
        },
        {
          id: 's3-inner',
          stepNum: 2,
          title: 'Расточка внутри',
          badge: opp,
          tone: 'neutral',
          caption: 'Внутри отверстия металл с другой стороны — команда меняется',
          svg: (
            <>
              <rect x="18" y="14" width="194" height="32" fill="url(#vr-s3-inner-steel)" stroke="#23221d" strokeWidth="1.1" />
              <line x1="194" y1="46" x2="42" y2="46" stroke="#009cb8" strokeWidth="2.6" />
              <polygon points="34,46 46,41 46,51" fill="#009cb8" />
              <CadInsertSvg cx={118} cy={61} r={13} dirX={1} dirY={1} compact showCenter />
              <text x="176" y="80" fontSize="10.5" fontWeight="900" fill="#096c80" fontFamily="IBM Plex Mono, monospace">{opp}</text>
            </>
          ),
        },
        {
          id: 's3-negr',
          stepNum: 3,
          title: 'Отрицательный «−R»',
          badge: 'G41 ↔ G42',
          tone: 'warn',
          caption: 'Знак «минус» в таблице R тайно меняет G41 на G42 — будет удар!',
          svg: (
            <>
              <rect x="18" y="58" width="194" height="32" fill="url(#vr-s3-negr-steel)" stroke="#23221d" strokeWidth="1.1" />
              <CadInsertSvg cx={118} cy={70} r={13} dirX={1} dirY={-1} danger compact showCenter />
              <text x="115" y="26" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">R = −{r} → в металл!</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'Правило стрелки',
        goodRule: `Наружный → ${comp}, расточка → ${opp} (R в таблице всегда с плюсом)`,
        badLabel: 'Ошибка стороны',
        badRule: 'Перепутанные G41/G42 или «−R» загоняют резец внутрь детали',
        actionCue: 'Переключай сторону G41/G42 и направление подачи на схеме ниже',
      },
    };
  }

  if (stageType === 'startup') {
    return {
      cards: [
        {
          id: 's4-air',
          stepNum: 1,
          title: 'Пуск В ВОЗДУХЕ',
          badge: '✓ G01 + ' + comp,
          tone: 'good',
          caption: 'Включай коррекцию на прямой G01 до касания торца Z0',
          svg: (
            <>
              <rect x="16" y="54" width="106" height="36" fill="url(#vr-s4-air-steel)" stroke="#23221d" strokeWidth="1.1" />
              <line x1="122" y1="14" x2="122" y2="90" stroke="#0284c7" strokeDasharray="3 2" />
              <polyline points="204,26 148,46 46,46" fill="none" stroke="#16a34a" strokeWidth="2.6" strokeDasharray="4 2" />
              <CadInsertSvg cx={148} cy={46} r={11} dirX={1} dirY={-1} compact showCenter />
              <text x="172" y="78" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Воздух ✓</text>
            </>
          ),
        },
        {
          id: 's4-onpart',
          stepNum: 2,
          title: 'Пуск НА ДЕТАЛИ',
          badge: '✕ Ступенька',
          tone: 'warn',
          caption: 'Сдвиг R набирается постепенно — резец срежет косой клин',
          svg: (
            <>
              <rect x="16" y="54" width="120" height="36" fill="url(#vr-s4-onpart-steel)" stroke="#23221d" strokeWidth="1.1" />
              <polygon points="128,54 58,54 58,41" fill="url(#vr-s4-onpart-error-hatch)" stroke="#dc2626" strokeWidth="1.2" />
              <polyline points="128,54 58,41 24,41" fill="none" stroke="#dc2626" strokeWidth="2.4" />
              <CadInsertSvg cx={92} cy={47} r={11} dirX={1} dirY={-1} danger compact showCenter />
            </>
          ),
        },
        {
          id: 's4-arc',
          stepNum: 3,
          title: 'Пуск на дуге G02/G03',
          badge: '✕ PS0034',
          tone: 'warn',
          caption: 'FANUC запрещает пуск и отмену на дуге — авария PS0034',
          svg: (
            <>
              <rect x="16" y="56" width="100" height="34" fill="url(#vr-s4-arc-steel)" stroke="#23221d" strokeWidth="1.1" />
              <path d="M 192 22 Q 144 22 130 56" fill="none" stroke="#dc2626" strokeWidth="2.8" strokeDasharray="4 2" />
              <text x="174" y="72" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">PS0034</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'Безопасный пуск',
        goodRule: `Включай ${comp} на G01 в воздухе (Z−0.2) и отменяй G40 после отвода`,
        badLabel: 'Опасный пуск',
        badRule: 'Включение в металле даёт скос, а на дуге G02/G03 — аварию PS0034',
        actionCue: 'Сравни пуск в воздухе, на детали и на дуге на интерактивной схеме ниже',
      },
    };
  }

  if (stageType === 'look-ahead') {
    return {
      cards: [
        {
          id: 's5-clean',
          stepNum: 1,
          title: 'Чистый контур G01',
          badge: '✓ Угол точный',
          tone: 'good',
          caption: 'Стойка читает 2 кадра вперёд и точно стыкует угол',
          svg: (
            <>
              <polygon points="16,90 16,64 108,64 190,28 214,28 214,90" fill="url(#vr-s5-clean-steel)" stroke="#23221d" strokeWidth="1.1" />
              <polyline points="24,52 104,52 184,18" fill="none" stroke="#16a34a" strokeWidth="2.6" strokeDasharray="4 2" />
              <CadInsertSvg cx={104} cy={52} r={11} dirX={-1} dirY={-1} compact showCenter />
            </>
          ),
        },
        {
          id: 's5-mcode',
          stepNum: 2,
          title: 'M-коды / G04 внутри',
          badge: '✕ PS0033',
          tone: 'warn',
          caption: 'Два пустых кадра подряд «ослепляют» буфер — резец не видит угол',
          svg: (
            <>
              <polygon points="16,90 16,64 108,64 190,28 214,28 214,90" fill="url(#vr-s5-mcode-steel)" stroke="#23221d" strokeWidth="1.1" />
              <rect x="116" y="16" width="96" height="42" rx="6" fill="#fee2e2" stroke="#dc2626" strokeDasharray="3 2" />
              <text x="164" y="34" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#b91c1c" fontFamily="IBM Plex Mono, monospace">M08 / G04</text>
              <text x="164" y="49" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#991b1b" fontFamily="IBM Plex Mono, monospace">не видно конус!</text>
              <CadInsertSvg cx={108} cy={52} r={11} dirX={-1} dirY={-1} danger compact showCenter />
            </>
          ),
        },
        {
          id: 's5-order',
          stepNum: 3,
          title: 'Правильный порядок',
          badge: 'M → ' + comp,
          tone: 'neutral',
          caption: 'Сначала включи СОЖ и обороты — потом включай ' + comp,
          svg: (
            <>
              <rect x="18" y="14" width="194" height="23" rx="5" fill="#dcfce7" stroke="#16a34a" />
              <text x="115" y="29" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#14532d" fontFamily="IBM Plex Mono, monospace">1. M08 · S2000 (до контура)</text>
              <rect x="18" y="43" width="194" height="23" rx="5" fill="#baf3fc" stroke="#0ea5c6" />
              <text x="115" y="58" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#094754" fontFamily="IBM Plex Mono, monospace">2. {comp} G01 X.. Z.. (только оси!)</text>
              <rect x="18" y="72" width="194" height="20" rx="4" fill="#f4efe4" stroke="#8f8778" />
              <text x="115" y="85" textAnchor="middle" fontSize="8.8" fontWeight="800" fill="#3f3f3a" fontFamily="IBM Plex Mono, monospace">3. G40 → M09 (после отвода)</text>
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'Чистый контур',
        goodRule: `Между ${comp} и G40 держи только кадры перемещения X/Z`,
        badLabel: 'Два пустых кадра',
        badRule: 'Два подряд M-кода или G04 ломают угол → зарез или PS0033',
        actionCue: 'Попробуй вставить пустые кадры M08/G04 внутрь контура на симуляторе ниже',
      },
    };
  }

  if (stageType === 'collision') {
    return {
      cards: [
        {
          id: 's6-groove',
          stepNum: 1,
          title: 'Узкая канавка < 2R',
          badge: '✓ PS0041 спас',
          tone: 'good',
          caption: 'Круглая вершина физически шире канавки — стойка вовремя тормозит',
          svg: (
            <>
              <polygon points="16,90 16,46 96,46 96,80 134,80 134,46 214,46 214,90" fill="url(#vr-s6-groove-steel)" stroke="#23221d" strokeWidth="1.1" />
              <circle cx="115" cy="62" r="23" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 2" />
              <text x="115" y="24" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#146c32" fontFamily="IBM Plex Mono, monospace">Ширина &lt; 2R → стоп</text>
            </>
          ),
        },
        {
          id: 's6-micro',
          stepNum: 2,
          title: 'Микрошаг от CAM',
          badge: '⚠ Ложный стоп',
          tone: 'neutral',
          caption: 'Ступенька 0.002 мм в программе даёт ложную аварию PS0041',
          svg: (
            <>
              <polygon points="16,90 16,58 106,58 106,64 124,64 124,58 214,58 214,90" fill="url(#vr-s6-micro-steel)" stroke="#23221d" strokeWidth="1.1" />
              <circle cx="115" cy="61" r="14" fill="none" stroke="#d97706" strokeWidth="1.8" strokeDasharray="3 2" />
              <CadInsertSvg cx={115} cy={43} r={11} dirX={1} dirY={-1} compact showCenter />
              <text x="115" y="18" textAnchor="middle" fontSize="9" fontWeight="800" fill="#92400e" fontFamily="IBM Plex Mono, monospace">0.002 мм → почисть код</text>
            </>
          ),
        },
        {
          id: 's6-cnv',
          stepNum: 3,
          title: 'Отключённая защита',
          badge: '✕ Зарез!',
          tone: 'warn',
          caption: 'Если заглушить 5008#3 CNV=1 — резец без остановки срежет стенку',
          svg: (
            <>
              <polygon points="16,90 16,46 96,46 96,80 134,80 134,46 214,46 214,90" fill="url(#vr-s6-cnv-steel)" stroke="#23221d" strokeWidth="1.1" />
              <rect x="86" y="46" width="10" height="34" fill="url(#vr-s6-cnv-error-hatch)" />
              <rect x="134" y="46" width="10" height="34" fill="url(#vr-s6-cnv-error-hatch)" />
              <CadInsertSvg cx={115} cy={62} r={13} dirX={1} dirY={-1} danger compact showCenter />
            </>
          ),
        },
      ],
      compare: {
        goodLabel: 'При аварии PS0041',
        goodRule: 'Проверь ширину канавки (≥ 2R) и удали микрошаги CAM',
        badLabel: 'Не гаси защиту',
        badRule: 'Включение 5008#3 CNV=1 без проверки приведёт к зарезу',
        actionCue: 'Измени ширину канавки и радиус R на чертеже ниже, чтобы увидеть порог PS0041',
      },
    };
  }

  // Step 7: program-play
  return {
    cards: [
      {
        id: 's7-in',
        stepNum: 1,
        title: 'Подход в воздухе',
        badge: comp + ' до Z0',
        tone: 'good',
        caption: 'Включи коррекцию на G01 в воздухе до касания детали',
        svg: (
          <>
            <rect x="16" y="54" width="102" height="36" fill="url(#vr-s7-in-steel)" stroke="#23221d" strokeWidth="1.1" />
            <line x1="118" y1="14" x2="118" y2="90" stroke="#0284c7" strokeDasharray="3 2" />
            <polyline points="204,24 144,44 118,44" fill="none" stroke="#16a34a" strokeWidth="2.6" strokeDasharray="4 2" />
            <CadInsertSvg cx={144} cy={44} r={11} dirX={1} dirY={-1} compact showCenter />
          </>
        ),
      },
      {
        id: 's7-pass',
        stepNum: 2,
        title: 'Чистый проход',
        badge: 'G01 X/Z',
        tone: 'neutral',
        caption: 'Точи контур непрерывно, без M-кодов и пауз внутри',
        svg: (
          <>
            <polygon points="16,90 16,42 98,42 172,66 204,66 204,90" fill="url(#vr-s7-pass-steel)" stroke="#23221d" strokeWidth="1.1" />
            <polyline points="202,56 172,56 98,32 24,32" fill="none" stroke="#16a34a" strokeWidth="2.8" />
            <CadInsertSvg cx={130} cy={43} r={10} dirX={1} dirY={-1} compact showCenter />
          </>
        ),
      },
      {
        id: 's7-out',
        stepNum: 3,
        title: 'Отвод → G40',
        badge: '✓ Безопасно',
        tone: 'good',
        caption: 'Сначала выведи резец по +X в воздух, затем отменяй G40',
        svg: (
          <>
            <rect x="16" y="56" width="168" height="34" fill="url(#vr-s7-out-steel)" stroke="#23221d" strokeWidth="1.1" />
            <polyline points="160,44 68,44 68,18 200,18" fill="none" stroke="#16a34a" strokeWidth="2.6" strokeDasharray="4 2" />
            <CadInsertSvg cx={68} cy={22} r={10} dirX={1} dirY={-1} compact showCenter />
            <text x="138" y="34" fontSize="9.5" fontWeight="900" fill="#146c32" fontFamily="IBM Plex Mono, monospace">G40 в воздухе ✓</text>
          </>
        ),
      },
    ],
    compare: {
      goodLabel: 'Чистовой цикл',
      goodRule: `${comp} в воздухе → контур без пауз → отвод по X → G40`,
      badLabel: 'G40 на детали',
      badRule: 'Отмена G40 вплотную к стенке зарежет торец на радиус R',
      actionCue: 'Запусти чистовой проход по кадрам в симуляторе ниже',
    },
  };
}

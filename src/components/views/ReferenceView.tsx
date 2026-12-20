import { useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import { BIT_SET_PRESETS, PARAMETERS_DATA } from '../../data/reference/parameters';
import { ALARMS_DATA } from '../../data/reference/alarms';
import { PAGE_MAP_ENTRIES } from '../../data/reference/pageMap';
import { MACHINE_CHECKLIST_STEPS } from '../../data/reference/checklist';
import { SketchbookFooterVignette } from '../stages/DraftingPatterns';
import { ThreadsReferencePanel } from '../reference/ThreadsReferencePanel';

interface Props {
  ctx: ResolvedContext;
  initialQuery: string;
  checkedSteps: number[];
  onToggleChecklist: (step: number) => void;
  onResetChecklist: () => void;
}

type RefTab = 'threads' | 'parameters' | 'bitsets' | 'alarms' | 'pages' | 'checklist';

export function ReferenceView({
  ctx,
  initialQuery,
  checkedSteps,
  onToggleChecklist,
  onResetChecklist,
}: Props) {
  const [tab, setTab] = useState<RefTab>(() =>
    initialQuery.toUpperCase().startsWith('PS') ? 'alarms' : 'parameters'
  );
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
    if (initialQuery.toUpperCase().startsWith('PS')) {
      setTab('alarms');
    } else if (initialQuery.trim()) {
      setTab('parameters');
    }
  }, [initialQuery]);

  const q = query.trim().toLowerCase();

  const filteredParams = PARAMETERS_DATA.filter((p) => {
    if (!q) return true;
    return [p.id, p.number, p.symbol ?? '', p.title, p.value0 ?? '', p.value1 ?? '', p.numericMeaning ?? '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const filteredBitSets = BIT_SET_PRESETS.filter((set) => {
    if (!q) return true;
    return [set.title, set.behavior, set.tradeoff, ...Object.keys(set.bits), ...Object.values(set.bits)]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const filteredAlarms = ALARMS_DATA.filter((a) => {
    if (!q) return true;
    return [a.code, a.cause, a.action].join(' ').toLowerCase().includes(q);
  });

  const filteredPages = PAGE_MAP_ENTRIES.filter((entry) => {
    if (!q) return true;
    return [entry.manualId, entry.topic, entry.sectionOrFigure ?? '', entry.printedPage, entry.pdfPage]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-4 pb-8 min-w-0">
      <header className="space-y-1">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#096c80]">
          Справочник · {ctx.controller.name} · {ctx.machine.shortName}
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#1f211d] tracking-tight leading-snug">
          Резьбы, параметры FANUC, аварии, страницы PDF и проверка станка
        </h1>
      </header>

      {/* Wrapping tab bar (all tabs visible on iPhone portrait without horizontal clipping) + search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#eae3d3]/75 border border-[#8f8778] rounded-xl">
          {(
            [
              ['threads', 'Резьбы (M · G · Tr · UN)'],
              ['parameters', `Параметры (${filteredParams.length})`],
              ['bitsets', `Наборы битов (${filteredBitSets.length})`],
              ['alarms', `Аварии PS (${filteredAlarms.length})`],
              ['pages', `Страницы PDF (${filteredPages.length})`],
              ['checklist', `Проверка (${checkedSteps.length}/${MACHINE_CHECKLIST_STEPS.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer border ${
                tab === id
                  ? 'bg-[#baf3fc]/85 border-[#0ea5c6] text-[#094754]'
                  : 'bg-[#fbf8f0]/65 border-transparent text-[#3f3e38] hover:border-[#8f8778] hover:text-[#1f211d]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab !== 'checklist' && (
          <label className="relative block md:w-72">
            <span className="sr-only">Поиск по справочнику</span>
            <Search className="w-4 h-4 text-[#6d675b] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'threads'
                  ? 'Поиск резьбы: M8, 1.25, G 1/2, Tr20...'
                  : 'Поиск: 5003, NT1, PS0041, 19625...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#fbf8f0]/85 border border-[#8a8273] rounded-xl text-[#1f211d] placeholder:text-[#7c7566] focus:outline-none focus:border-[#009cb8]"
            />
          </label>
        )}
      </div>

      {/* 0. FULL THREADS REFERENCE */}
      {tab === 'threads' && <ThreadsReferencePanel ctx={ctx} query={query} />}

      {/* 1. PARAMETERS */}
      {tab === 'parameters' && (
        <>
          {/* Mobile card layout: zero horizontal clipping */}
          <div className="md:hidden space-y-2.5">
            {filteredParams.map((p) => (
              <div key={p.id} className="drafting-card rounded-xl p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#d4ccb9] pb-1.5">
                  <span className="font-mono font-extrabold text-[#1f211d] text-[13px]">
                    {p.id} {p.symbol ?? ''}
                  </span>
                  <span className="font-mono text-[10.5px] text-[#5b584f]">
                    {ctx.formatCitation(p.citation)}
                  </span>
                </div>
                <div className="font-bold text-[#1f211d] leading-snug">{p.title}</div>
                {p.oemOrPracticalNote && (
                  <div className="rounded-lg bg-[#fef3c7]/75 border border-[#d97706]/50 px-2.5 py-1.5 text-[11.5px] text-[#78350f] leading-snug">
                    {p.oemOrPracticalNote}
                  </div>
                )}
                <div className="space-y-1 pt-0.5 text-[11.5px] leading-snug">
                  <div className="text-[#2f2e29]">
                    <span className="font-mono font-bold text-[#5b584f] mr-1">
                      {p.value0 ? '0:' : 'Значение:'}
                    </span>
                    {p.value0 ?? p.numericMeaning}
                  </div>
                  {p.value1 && (
                    <div className="text-[#2f2e29]">
                      <span className="font-mono font-bold text-[#146c32] mr-1">1:</span>
                      {p.value1}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {filteredParams.length === 0 && (
              <div className="drafting-card rounded-xl p-6 text-center text-xs text-[#5b584f]">
                По запросу «{query}» параметров не найдено.
              </div>
            )}
          </div>

          {/* Desktop drafting table */}
          <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#e8e1d1]/70 border-b border-[#8f8778] text-[#2f2e29]">
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">Параметр</th>
                  <th className="py-2.5 px-3.5 font-bold">Назначение</th>
                  <th className="py-2.5 px-3.5 font-bold">Значение 0 / описание</th>
                  <th className="py-2.5 px-3.5 font-bold">Значение 1</th>
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">Источник</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d4ccb9]">
                {filteredParams.map((p) => (
                  <tr key={p.id} className="hover:bg-[#ede7d8]/55">
                    <td className="py-2.5 px-3.5 align-top font-mono font-bold text-[#1f211d] whitespace-nowrap">
                      {p.id} {p.symbol ?? ''}
                    </td>
                    <td className="py-2.5 px-3.5 align-top text-[#1f211d]">
                      <div className="font-semibold">{p.title}</div>
                      {p.oemOrPracticalNote && (
                        <div className="text-[#92400e] mt-1">{p.oemOrPracticalNote}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 align-top text-[#35342f]">{p.value0 ?? p.numericMeaning}</td>
                    <td className="py-2.5 px-3.5 align-top text-[#35342f]">{p.value1 ?? '—'}</td>
                    <td className="py-2.5 px-3.5 align-top font-mono text-[11px] text-[#5b584f] whitespace-nowrap">
                      {ctx.formatCitation(p.citation)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredParams.length === 0 && (
              <div className="p-8 text-center text-xs text-[#5b584f]">
                По запросу «{query}» параметров не найдено.
              </div>
            )}
          </div>
        </>
      )}

      {/* 2. BIT SETS */}
      {tab === 'bitsets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredBitSets.map((set) => (
            <div
              key={set.id}
              className={`drafting-card rounded-xl p-4 space-y-2.5 ${
                set.warning ? '!border-[#dc2626] !bg-[#fee2e2]/45' : ''
              }`}
            >
              <div className="font-extrabold text-sm text-[#1f211d] leading-snug">{set.title}</div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-xs tabular-nums">
                {Object.entries(set.bits).map(([k, v]) => (
                  <div
                    key={k}
                    className="px-2.5 py-1.5 rounded-lg bg-[#f3ede0]/80 border border-[#9e9686] flex justify-between gap-2"
                  >
                    <span className="text-[#4e4d46]">{k}</span>
                    <strong className="text-[#1f211d]">{v}</strong>
                  </div>
                ))}
              </div>
              <div className="text-xs text-[#23221d] leading-relaxed">
                <strong>Поведение:</strong> {set.behavior}
              </div>
              <div className={`text-xs leading-relaxed ${set.warning ? 'text-[#991b1b] font-semibold' : 'text-[#4e4d46]'}`}>
                {set.tradeoff}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. ALARMS */}
      {tab === 'alarms' && (
        <>
          <div className="md:hidden space-y-2.5">
            {filteredAlarms.map((al) => (
              <div key={al.code} className="drafting-card rounded-xl p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#d4ccb9] pb-1.5">
                  <span className="font-mono font-extrabold text-[#b91c1c] text-[13px]">{al.code}</span>
                  <span className="font-mono text-[10.5px] text-[#5b584f]">
                    {ctx.formatCitation(al.citation)}
                  </span>
                </div>
                <div className="text-[#1f211d] font-semibold leading-snug">{al.cause}</div>
                <div className="rounded-lg bg-[#dcfce7]/55 border border-[#16a34a]/40 px-2.5 py-1.5 text-[11.5px] text-[#14532d] leading-snug">
                  <strong>Что делать:</strong> {al.action}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#e8e1d1]/70 border-b border-[#8f8778] text-[#2f2e29]">
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">Код аварии</th>
                  <th className="py-2.5 px-3.5 font-bold">Причина</th>
                  <th className="py-2.5 px-3.5 font-bold">Что делать</th>
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">Страница</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d4ccb9]">
                {filteredAlarms.map((al) => (
                  <tr key={al.code} className="hover:bg-[#ede7d8]/55">
                    <td className="py-2.5 px-3.5 align-top font-mono font-bold text-[#b91c1c] whitespace-nowrap">
                      {al.code}
                    </td>
                    <td className="py-2.5 px-3.5 align-top text-[#1f211d]">{al.cause}</td>
                    <td className="py-2.5 px-3.5 align-top text-[#35342f]">{al.action}</td>
                    <td className="py-2.5 px-3.5 align-top font-mono text-[11px] text-[#5b584f] whitespace-nowrap">
                      {ctx.formatCitation(al.citation)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 4. PDF PAGES */}
      {tab === 'pages' && (
        <>
          <div className="md:hidden space-y-2">
            {filteredPages.map((row, idx) => (
              <div key={idx} className="drafting-card rounded-xl p-3 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#4e4d46] text-[11px]">
                    {row.manualId}
                    {row.sectionOrFigure ? ` · ${row.sectionOrFigure}` : ''}
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-[#ebe4d4] border border-[#9e9686] text-[#1f211d] font-bold">
                      Печ. {row.printedPage}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#dcfce7] border border-[#16a34a]/50 text-[#14532d] font-bold">
                      PDF {row.pdfPage}
                    </span>
                  </div>
                </div>
                <div className="text-[#1f211d] font-semibold leading-snug">{row.topic}</div>
              </div>
            ))}
          </div>

          <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#e8e1d1]/70 border-b border-[#8f8778] text-[#2f2e29]">
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">Руководство</th>
                  <th className="py-2.5 px-3.5 font-bold">Тема / параметры</th>
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">Раздел / рис.</th>
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">Печ.</th>
                  <th className="py-2.5 px-3.5 font-bold whitespace-nowrap">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d4ccb9] tabular-nums">
                {filteredPages.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#ede7d8]/55">
                    <td className="py-2.5 px-3.5 font-mono text-[#4e4d46] whitespace-nowrap">{row.manualId}</td>
                    <td className="py-2.5 px-3.5 text-[#1f211d] font-medium">{row.topic}</td>
                    <td className="py-2.5 px-3.5 font-mono text-[#4e4d46] whitespace-nowrap">
                      {row.sectionOrFigure ?? '—'}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#1f211d] whitespace-nowrap">
                      {row.printedPage}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#146c32] whitespace-nowrap">
                      {row.pdfPage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 5. MACHINE CHECKLIST */}
      {tab === 'checklist' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#fef3c7]/75 border border-[#d97706] rounded-xl px-4 py-3 text-xs text-[#23221d]">
            <span>
              Перед правкой параметров на <strong>{ctx.machine.shortName}</strong> сделайте бэкап на USB и меняйте по одному биту за раз.
            </span>
            <button
              type="button"
              onClick={onResetChecklist}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#fbf8f0] border border-[#7c7566] font-bold text-[#1f211d] hover:bg-[#ebe4d4] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Сбросить
            </button>
          </div>

          <div className="drafting-card rounded-xl divide-y divide-[#d4ccb9] overflow-hidden">
            {MACHINE_CHECKLIST_STEPS.map((item) => {
              const checked = checkedSteps.includes(item.step);
              const expected =
                item.step === 14
                  ? `R = +${ctx.machine.defaultNoseRadiusMm} (без минуса); вершина T = ${ctx.machine.primaryTipNumber} для ${ctx.machine.shortName}`
                  : item.expectedValue;
              return (
                <label
                  key={item.step}
                  className={`flex items-start gap-3 p-3.5 cursor-pointer transition-colors ${
                    checked ? 'bg-[#dcfce7]/50' : 'hover:bg-[#ede7d8]/55'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklist(item.step)}
                    className="mt-0.5 w-4 h-4 accent-[#16a34a] cursor-pointer shrink-0"
                  />
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-2 text-xs min-w-0">
                    <div className="md:col-span-3 font-mono font-bold text-[#1f211d]">
                      {String(item.step).padStart(2, '0')}. {item.parameter}
                    </div>
                    <div className="md:col-span-4 text-[#23221d] leading-snug">
                      <span className="text-[#5b584f]">Норма: </span>
                      {expected}
                    </div>
                    <div className="md:col-span-5 text-[#4e4d46] leading-snug">{item.ifDifferent}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <SketchbookFooterVignette />
    </div>
  );
}

import type { LessonSubsection, ResolvedContext } from '../../types/cnc';
import { PARAMETERS_DATA } from '../../data/reference/parameters';
import { ALARMS_DATA } from '../../data/reference/alarms';

interface Props {
  subsection: LessonSubsection;
  ctx: ResolvedContext;
  onJumpToReference: (query: string) => void;
}

export function SectionContent({ subsection, ctx, onJumpToReference }: Props) {
  const relatedParams = (subsection.relatedParamIds ?? [])
    .map((id) => PARAMETERS_DATA.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const relatedAlarms = (subsection.relatedAlarmCodes ?? [])
    .map((code) => ALARMS_DATA.find((a) => a.code === code))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <article id={subsection.id} className="scroll-mt-24 space-y-5 pb-8 border-b border-slate-200 last:border-b-0">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-mono font-semibold text-sky-700">Раздел {subsection.code}</span>
          {subsection.sourceTag === 'technology' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 font-medium">Технология резания (вне мануала FANUC)</span>
            </>
          )}
        </div>
        <h3 className="text-xl font-bold text-slate-900 tracking-tight">{subsection.title}</h3>
        <p className="text-sm text-slate-600">{subsection.summary}</p>
      </div>

      <div className="space-y-3 text-[15px] leading-relaxed text-slate-800 max-w-[74ch]">
        {subsection.paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {subsection.quote && (
        <blockquote className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
          <p className="text-sm italic text-slate-800 leading-relaxed">«{subsection.quote.text}»</p>
          <footer className="font-mono text-xs text-slate-500">— {subsection.quote.source}</footer>
        </blockquote>
      )}

      {subsection.bullets && subsection.bullets.length > 0 && (
        <ul className="space-y-2 text-sm text-slate-800 max-w-[74ch] list-disc pl-5">
          {subsection.bullets.map((b, i) => (
            <li key={i} className="leading-relaxed">{b}</li>
          ))}
        </ul>
      )}

      {subsection.tables?.map((tbl, idx) => (
        <div key={idx} className="space-y-2">
          {tbl.caption && <div className="text-xs font-semibold text-slate-700">{tbl.caption}</div>}
          <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  {tbl.headers.map((h) => (
                    <th key={h} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tbl.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`py-2.5 px-3 align-top text-slate-800 ${
                          cIdx === 0 ? 'font-medium text-slate-900' : ''
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {subsection.codeExamples && subsection.codeExamples.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {subsection.codeExamples.map((ex, idx) => (
            <div
              key={idx}
              className={`rounded-lg border overflow-hidden ${
                ex.kind === 'bad'
                  ? 'border-red-200 bg-red-50/30'
                  : ex.kind === 'good'
                    ? 'border-emerald-200 bg-emerald-50/25'
                    : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div
                className={`px-3.5 py-2 border-b text-xs font-semibold ${
                  ex.kind === 'bad'
                    ? 'border-red-200 text-red-900 bg-red-50'
                    : ex.kind === 'good'
                      ? 'border-emerald-200 text-emerald-900 bg-emerald-50'
                      : 'border-slate-200 text-slate-800 bg-slate-100/70'
                }`}
              >
                {ex.kind === 'bad' ? 'Ошибка · ' : ex.kind === 'good' ? 'Верно · ' : ''}
                {ex.title}
              </div>
              <pre className="p-3.5 text-xs font-mono text-slate-900 overflow-x-auto leading-relaxed">
                <code>{ex.code}</code>
              </pre>
              {ex.explanation && (
                <div className="px-3.5 py-2 border-t border-slate-200/70 text-xs text-slate-700 bg-white">
                  {ex.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {(relatedParams.length > 0 || relatedAlarms.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          {relatedParams.length > 0 && (
            <div className="border border-slate-200 rounded-lg bg-white p-3.5 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Связанные параметры раздела ({relatedParams.length})
              </div>
              <div className="divide-y divide-slate-100">
                {relatedParams.map((param) => (
                  <div key={param.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => onJumpToReference(param.number)}
                        className="font-mono font-semibold text-sky-700 hover:underline cursor-pointer"
                      >
                        {param.id} {param.symbol ?? ''}
                      </button>
                      <div className="text-slate-700">
                        {param.value0 ? `0: ${param.value0} · 1: ${param.value1}` : param.numericMeaning}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {relatedAlarms.length > 0 && (
            <div className="border border-slate-200 rounded-lg bg-white p-3.5 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Связанные аварии раздела ({relatedAlarms.length})
              </div>
              <div className="divide-y divide-slate-100">
                {relatedAlarms.map((al) => (
                  <div key={al.code} className="py-2 text-xs space-y-0.5">
                    <button
                      type="button"
                      onClick={() => onJumpToReference(al.code)}
                      className="font-mono font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      {al.code}
                    </button>
                    <div className="text-slate-800">{al.cause}</div>
                    <div className="text-slate-600">Что делать: {al.action}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subsection.citations && subsection.citations.length > 0 && (
        <div className="text-xs font-mono text-slate-500 pt-1 space-y-0.5">
          {subsection.citations.map((cit, i) => (
            <div key={i}>Первоисточник: {ctx.formatCitation(cit)}</div>
          ))}
        </div>
      )}
    </article>
  );
}

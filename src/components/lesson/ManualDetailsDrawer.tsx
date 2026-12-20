import { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert, Wrench } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { ManualDetails } from '../../data/lessonEngine/types';

interface Props {
  details: ManualDetails;
  ctx: ResolvedContext;
  onJumpToReference: (query: string) => void;
}

export function ManualDetailsDrawer({ details, ctx, onJumpToReference }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-[#ece6d9] border border-[#b5ad9d] rounded-xl overflow-hidden min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#e5dfd0] transition-colors cursor-pointer"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <Wrench className="w-4 h-4 text-[#4e4d46] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#1f211d] leading-snug">
              Для наладчика: параметры {ctx.controller.shortName} (под защитой PWE) и PDF FANUC
            </div>
            <div className="text-[11px] text-[#5b584f] mt-0.5 leading-snug">{details.summary}</div>
          </div>
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#5b584f] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#5b584f] shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-3 border-t border-[#c7bfb0] space-y-3.5 bg-[#faf7f0]">
          <div className="flex items-start gap-2.5 text-xs text-[#78350f] bg-[#fef3c7] border border-[#d97706] rounded-lg px-3 py-2">
            <ShieldAlert className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <div className="font-bold">Когда вообще нужно сюда лезть (параметры защищены PWE):</div>
              <p className="text-[#4e4d46] leading-relaxed">{details.whenToOpen}</p>
            </div>
          </div>

          <div className="text-xs text-[#4e4d46] bg-[#f4efe4] border border-[#c7bfb0] rounded-lg px-3 py-2">
            {details.controllerNote}
          </div>

          {details.parameters.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[#5b584f]">Параметры, биты и что именно меняется</div>
              <div className="divide-y divide-[#d8d1c3] border border-[#c7bfb0] rounded-lg overflow-hidden">
                {details.parameters.map((p) => (
                  <div key={p.id} className="px-3 py-2 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToReference(p.id.split(' ')[0].split('#')[0])}
                        className="font-mono font-bold text-[#146c32] hover:underline text-left cursor-pointer"
                      >
                        {p.id}
                      </button>
                      {p.pweProtected !== false && /^\d/.test(p.id) && (
                        <span className="text-[10px] font-bold text-[#78350f] bg-[#fef3c7] border border-[#d97706] px-1.5 py-0.5 rounded">
                          PWE
                        </span>
                      )}
                    </div>
                    <p className="text-[#1f211d] leading-relaxed">{p.meaning}</p>
                    {p.whenToTouch && (
                      <p className="text-[11px] text-[#14532d] bg-[#dcfce7] border border-[#86efac] rounded px-2.5 py-1">
                        <strong>Зачем менять:</strong> {p.whenToTouch}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {details.alarms && details.alarms.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[#991b1b]">Связанные аварии стойки</div>
              <div className="space-y-1.5">
                {details.alarms.map((a) => (
                  <div
                    key={a.code}
                    className="px-3 py-2 rounded-lg bg-[#fee2e2] border border-[#dc2626] text-xs flex flex-col sm:flex-row gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToReference(a.code)}
                      className="font-mono font-bold text-[#991b1b] hover:underline shrink-0 text-left cursor-pointer"
                    >
                      {a.code}
                    </button>
                    <span className="text-[#1f211d]">{a.meaning}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {details.tables &&
            details.tables.map((tbl, idx) => (
              <div key={idx} className="space-y-1 min-w-0">
                <div className="text-xs font-bold text-[#1f211d]">{tbl.title}</div>
                <div className="overflow-x-auto max-w-full border border-[#c7bfb0] rounded-lg">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#f1ece0] border-b border-[#c7bfb0] text-[#4e4d46]">
                        {tbl.headers.map((h) => (
                          <th key={h} className="py-1.5 px-2.5 font-bold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d8d1c3] tabular-nums">
                      {tbl.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-1.5 px-2.5 ${
                                cIdx === 0 ? 'font-mono font-bold text-[#1f211d]' : 'text-[#4e4d46]'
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

          <div className="pt-1 flex flex-wrap gap-1.5">
            {details.citations.map((c, idx) => (
              <span
                key={idx}
                className="text-[11px] font-mono text-[#4e4d46] bg-[#ece6d9] border border-[#c7bfb0] px-2 py-0.5 rounded"
              >
                {ctx.formatCitation(c)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

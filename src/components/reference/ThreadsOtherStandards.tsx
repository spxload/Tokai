import { useState } from 'react';
import {
  PIPE_G_CATALOG,
  TAPER_PIPE_CATALOG,
  THREAD_FORMULAS_SHEET,
  TRAPEZOIDAL_CATALOG,
  UNIFIED_INCH_CATALOG,
} from '../../data/reference/threadsCatalog';
import { calcTrapezoidalGeometry, calcWhitworthConstants } from '../../math/threadStandards';
import { ThreadProfileSvg } from './ThreadProfileSvg';

interface FilterProps {
  query: string;
}

export function PipeGPanel({ query }: FilterProps) {
  const [selectedIdx, setSelectedIdx] = useState(4); // G 1/2 default
  const q = query.trim().toLowerCase();
  const rows = PIPE_G_CATALOG.filter(
    (r) => !q || `${r.size} ${r.tpi} ${r.pitchMm} ${r.dMajor} ${r.drillMm}`.toLowerCase().includes(q)
  );
  const active = PIPE_G_CATALOG[selectedIdx] ?? PIPE_G_CATALOG[0];
  const k = calcWhitworthConstants(active.tpi);

  return (
    <div className="space-y-4">
      <div className="drafting-card rounded-xl p-3 sm:p-4">
        <ThreadProfileSvg
          kind="whitworth55"
          title={active.size}
          tpi={active.tpi}
          P={k.P}
          H={k.H}
          h={k.h}
          r={k.r}
          dMajor={active.dMajor}
          dPitch={active.dPitch}
          dMinor={active.dMinor}
        />
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-2">
        {rows.map((r) => {
          const origIdx = PIPE_G_CATALOG.indexOf(r);
          const isSel = origIdx === selectedIdx;
          return (
            <button
              key={r.size}
              type="button"
              onClick={() => setSelectedIdx(origIdx)}
              className={`w-full text-left drafting-card rounded-xl p-3 space-y-1.5 text-xs cursor-pointer ${
                isSel ? '!border-[#008fa8] !bg-[#e6f9fd]/70' : ''
              }`}
            >
              <div className="flex justify-between font-mono font-extrabold text-[#1e1d19]">
                <span>{r.size} ({r.tpi} TPI · P={r.pitchMm})</span>
                <span className="text-[#094754]">Сверло Ø{r.drillMm}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px] tabular-nums text-[#35342f]">
                <div>d={r.dMajor.toFixed(3)}</div>
                <div>d₂={r.dPitch.toFixed(3)}</div>
                <div>d₁={r.dMinor.toFixed(3)}</div>
              </div>
              <div className="font-mono text-[10.5px] text-[#5c564a] tabular-nums">
                Класс A: −{r.tolPitchAMm.toFixed(3)} · Класс B: −{r.tolPitchBMm.toFixed(3)} · Гайка D₁: +{r.tolMinorIntMm.toFixed(3)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs tabular-nums">
          <thead>
            <tr className="bg-[#e8e1d1]/75 border-b border-[#8f8778] text-[#2f2e29]">
              <th className="py-2.5 px-3 font-bold">Размер</th>
              <th className="py-2.5 px-3 font-bold">TPI / Шаг P</th>
              <th className="py-2.5 px-3 font-bold">Наружный d (D)</th>
              <th className="py-2.5 px-3 font-bold">Средний d₂ (D₂)</th>
              <th className="py-2.5 px-3 font-bold">Внутр. d₁ (D₁)</th>
              <th className="py-2.5 px-3 font-bold">Допуск d₂ (A / B)</th>
              <th className="py-2.5 px-3 font-bold">Отверстие D₁ (+доп.)</th>
              <th className="py-2.5 px-3 font-bold">Сверло</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d4ccb9] font-mono">
            {rows.map((r) => {
              const origIdx = PIPE_G_CATALOG.indexOf(r);
              const isSel = origIdx === selectedIdx;
              return (
                <tr
                  key={r.size}
                  onClick={() => setSelectedIdx(origIdx)}
                  className={`cursor-pointer transition-colors ${
                    isSel ? 'bg-[#d8f4fa]/75 font-semibold' : 'hover:bg-[#ede7d8]/55'
                  }`}
                >
                  <td className="py-2 px-3 font-extrabold text-[#1e1d19]">{r.size}</td>
                  <td className="py-2 px-3">{r.tpi} · {r.pitchMm.toFixed(3)}</td>
                  <td className="py-2 px-3">{r.dMajor.toFixed(3)}</td>
                  <td className="py-2 px-3 text-[#991b1b]">{r.dPitch.toFixed(3)}</td>
                  <td className="py-2 px-3 text-[#094754]">{r.dMinor.toFixed(3)}</td>
                  <td className="py-2 px-3 text-[#5c564a]">−{r.tolPitchAMm.toFixed(3)} / −{r.tolPitchBMm.toFixed(3)}</td>
                  <td className="py-2 px-3">{r.dMinor.toFixed(3)}…{(r.dMinor + r.tolMinorIntMm).toFixed(3)}</td>
                  <td className="py-2 px-3 font-bold text-[#146c32]">Ø{r.drillMm}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TrapezoidalPanel({ query }: FilterProps) {
  const flatRows = TRAPEZOIDAL_CATALOG.flatMap((item) =>
    item.pitches.map((p) => ({
      key: `Tr${item.d}x${p}`,
      label: `Tr ${item.d}×${p}`,
      geom: calcTrapezoidalGeometry(item.d, p),
    }))
  );
  const [selectedKey, setSelectedKey] = useState('Tr20x4');
  const q = query.trim().toLowerCase();
  const rows = flatRows.filter((r) => !q || r.label.toLowerCase().includes(q));
  const active = flatRows.find((r) => r.key === selectedKey) ?? flatRows[0];

  return (
    <div className="space-y-4">
      <div className="drafting-card rounded-xl p-3 sm:p-4">
        <ThreadProfileSvg
          kind="trapezoid30"
          title={active.label}
          P={active.geom.P}
          ac={active.geom.ac}
          H1={active.geom.H1}
          h3={active.geom.h3}
          d={active.geom.d}
          d2={active.geom.d2}
          d3={active.geom.d3}
          D1={active.geom.D1}
          D4={active.geom.D4}
        />
      </div>

      <div className="md:hidden space-y-2">
        {rows.map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setSelectedKey(r.key)}
            className={`w-full text-left drafting-card rounded-xl p-3 space-y-1 text-xs cursor-pointer font-mono tabular-nums ${
              r.key === selectedKey ? '!border-[#008fa8] !bg-[#e6f9fd]/70' : ''
            }`}
          >
            <div className="flex justify-between font-extrabold text-[#1e1d19]">
              <span>{r.label}</span>
              <span className="text-[#094754]">Отв. D₁=Ø{r.geom.D1.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-3 gap-1 text-[11px] text-[#35342f]">
              <div>d₂={r.geom.d2.toFixed(2)}</div>
              <div>d₃={r.geom.d3.toFixed(2)}</div>
              <div>D₄={r.geom.D4.toFixed(2)}</div>
            </div>
            <div className="text-[10.5px] text-[#5c564a]">
              H₁={r.geom.H1.toFixed(2)} · h₃={r.geom.h3.toFixed(2)} · зазор ac={r.geom.ac} мм
            </div>
          </button>
        ))}
      </div>

      <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs tabular-nums">
          <thead>
            <tr className="bg-[#e8e1d1]/75 border-b border-[#8f8778] text-[#2f2e29]">
              <th className="py-2.5 px-3 font-bold">Обозначение</th>
              <th className="py-2.5 px-3 font-bold">Зазор ac</th>
              <th className="py-2.5 px-3 font-bold">Наружн. d</th>
              <th className="py-2.5 px-3 font-bold">Средний d₂=D₂</th>
              <th className="py-2.5 px-3 font-bold">Дно болта d₃</th>
              <th className="py-2.5 px-3 font-bold">Отверстие D₁</th>
              <th className="py-2.5 px-3 font-bold">Дно гайки D₄</th>
              <th className="py-2.5 px-3 font-bold">Глубина h₃</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d4ccb9] font-mono">
            {rows.map((r) => (
              <tr
                key={r.key}
                onClick={() => setSelectedKey(r.key)}
                className={`cursor-pointer transition-colors ${
                  r.key === selectedKey ? 'bg-[#d8f4fa]/75 font-semibold' : 'hover:bg-[#ede7d8]/55'
                }`}
              >
                <td className="py-2 px-3 font-extrabold text-[#1e1d19]">{r.label}</td>
                <td className="py-2 px-3">{r.geom.ac.toFixed(2)}</td>
                <td className="py-2 px-3">{r.geom.d.toFixed(2)}</td>
                <td className="py-2 px-3 text-[#991b1b]">{r.geom.d2.toFixed(2)}</td>
                <td className="py-2 px-3 text-[#b45309]">{r.geom.d3.toFixed(2)}</td>
                <td className="py-2 px-3 font-bold text-[#094754]">{r.geom.D1.toFixed(2)}</td>
                <td className="py-2 px-3">{r.geom.D4.toFixed(2)}</td>
                <td className="py-2 px-3">{r.geom.h3.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function UnifiedInchPanel({ query }: FilterProps) {
  const q = query.trim().toLowerCase();
  const rows = UNIFIED_INCH_CATALOG.filter(
    (r) => !q || `${r.designation} ${r.series} ${r.tpi} ${r.dMajorMm} ${r.drillMm}`.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-3">
      <div className="text-xs text-[#434038] leading-relaxed">
        Американская унифицированная резьба <strong>UNC (крупная) / UNF (мелкая)</strong> по ASME B1.1 (угол профиля <strong>60°</strong>, стандартные классы посадки <strong>2A</strong> болт / <strong>2B</strong> гайка).
      </div>

      <div className="md:hidden space-y-2">
        {rows.map((r) => (
          <div key={`${r.designation}-${r.series}`} className="drafting-card rounded-xl p-3 space-y-1 text-xs font-mono tabular-nums">
            <div className="flex justify-between font-extrabold text-[#1e1d19]">
              <span>{r.designation} {r.series}</span>
              <span className="text-[#146c32]">Сверло Ø{r.drillMm}</span>
            </div>
            <div className="text-[11px] text-[#35342f]">
              P={r.pitchMm.toFixed(3)} мм ({r.tpi} TPI) · d=Ø{r.dMajorMm.toFixed(3)} · d₂=Ø{r.dPitchMm.toFixed(3)}
            </div>
            <div className="text-[11px] text-[#094754]">
              Отв. D₁ (2B): {r.dMinorIntMinMm.toFixed(3)}…{r.dMinorIntMaxMm.toFixed(3)} мм
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs tabular-nums">
          <thead>
            <tr className="bg-[#e8e1d1]/75 border-b border-[#8f8778] text-[#2f2e29]">
              <th className="py-2.5 px-3 font-bold">Обозначение</th>
              <th className="py-2.5 px-3 font-bold">Серия</th>
              <th className="py-2.5 px-3 font-bold">TPI / Шаг P (мм)</th>
              <th className="py-2.5 px-3 font-bold">Наружный d</th>
              <th className="py-2.5 px-3 font-bold">Средний d₂</th>
              <th className="py-2.5 px-3 font-bold">Отверстие D₁ (2B min…max)</th>
              <th className="py-2.5 px-3 font-bold">Сверло (мм)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d4ccb9] font-mono">
            {rows.map((r) => (
              <tr key={`${r.designation}-${r.series}`} className="hover:bg-[#ede7d8]/55">
                <td className="py-2 px-3 font-extrabold text-[#1e1d19]">{r.designation}</td>
                <td className="py-2 px-3 font-bold text-[#094754]">{r.series}</td>
                <td className="py-2 px-3">{r.tpi} · {r.pitchMm.toFixed(3)}</td>
                <td className="py-2 px-3">{r.dMajorMm.toFixed(3)}</td>
                <td className="py-2 px-3 text-[#991b1b]">{r.dPitchMm.toFixed(3)}</td>
                <td className="py-2 px-3">{r.dMinorIntMinMm.toFixed(3)}…{r.dMinorIntMaxMm.toFixed(3)}</td>
                <td className="py-2 px-3 font-bold text-[#146c32]">Ø{r.drillMm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TaperPipePanel({ query }: FilterProps) {
  const q = query.trim().toLowerCase();
  const rows = TAPER_PIPE_CATALOG.filter(
    (r) => !q || `${r.size} ${r.standard} ${r.tpi} ${r.drillMm}`.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-3">
      <div className="drafting-card rounded-xl p-3.5 text-xs text-[#282722] leading-relaxed space-y-1">
        <div className="font-bold text-[#1e1d19]">Конические герметичные трубные резьбы (конусность 1:16, угол уклона 1°47&apos;24&quot;)</div>
        <div className="font-mono text-[11.5px] text-[#094754]">
          Для FANUC G76: конусность R = ±(L_хода / 32) на радиус (знак зависит от направления конуса к шпинделю).
        </div>
      </div>

      <div className="md:hidden space-y-2">
        {rows.map((r) => (
          <div key={r.size} className="drafting-card rounded-xl p-3 space-y-1 text-xs font-mono tabular-nums">
            <div className="flex justify-between font-extrabold text-[#1e1d19]">
              <span>{r.size} · {r.standard}</span>
              <span className="text-[#146c32]">Сверло Ø{r.drillMm}</span>
            </div>
            <div className="text-[11px] text-[#35342f]">
              {r.tpi} TPI (P={r.pitchMm}) · Осн. пл.: Ø{r.dGaugePlaneMm.toFixed(3)} на L={r.gaugePlaneLenMm} мм
            </div>
            <div className="font-sans text-[11px] text-[#5c564a]">{r.taperNote}</div>
          </div>
        ))}
      </div>

      <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs tabular-nums">
          <thead>
            <tr className="bg-[#e8e1d1]/75 border-b border-[#8f8778] text-[#2f2e29]">
              <th className="py-2.5 px-3 font-bold">Размер</th>
              <th className="py-2.5 px-3 font-bold">Стандарт</th>
              <th className="py-2.5 px-3 font-bold">TPI / Шаг P</th>
              <th className="py-2.5 px-3 font-bold">Ø в осн. плоскости</th>
              <th className="py-2.5 px-3 font-bold">Длина до осн. пл.</th>
              <th className="py-2.5 px-3 font-bold">Сверло (цилиндр.)</th>
              <th className="py-2.5 px-3 font-bold">Примечание</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d4ccb9] font-mono">
            {rows.map((r) => (
              <tr key={r.size} className="hover:bg-[#ede7d8]/55">
                <td className="py-2 px-3 font-extrabold text-[#1e1d19]">{r.size}</td>
                <td className="py-2 px-3">{r.standard}</td>
                <td className="py-2 px-3">{r.tpi} · {r.pitchMm.toFixed(3)}</td>
                <td className="py-2 px-3">{r.dGaugePlaneMm.toFixed(3)}</td>
                <td className="py-2 px-3">{r.gaugePlaneLenMm.toFixed(2)} мм</td>
                <td className="py-2 px-3 font-bold text-[#146c32]">Ø{r.drillMm}</td>
                <td className="py-2 px-3 font-sans text-[#4e4d46]">{r.taperNote}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FormulasConstantsPanel({ query }: FilterProps) {
  const q = query.trim().toLowerCase();

  return (
    <div className="space-y-4">
      {THREAD_FORMULAS_SHEET.map((section) => {
        const rows = section.rows.filter(
          (r) => !q || `${r.symbol} ${r.name} ${r.formula} ${r.constant} ${r.note}`.toLowerCase().includes(q)
        );
        if (rows.length === 0) return null;

        return (
          <section key={section.group} className="space-y-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#1e1d19]">{section.group}</h3>
              <p className="text-[11px] font-mono text-[#5c564a]">{section.standard}</p>
            </div>

            <div className="md:hidden space-y-2">
              {rows.map((r) => (
                <div key={r.symbol} className="drafting-card rounded-xl p-3 space-y-1 text-xs">
                  <div className="flex flex-wrap justify-between gap-1 border-b border-[#d4ccb9] pb-1">
                    <span className="font-mono font-extrabold text-[#094754]">{r.symbol}</span>
                    <span className="font-mono font-bold text-[#b45309]">{r.constant}</span>
                  </div>
                  <div className="font-bold text-[#1e1d19]">{r.name}</div>
                  <div className="font-mono text-[11.5px] bg-[#f3ede0] px-2 py-1 rounded border border-[#c8c0ae] text-[#1e1d19]">
                    {r.formula}
                  </div>
                  <div className="text-[11px] text-[#4e4d46] leading-snug">{r.note}</div>
                </div>
              ))}
            </div>

            <div className="hidden md:block drafting-card rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#e8e1d1]/75 border-b border-[#8f8778] text-[#2f2e29]">
                    <th className="py-2 px-3 font-bold whitespace-nowrap">Обозн.</th>
                    <th className="py-2 px-3 font-bold">Величина</th>
                    <th className="py-2 px-3 font-bold">Формула</th>
                    <th className="py-2 px-3 font-bold">Константа / Коэф.</th>
                    <th className="py-2 px-3 font-bold">Применение</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d4ccb9]">
                  {rows.map((r) => (
                    <tr key={r.symbol} className="hover:bg-[#ede7d8]/55">
                      <td className="py-2 px-3 font-mono font-extrabold text-[#094754] whitespace-nowrap">{r.symbol}</td>
                      <td className="py-2 px-3 font-semibold text-[#1e1d19]">{r.name}</td>
                      <td className="py-2 px-3 font-mono text-[#1e1d19]">{r.formula}</td>
                      <td className="py-2 px-3 font-mono font-bold text-[#b45309]">{r.constant}</td>
                      <td className="py-2 px-3 text-[#4e4d46]">{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

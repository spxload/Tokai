import { useMemo, useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import { METRIC_THREAD_CATALOG } from '../../data/reference/threadsCatalog';
import {
  calculateMetricThread,
  EXTERNAL_TOL_SPECS,
  INTERNAL_TOL_SPECS,
  type ExternalTolClass,
  type InternalTolClass,
} from '../../math/threadStandards';
import { ThreadProfileSvg } from './ThreadProfileSvg';
import {
  FormulasConstantsPanel,
  PipeGPanel,
  TaperPipePanel,
  TrapezoidalPanel,
  UnifiedInchPanel,
} from './ThreadsOtherStandards';

type ThreadStandardTab = 'metric' | 'pipeG' | 'trapezoid' | 'unified' | 'taper' | 'formulas';
type MetricTableScope = 'coarse' | 'allPitches' | 'swiss';

interface Props {
  ctx: ResolvedContext;
  query: string;
}

const EXT_CLASSES: ExternalTolClass[] = ['6g', '6h', '4h', '5g6g', '4g6g', '6f', '6e', '8g'];
const INT_CLASSES: InternalTolClass[] = ['6H', '5H', '4H5H', '5H6H', '7H', '6G', '7G'];

function f3(v: number): string {
  return v.toFixed(3);
}

export function ThreadsReferencePanel({ ctx, query }: Props) {
  const [stdTab, setStdTab] = useState<ThreadStandardTab>('metric');

  // Metric interactive state — defaults to M6x1 (or M3x0.5 for Sowin Swiss lathe!)
  const [diameter, setDiameter] = useState<number>(() =>
    ctx.machine.id === 'sowin-sz-205e2' ? 3 : 8
  );
  const [pitch, setPitch] = useState<number>(() =>
    ctx.machine.id === 'sowin-sz-205e2' ? 0.5 : 1.25
  );
  const [extClass, setExtClass] = useState<ExternalTolClass>('6g');
  const [intClass, setIntClass] = useState<InternalTolClass>('6H');
  const [roundedRoot, setRoundedRoot] = useState<boolean>(true);
  const [tableScope, setTableScope] = useState<MetricTableScope>('allPitches');

  const catalogMatch = useMemo(
    () => METRIC_THREAD_CATALOG.find((item) => Math.abs(item.d - diameter) < 0.001) ?? null,
    [diameter]
  );

  const availablePitches = useMemo(() => {
    if (!catalogMatch) return [pitch];
    return [catalogMatch.coarsePitch, ...catalogMatch.finePitches];
  }, [catalogMatch, pitch]);

  const calc = useMemo(
    () => calculateMetricThread(diameter, pitch, extClass, intClass),
    [diameter, pitch, extClass, intClass]
  );

  const q = query.trim().toLowerCase();

  const metricRows = useMemo(() => {
    const list: { d: number; P: number; isCoarse: boolean; swiss: boolean }[] = [];
    for (const item of METRIC_THREAD_CATALOG) {
      if (tableScope === 'swiss' && !item.swissCommon) continue;
      list.push({ d: item.d, P: item.coarsePitch, isCoarse: true, swiss: !!item.swissCommon });
      if (tableScope !== 'coarse') {
        for (const fp of item.finePitches) {
          list.push({ d: item.d, P: fp, isCoarse: false, swiss: !!item.swissCommon });
        }
      }
    }
    return list
      .filter((row) => {
        if (!q) return true;
        const label = `m${row.d} m${row.d}x${row.P} m${row.d}×${row.P} ${row.d} ${row.P}`;
        return label.toLowerCase().includes(q);
      })
      .map((row) => ({
        ...row,
        res: calculateMetricThread(row.d, row.P, extClass, intClass),
      }));
  }, [tableScope, q, extClass, intClass]);

  const handleSelectDiameter = (newD: number) => {
    setDiameter(newD);
    const entry = METRIC_THREAD_CATALOG.find((m) => Math.abs(m.d - newD) < 0.001);
    if (entry) {
      setPitch(entry.coarsePitch);
    }
  };

  return (
    <div className="space-y-4 min-w-0">
      {/* Sub-navigation across all thread standards */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#eae3d3]/75 border border-[#8f8778] rounded-xl">
        {(
          [
            ['metric', 'Метрическая M (60°)'],
            ['pipeG', 'Трубная G (55°)'],
            ['trapezoid', 'Трапец. Tr (30°)'],
            ['unified', 'Дюймовая UNC/UNF'],
            ['taper', 'Конические R / NPT'],
            ['formulas', 'Константы и формулы'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setStdTab(id)}
            className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer border ${
              stdTab === id
                ? 'bg-[#1e1d19] border-[#1e1d19] text-[#faf7f0]'
                : 'bg-[#fbf8f0]/75 border-transparent text-[#3f3e38] hover:border-[#8f8778] hover:text-[#1f211d]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {stdTab === 'metric' && (
        <div className="space-y-4">
          {/* Interactive Controls: Diameter, Pitch, External & Internal Tolerances */}
          <div className="drafting-card rounded-xl p-3.5 sm:p-4 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              {/* Standard diameter select + custom input */}
              <div className="md:col-span-4 space-y-1">
                <label htmlFor="metric-d-select" className="block text-[11px] font-bold text-[#4e4d46]">
                  Номинальный диаметр (M1…M64 или свой)
                </label>
                <div className="flex gap-1.5">
                  <select
                    id="metric-d-select"
                    value={catalogMatch ? String(catalogMatch.d) : 'custom'}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v)) handleSelectDiameter(v);
                    }}
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-[#fffdf7] border border-[#8a8273] font-mono text-xs font-bold text-[#1e1d19] focus:outline-none focus:border-[#008fa8]"
                  >
                    {METRIC_THREAD_CATALOG.map((m) => (
                      <option key={m.d} value={m.d}>
                        M{m.d} (крупн. {m.coarsePitch})
                      </option>
                    ))}
                    {!catalogMatch && <option value="custom">Свой Ø{diameter}</option>}
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    max="300"
                    aria-label="Свой диаметр в мм"
                    value={diameter}
                    onChange={(e) => {
                      const v = Number.parseFloat(e.target.value);
                      if (Number.isFinite(v) && v >= 0.5 && v <= 300) setDiameter(v);
                    }}
                    className="w-20 px-2 py-2 rounded-lg bg-[#fffdf7] border border-[#8a8273] font-mono text-xs font-bold text-[#1e1d19] tabular-nums focus:outline-none focus:border-[#008fa8]"
                  />
                </div>
              </div>

              {/* Pitch buttons + custom input */}
              <div className="md:col-span-4 space-y-1">
                <span className="block text-[11px] font-bold text-[#4e4d46]">
                  Шаг резьбы P (мм)
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  {availablePitches.map((p, i) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPitch(p)}
                      className={`px-2 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer ${
                        Math.abs(pitch - p) < 0.001
                          ? 'bg-[#baf3fc]/90 border-[#009cb8] text-[#094754]'
                          : 'bg-[#fbf8f0] border-[#9e9686] text-[#35342f] hover:border-[#1e1d19]'
                      }`}
                    >
                      {p}{i === 0 && catalogMatch ? ' осн.' : ''}
                    </button>
                  ))}
                  <input
                    type="number"
                    step="0.05"
                    min="0.15"
                    max="8"
                    aria-label="Свой шаг в мм"
                    value={pitch}
                    onChange={(e) => {
                      const v = Number.parseFloat(e.target.value);
                      if (Number.isFinite(v) && v >= 0.15 && v <= 8) setPitch(v);
                    }}
                    className="w-16 px-2 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8a8273] font-mono text-xs font-bold text-[#1e1d19] tabular-nums focus:outline-none focus:border-[#008fa8]"
                  />
                </div>
              </div>

              {/* Rounded vs Flat profile toggle */}
              <div className="md:col-span-4 space-y-1">
                <span className="block text-[11px] font-bold text-[#4e4d46]">
                  Профиль впадины болта на чертеже
                </span>
                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#eae3d3] border border-[#8f8778]">
                  <button
                    type="button"
                    onClick={() => setRoundedRoot(true)}
                    className={`px-2 py-1.5 rounded-md text-[11.5px] font-bold cursor-pointer transition-colors ${
                      roundedRoot
                        ? 'bg-[#1e1d19] text-[#faf7f0]'
                        : 'text-[#3f3e38] hover:text-[#1e1d19]'
                    }`}
                  >
                    С закруглением R
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoundedRoot(false)}
                    className={`px-2 py-1.5 rounded-md text-[11.5px] font-bold cursor-pointer transition-colors ${
                      !roundedRoot
                        ? 'bg-[#1e1d19] text-[#faf7f0]'
                        : 'text-[#3f3e38] hover:text-[#1e1d19]'
                    }`}
                  >
                    Без закругления
                  </button>
                </div>
              </div>
            </div>

            {/* External & Internal Tolerance Class Pickers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-[#cfc7b4]">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-1 text-[11px]">
                  <span className="font-bold text-[#78350f]">Наружная (болт / вал): {extClass}</span>
                  <span className="text-[#5c564a]">{EXTERNAL_TOL_SPECS[extClass].usage}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {EXT_CLASSES.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setExtClass(cls)}
                      className={`px-2.5 py-1 rounded-md font-mono text-xs font-bold border cursor-pointer transition-colors ${
                        extClass === cls
                          ? 'bg-[#fef3c7] border-[#b45309] text-[#78350f]'
                          : 'bg-[#fbf8f0] border-[#a8a090] text-[#434038] hover:border-[#1e1d19]'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-1 text-[11px]">
                  <span className="font-bold text-[#094754]">Внутренняя (гайка / отверстие): {intClass}</span>
                  <span className="text-[#5c564a]">{INTERNAL_TOL_SPECS[intClass].usage}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {INT_CLASSES.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setIntClass(cls)}
                      className={`px-2.5 py-1 rounded-md font-mono text-xs font-bold border cursor-pointer transition-colors ${
                        intClass === cls
                          ? 'bg-[#baf3fc] border-[#008fa8] text-[#094754]'
                          : 'bg-[#fbf8f0] border-[#a8a090] text-[#434038] hover:border-[#1e1d19]'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Technical Drawing */}
          <div className="drafting-card rounded-xl p-2.5 sm:p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2 px-1">
              <h2 className="text-sm sm:text-base font-extrabold text-[#1e1d19]">
                {calc.designation} — {calc.externalClass} / {calc.internalClass}
              </h2>
              <span className="font-mono text-[11px] text-[#5c564a] tabular-nums">
                H={f3(calc.H)} · H₁={f3(calc.H1)} · h₃={f3(calc.h3Rounded)} · R≥{f3(calc.rootRadiusMin)} мм
              </span>
            </div>
            <ThreadProfileSvg kind="metric60" calc={calc} roundedRoot={roundedRoot} />
          </div>

          {/* Complete Min/Max/Tolerance Cards: Bolt (External) & Nut (Internal) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* External Bolt */}
            <div className="drafting-card rounded-xl p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#cfc7b4] pb-2">
                <h3 className="text-sm font-extrabold text-[#78350f]">
                  Наружная резьба (болт) · {calc.externalClass}
                </h3>
                <span className="font-mono text-[11px] text-[#5c564a] tabular-nums">
                  es = {calc.extMajor.devUm} мкм
                </span>
              </div>

              <div className="divide-y divide-[#dfd8c7] text-xs font-mono tabular-nums">
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans font-bold text-[#1e1d19]">Наружный d</span>
                  <span className="col-span-4 font-bold text-[#1e1d19]">
                    {f3(calc.extMajor.max)}…{f3(calc.extMajor.min)}
                  </span>
                  <span className="col-span-3 text-right text-[11px] text-[#5c564a]">
                    Td={calc.extMajor.tolUm} мкм
                  </span>
                </div>
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans font-bold text-[#991b1b]">Средний d₂ (калибр)</span>
                  <span className="col-span-4 font-bold text-[#991b1b]">
                    {f3(calc.extPitch.max)}…{f3(calc.extPitch.min)}
                  </span>
                  <span className="col-span-3 text-right text-[11px] text-[#5c564a]">
                    Td₂={calc.extPitch.tolUm} мкм
                  </span>
                </div>
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans font-bold text-[#b45309]">Внутр. d₃ (с закругл.)</span>
                  <span className="col-span-4 font-bold text-[#b45309]">
                    {f3(calc.extMinorRounded.max)}…{f3(calc.extMinorRounded.min)}
                  </span>
                  <span className="col-span-3 text-right text-[11px] text-[#5c564a]">
                    R≥{f3(calc.rootRadiusMin)}
                  </span>
                </div>
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans text-[#4e4d46]">Внутр. d₁ (плоский)</span>
                  <span className="col-span-4 text-[#4e4d46]">
                    {f3(calc.extMinorFlat.max)}…{f3(calc.extMinorFlat.min)}
                  </span>
                  <span className="col-span-3 text-right text-[11px] text-[#5c564a]">
                    ном. {f3(calc.extMinorFlat.nom)}
                  </span>
                </div>
              </div>
            </div>

            {/* Internal Nut */}
            <div className="drafting-card rounded-xl p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#cfc7b4] pb-2">
                <h3 className="text-sm font-extrabold text-[#094754]">
                  Внутренняя резьба (гайка) · {calc.internalClass}
                </h3>
                <span className="font-mono text-[11px] text-[#5c564a] tabular-nums">
                  EI = +{calc.intMinor.devUm} мкм
                </span>
              </div>

              <div className="divide-y divide-[#dfd8c7] text-xs font-mono tabular-nums">
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans font-bold text-[#094754]">Внутр. D₁ (отверстие)</span>
                  <span className="col-span-4 font-bold text-[#094754]">
                    {f3(calc.intMinor.min)}…{f3(calc.intMinor.max)}
                  </span>
                  <span className="col-span-3 text-right text-[11px] text-[#5c564a]">
                    TD₁={calc.intMinor.tolUm} мкм
                  </span>
                </div>
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans font-bold text-[#991b1b]">Средний D₂ (калибр)</span>
                  <span className="col-span-4 font-bold text-[#991b1b]">
                    {f3(calc.intPitch.min)}…{f3(calc.intPitch.max)}
                  </span>
                  <span className="col-span-3 text-right text-[11px] text-[#5c564a]">
                    TD₂={calc.intPitch.tolUm} мкм
                  </span>
                </div>
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans font-bold text-[#1e1d19]">Наружный D (мин.)</span>
                  <span className="col-span-4 font-bold text-[#1e1d19]">
                    ≥ {f3(calc.intMajor.min)}
                  </span>
                  <span className="col-span-3 text-right text-[11px] text-[#5c564a]">
                    спр. {f3(calc.intMajor.maxRef)}
                  </span>
                </div>
                <div className="py-2 grid grid-cols-12 gap-1 items-baseline">
                  <span className="col-span-5 font-sans text-[#4e4d46]">Срезы вершин</span>
                  <span className="col-span-7 text-right text-[11px] text-[#4e4d46]">
                    H/8={f3(calc.crestFlatExt)} · H/4={f3(calc.crestFlatInt)} мм
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Practical Shop Floor Strip: Drills, CNC Turning Targets, 3-Wire Measurement */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="drafting-card rounded-xl p-3 space-y-1">
              <div className="text-[11px] font-bold text-[#146c32]">Сверло (режущий метчик)</div>
              <div className="font-mono text-lg font-extrabold text-[#1e1d19] tabular-nums">
                Ø {calc.tapDrillCutMm.toFixed(2)} мм
              </div>
              <div className="text-[11px] text-[#5c564a] font-mono tabular-nums">
                Поле D₁: {f3(calc.intMinor.min)}…{f3(calc.intMinor.max)}
              </div>
            </div>

            <div className="drafting-card rounded-xl p-3 space-y-1">
              <div className="text-[11px] font-bold text-[#094754]">Сверло (раскатник)</div>
              <div className="font-mono text-lg font-extrabold text-[#1e1d19] tabular-nums">
                Ø {calc.tapDrillFormMm.toFixed(2)} мм
              </div>
              <div className="text-[11px] text-[#5c564a]">
                Бесстружечное накатывание (d − 0.48·P)
              </div>
            </div>

            <div className="drafting-card rounded-xl p-3 space-y-1">
              <div className="text-[11px] font-bold text-[#b45309]">ЧПУ токарка / FANUC G76</div>
              <div className="font-mono text-xs font-bold text-[#1e1d19] tabular-nums leading-snug">
                Вал: Ø{f3(calc.blankTurnTargetMm)} · Отв: Ø{f3(calc.boreLatheTargetMm)}
              </div>
              <div className="text-[11px] font-mono text-[#5c564a] tabular-nums">
                Высота h₃ (радиус) = {f3(calc.fanucG76DepthRadiusMm)} мм
              </div>
            </div>

            <div className="drafting-card rounded-xl p-3 space-y-1">
              <div className="text-[11px] font-bold text-[#991b1b]">Контроль по 3 проволочкам</div>
              <div className="font-mono text-xs font-bold text-[#1e1d19] tabular-nums leading-snug">
                d_w = {f3(calc.threeWireBestMm)} мм
              </div>
              <div className="text-[11px] font-mono text-[#5c564a] tabular-nums">
                M = {f3(calc.threeWireOverMaxMm)}…{f3(calc.threeWireOverMinMm)} мм
              </div>
            </div>
          </div>

          {/* Full Searchable Metric Table (M1 .. M64) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#1e1d19]">
                Полная таблица метрических резьб ({extClass} / {intClass}) · {metricRows.length} поз.
              </h3>
              <div className="flex flex-wrap gap-1 p-0.5 bg-[#eae3d3] border border-[#8f8778] rounded-lg">
                {(
                  [
                    ['allPitches', 'Все шаги (M1–M64)'],
                    ['coarse', 'Только крупные'],
                    ['swiss', 'Мелкие Ø1–10'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTableScope(id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      tableScope === id
                        ? 'bg-[#1e1d19] text-[#faf7f0]'
                        : 'text-[#434038] hover:text-[#1e1d19]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile card list (zero horizontal overflow on iPhone) */}
            <div className="md:hidden space-y-2">
              {metricRows.map(({ d, P, isCoarse, res }) => {
                const isSel = Math.abs(d - diameter) < 0.001 && Math.abs(P - pitch) < 0.001;
                return (
                  <button
                    key={`${d}-${P}`}
                    type="button"
                    onClick={() => {
                      setDiameter(d);
                      setPitch(P);
                    }}
                    className={`w-full text-left drafting-card rounded-xl p-3 space-y-1.5 text-xs font-mono tabular-nums cursor-pointer ${
                      isSel ? '!border-[#008fa8] !bg-[#e6f9fd]/75' : ''
                    }`}
                  >
                    <div className="flex justify-between items-baseline">
                      <span className="font-extrabold text-[#1e1d19]">
                        {res.designation} {!isCoarse ? '(мелк.)' : ''}
                      </span>
                      <span className="font-bold text-[#146c32]">
                        Сверло Ø{res.tapDrillCutMm.toFixed(2)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#35342f]">
                      Болт d: {f3(res.extMajor.max)}…{f3(res.extMajor.min)} · d₂: {f3(res.extPitch.max)}…{f3(res.extPitch.min)}
                    </div>
                    <div className="text-[11px] text-[#094754]">
                      Гайка D₁: {f3(res.intMinor.min)}…{f3(res.intMinor.max)} · D₂: {f3(res.intPitch.min)}…{f3(res.intPitch.max)}
                    </div>
                    <div className="text-[10.5px] text-[#5c564a]">
                      d₃ (закругл.): {f3(res.extMinorRounded.max)}…{f3(res.extMinorRounded.min)} · h₃={f3(res.h3Rounded)}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Desktop engineering table */}
            <div className="hidden md:block drafting-card rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11.5px] tabular-nums">
                <thead>
                  <tr className="bg-[#e8e1d1]/80 border-b border-[#8f8778] text-[#2f2e29]">
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Резьба</th>
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Сверло (метч. / раскат.)</th>
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Наружн. d ({extClass})</th>
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Средний d₂ ({extClass})</th>
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Дно болта d₃</th>
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Средний D₂ ({intClass})</th>
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">Отверстие D₁ ({intClass})</th>
                    <th className="py-2.5 px-2.5 font-bold whitespace-nowrap">h₃ / Rₘᵢₙ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d4ccb9] font-mono">
                  {metricRows.map(({ d, P, isCoarse, res }) => {
                    const isSel = Math.abs(d - diameter) < 0.001 && Math.abs(P - pitch) < 0.001;
                    return (
                      <tr
                        key={`${d}-${P}`}
                        onClick={() => {
                          setDiameter(d);
                          setPitch(P);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSel ? 'bg-[#d8f4fa]/80 font-semibold' : 'hover:bg-[#ede7d8]/55'
                        }`}
                      >
                        <td className="py-2 px-2.5 font-extrabold text-[#1e1d19] whitespace-nowrap">
                          {res.designation}
                          {!isCoarse && <span className="ml-1 text-[10px] font-sans font-normal text-[#5c564a]">мелк.</span>}
                        </td>
                        <td className="py-2 px-2.5 whitespace-nowrap">
                          <span className="font-bold text-[#146c32]">Ø{res.tapDrillCutMm.toFixed(2)}</span>
                          <span className="text-[#5c564a]"> / {res.tapDrillFormMm.toFixed(2)}</span>
                        </td>
                        <td className="py-2 px-2.5 whitespace-nowrap">
                          {f3(res.extMajor.max)}…{f3(res.extMajor.min)}
                        </td>
                        <td className="py-2 px-2.5 text-[#991b1b] whitespace-nowrap">
                          {f3(res.extPitch.max)}…{f3(res.extPitch.min)}
                        </td>
                        <td className="py-2 px-2.5 text-[#b45309] whitespace-nowrap">
                          {f3(res.extMinorRounded.max)}…{f3(res.extMinorRounded.min)}
                        </td>
                        <td className="py-2 px-2.5 text-[#991b1b] whitespace-nowrap">
                          {f3(res.intPitch.min)}…{f3(res.intPitch.max)}
                        </td>
                        <td className="py-2 px-2.5 text-[#094754] font-bold whitespace-nowrap">
                          {f3(res.intMinor.min)}…{f3(res.intMinor.max)}
                        </td>
                        <td className="py-2 px-2.5 text-[#5c564a] whitespace-nowrap">
                          {f3(res.h3Rounded)} / {f3(res.rootRadiusMin)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {metricRows.length === 0 && (
                <div className="p-6 text-center text-xs text-[#5c564a]">
                  По запросу «{query}» резьб не найдено.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {stdTab === 'pipeG' && <PipeGPanel query={query} />}
      {stdTab === 'trapezoid' && <TrapezoidalPanel query={query} />}
      {stdTab === 'unified' && <UnifiedInchPanel query={query} />}
      {stdTab === 'taper' && <TaperPipePanel query={query} />}
      {stdTab === 'formulas' && <FormulasConstantsPanel query={query} />}
    </div>
  );
}

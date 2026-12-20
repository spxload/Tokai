import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { BlueprintViewport } from './BlueprintViewport';
import { CadInsertSvg } from './CadInsertSvg';
import { DraftingSvgDefs } from './DraftingPatterns';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

export function StageOffsetTable({ ctx, preset }: Props) {
  const m = ctx.machine;
  const defaultR = m.defaultNoseRadiusMm;
  const defaultTip = m.primaryTipNumber;

  const [ofgr, setOfgr] = useState<number>(defaultR);
  const [ofwr, setOfwr] = useState<number>(0);
  const [geomTip, setGeomTip] = useState<number>(defaultTip);
  const [wearTip, setWearTip] = useState<number>(0);
  const [tipParamOn, setTipParamOn] = useState<boolean>(true);
  const [wnpWearSource, setWnpWearSource] = useState<boolean>(false);

  useEffect(() => {
    setOfgr(m.defaultNoseRadiusMm);
    setOfwr(0);
    setGeomTip(m.primaryTipNumber);
    setWearTip(0);
    setTipParamOn(true);
    setWnpWearSource(false);
  }, [m.id, m.defaultNoseRadiusMm, m.primaryTipNumber]);

  useEffect(() => {
    if (!preset) return;
    if (preset.ofgrMm !== undefined) setOfgr(preset.ofgrMm);
    if (preset.ofwrMm !== undefined) setOfwr(preset.ofwrMm);
    if (preset.tip !== undefined) setGeomTip(preset.tip);
    if (preset.tipParamOn !== undefined) setTipParamOn(preset.tipParamOn);
    if (preset.wnpWearSource !== undefined) setWnpWearSource(preset.wnpWearSource);
  }, [preset]);

  const ofr = Number((ofgr + ofwr).toFixed(3));
  const selectedTip = wnpWearSource ? wearTip : geomTip;
  const effectiveTip = tipParamOn ? selectedTip : 0;
  const isPointMode = effectiveTip === 0 || effectiveTip === 9;
  const isNegativeR = ofr < 0;
  const isDanger = isPointMode || isNegativeR || ofr === 0;

  // Visual shift of insert relative to nominal line
  const nomY = 142;
  const insertCy = isNegativeR ? nomY + 16 : isPointMode ? nomY : nomY - 14;

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <span className="font-mono text-[11px] font-extrabold text-[#094754] tabular-nums">
          OFR = {ofgr.toFixed(2)} + ({ofwr.toFixed(2)}) = {ofr.toFixed(2)} мм
        </span>
      }
      bottomBar={
        <div className="space-y-2.5">
          {/* Interactive FANUC OFFSET inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 px-2.5 py-1.5 flex flex-col gap-1 text-xs">
              <div className="flex justify-between font-mono font-bold tabular-nums">
                <span className="text-[#3f3e38]">OFGR (Геометрия R)</span>
                <span className="text-[#096c80]">{ofgr.toFixed(2)} мм</span>
              </div>
              <input
                type="range"
                min={-0.2}
                max={0.4}
                step={0.05}
                value={ofgr}
                onChange={(e) => setOfgr(Number(e.target.value))}
                className="w-full accent-[#009cb8] cursor-pointer"
              />
            </label>

            <label className="rounded-lg border border-[#8f8778] bg-[#faf6ec]/70 px-2.5 py-1.5 flex flex-col gap-1 text-xs">
              <div className="flex justify-between font-mono font-bold tabular-nums">
                <span className="text-[#3f3e38]">OFWR (Износ R)</span>
                <span className={ofwr < 0 ? 'text-[#b91c1c]' : 'text-[#146c32]'}>
                  {ofwr >= 0 ? '+' : ''}
                  {ofwr.toFixed(2)} мм
                </span>
              </div>
              <input
                type="range"
                min={-0.3}
                max={0.2}
                step={0.05}
                value={ofwr}
                onChange={(e) => setOfwr(Number(e.target.value))}
                className="w-full accent-[#009cb8] cursor-pointer"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTipParamOn((v) => !v)}
              aria-pressed={tipParamOn}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                tipParamOn
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#fee2e2] border-[#dc2626] text-[#7f1d1d]'
              }`}
            >
              5009#5 TIP = {tipParamOn ? '1 (вкл)' : '0 (игнор T!)'}
            </button>

            <button
              type="button"
              onClick={() => setWnpWearSource((v) => !v)}
              aria-pressed={wnpWearSource}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                !wnpWearSource
                  ? 'bg-[#baf3fc]/80 border-[#0ea5c6] text-[#094754]'
                  : 'bg-[#fef3c7] border-[#d97706] text-[#78350f]'
              }`}
            >
              5002#7 WNP = {wnpWearSource ? `1 (из WEAR: T=${wearTip})` : `0 (из GEOM: T=${geomTip})`}
            </button>

            <button
              type="button"
              onClick={() => setGeomTip((t) => (t === defaultTip ? 0 : defaultTip))}
              className="px-2.5 py-1 rounded-lg text-xs font-bold border border-[#8f8778] bg-[#faf6ec]/75 text-[#1f211d] hover:bg-[#ebe4d4] cursor-pointer"
            >
              GEOM T: {geomTip} → {geomTip === defaultTip ? '0' : defaultTip}
            </button>
          </div>

          <div
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-start gap-2 ${
              isDanger
                ? 'bg-[#fee2e2]/80 border-[#dc2626] text-[#7f1d1d]'
                : 'bg-[#dcfce7]/75 border-[#16a34a] text-[#14532d]'
            }`}
          >
            {isDanger ? (
              <AlertTriangle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 leading-snug">
              {isNegativeR
                ? `ОПАСНО: суммарный OFR = ${ofr.toFixed(2)} мм < 0! Знак минус переворачивает ${m.outerContourComp} → ${m.demo.oppositeComp}.`
                : !tipParamOn
                ? 'ЛОВУШКА: 5009#5 TIP = 0! Стойка игнорирует колонку T и считает центр дуги начальной точкой — размер уйдёт на R без аварии.'
                : isPointMode
                ? `Внимание: активный код T=${effectiveTip} (0 или 9 = «инструмент это точка»). Направленная кромка не учитывается.`
                : `Всё верно: OFR = +${ofr.toFixed(2)} мм, активная вершина T=${effectiveTip} из ${wnpWearSource ? 'WEAR' : 'GEOM'}.`}
            </div>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 226"
        className="w-full h-auto block"
        role="img"
        aria-label="Схема расчёта OFR = OFGR + OFWR и активации номера вершины T"
      >
        <DraftingSvgDefs prefix="oft" />

        {/* Left half: Miniature FANUC OFFSET GEOM / WEAR screen card */}
        <g transform="translate(16, 16)">
          <rect x="0" y="0" width="232" height="190" rx="8" fill="#fbf8f0" stroke="#6b6457" strokeWidth="1.2" />
          <rect x="0" y="0" width="232" height="24" rx="8" fill="#e5decb" stroke="#6b6457" strokeWidth="1.1" />
          <text x="10" y="16" fontSize="10" fontWeight="900" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
            FANUC OFFSET · T0101
          </text>

          {/* GEOM row */}
          <rect
            x="10"
            y="34"
            width="212"
            height="48"
            rx="5"
            fill={!wnpWearSource ? '#e6f8fc' : '#f4efe4'}
            stroke={!wnpWearSource ? '#0ea5c6' : '#a8a090'}
          />
          <text x="18" y="50" fontSize="9.5" fontWeight="800" fill="#094754" fontFamily="IBM Plex Mono, monospace">
            GEOM (Геометрия)
          </text>
          <text x="18" y="69" fontSize="10.5" fontWeight="800" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
            OFGR = {ofgr.toFixed(2)} · T = {geomTip}
          </text>

          {/* WEAR row */}
          <rect
            x="10"
            y="90"
            width="212"
            height="48"
            rx="5"
            fill={wnpWearSource ? '#fef3c7' : '#f4efe4'}
            stroke={wnpWearSource ? '#d97706' : '#a8a090'}
          />
          <text x="18" y="106" fontSize="9.5" fontWeight="800" fill="#78350f" fontFamily="IBM Plex Mono, monospace">
            WEAR (Износ)
          </text>
          <text x="18" y="125" fontSize="10.5" fontWeight="800" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
            OFWR = {ofwr >= 0 ? '+' : ''}{ofwr.toFixed(2)} · T = {wearTip}
          </text>

          {/* Resulting sum */}
          <rect
            x="10"
            y="146"
            width="212"
            height="34"
            rx="5"
            fill={isDanger ? '#fee2e2' : '#dcfce7'}
            stroke={isDanger ? '#dc2626' : '#16a34a'}
          />
          <text
            x="116"
            y="167"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="900"
            fill={isDanger ? '#991b1b' : '#14532d'}
            fontFamily="IBM Plex Mono, monospace"
          >
            OFR = {ofr.toFixed(2)} · T_акт = {effectiveTip}
          </text>
        </g>

        {/* Right half: Live physical result on the workpiece */}
        <g transform="translate(264, 16)">
          <rect x="0" y="0" width="240" height="190" rx="8" fill="#fcf9f1" stroke="#6b6457" strokeWidth="1.2" />
          <text x="12" y="19" fontSize="10" fontWeight="800" fill="#3f3e38" fontFamily="IBM Plex Mono, monospace">
            Реальное положение резца ({m.outerContourComp})
          </text>

          {/* Workpiece body */}
          <polygon
            points={`14,182 14,${nomY} 162,${nomY} 214,182`}
            fill="url(#oft-steel)"
            stroke="#23221d"
            strokeWidth="1.2"
          />
          <polygon
            points={`14,182 14,${nomY} 162,${nomY} 214,182`}
            fill="url(#oft-hatch)"
            opacity="0.45"
          />
          {/* Nominal programmed line */}
          <line x1="14" y1={nomY} x2="218" y2={nomY} stroke="#16a34a" strokeWidth="1.6" strokeDasharray="4 3" />

          {/* Error gouge highlight if point mode or negative R */}
          {isDanger && (
            <rect
              x="34"
              y={nomY}
              width="130"
              height={isNegativeR ? 24 : 14}
              fill="url(#oft-error-hatch)"
              stroke="#dc2626"
              strokeWidth="1.2"
            />
          )}

          {/* Insert */}
          <CadInsertSvg
            cx={118}
            cy={insertCy}
            r={12}
            dirX={m.zAxisDirection === -1 ? -1 : 1}
            dirY={-1}
            danger={isDanger}
            compact
            showCenter
          />

          {/* Point P vs Center O marker */}
          <circle cx="118" cy={nomY} r="3.5" fill="#0284c7" stroke="#fff" strokeWidth="1.1" />
          <text x="128" y={nomY + 14} fontSize="9.5" fontWeight="900" fill="#0369a1" fontFamily="IBM Plex Mono, monospace">
            Линия контура
          </text>
          <text
            x="120"
            y="40"
            textAnchor="middle"
            fontSize="9.8"
            fontWeight="900"
            fill={isDanger ? '#b91c1c' : '#146c32'}
            fontFamily="IBM Plex Mono, monospace"
          >
            {isNegativeR
              ? '✕ Сторона перевернулась!'
              : isPointMode
              ? '✕ Центр O сел на контур (зарез R!)'
              : '✓ Дуга катится точно по контуру'}
          </text>
        </g>
      </svg>
    </BlueprintViewport>
  );
}

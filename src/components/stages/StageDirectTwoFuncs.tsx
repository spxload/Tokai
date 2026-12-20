import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset } from '../../data/lessonEngine/types';
import { resolveChamferDirectMode } from '../../math/directProg';
import { BlueprintViewport } from './BlueprintViewport';

interface Props {
  ctx: ResolvedContext;
  preset?: StagePreset;
}

export function StageDirectTwoFuncs({ preset }: Props) {
  const [p8134, setP8134] = useState<0 | 1>(1);
  const [p8137, setP8137] = useState<0 | 1>(0);
  const [p3453, setP3453] = useState<0 | 1>(1);
  const [p3405, setP3405] = useState<0 | 1>(0);

  useEffect(() => {
    if (!preset?.directBitVariant) return;
    if (preset.directBitVariant === 'A') {
      setP8134(1);
      setP8137(0);
      setP3453(1);
      setP3405(0);
    } else if (preset.directBitVariant === 'B') {
      setP8134(1);
      setP8137(0);
      setP3453(0);
      setP3405(1);
    } else {
      setP8134(0);
      setP8137(1);
      setP3453(0);
      setP3405(0);
    }
  }, [preset]);

  const mode = resolveChamferDirectMode({
    p8134_2_ccr: p8134,
    p8137_2_ndd: p8137,
    p3453_0_crd: p3453,
    p3405_4_ccr: p3405,
  });

  const applyPreset = (v: 'A' | 'B' | 'off') => {
    if (v === 'A') {
      setP8134(1);
      setP8137(0);
      setP3453(1);
      setP3405(0);
    } else if (v === 'B') {
      setP8134(1);
      setP8137(0);
      setP3453(0);
      setP3405(1);
    } else {
      setP8134(0);
      setP8137(1);
      setP3453(0);
      setP3405(0);
    }
  };

  return (
    <BlueprintViewport
      hide3dTab
      topExtra={
        <div className="inline-flex rounded-lg border border-[#7c7566] bg-[#faf6ec]/60 overflow-hidden divide-x divide-[#9a9282]">
          <button
            type="button"
            onClick={() => applyPreset('A')}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              mode.activeFunction === 'direct-programming' && p3405 === 0
                ? 'bg-[#a6edf7] text-[#053642]'
                : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
            }`}
          >
            Вариант A (,C ,A)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('B')}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              mode.activeFunction === 'chamfer-rounding' && p3405 === 1
                ? 'bg-[#a6edf7] text-[#053642]'
                : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
            }`}
          >
            Вариант B (C / MDI)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('off')}
            className={`px-2 py-1 text-[11px] font-bold cursor-pointer ${
              mode.activeFunction === 'disabled'
                ? 'bg-[#fecaca] text-[#7f1d1d]'
                : 'text-[#3c3b36] hover:bg-[#ebe4d4]'
            }`}
          >
            Опции выкл
          </button>
        </div>
      }
      bottomBar={
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => setP3453((v) => (v === 1 ? 0 : 1))}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${
                p3453 === 1
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#faf6ec]/80 border-[#8f8778] text-[#1f211d]'
              }`}
            >
              3453#0 CRD = {p3453}
            </button>
            <button
              type="button"
              onClick={() => setP3405((v) => (v === 1 ? 0 : 1))}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${
                p3405 === 1
                  ? 'bg-[#baf3fc]/80 border-[#0ea5c6] text-[#094754]'
                  : 'bg-[#faf6ec]/80 border-[#8f8778] text-[#1f211d]'
              }`}
            >
              3405#4 CCR = {p3405}
            </button>
            <button
              type="button"
              onClick={() => setP8134((v) => (v === 1 ? 0 : 1))}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${
                p8134 === 1
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#fee2e2] border-[#dc2626] text-[#7f1d1d]'
              }`}
            >
              8134#2 CCR = {p8134}
            </button>
            <button
              type="button"
              onClick={() => setP8137((v) => (v === 1 ? 0 : 1))}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${
                p8137 === 0
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#fef3c7] border-[#d97706] text-[#78350f]'
              }`}
            >
              8137#2 NDD = {p8137}
            </button>
          </div>

          <div
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold flex items-start gap-2 ${
              mode.conflictWarning
                ? 'bg-[#fef3c7]/85 border-[#d97706] text-[#78350f]'
                : 'bg-[#dcfce7]/75 border-[#16a34a] text-[#14532d]'
            }`}
          >
            {mode.conflictWarning ? (
              <AlertTriangle className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 leading-snug">
              <span className="font-mono font-extrabold mr-1.5">{mode.syntaxExample}</span>
              {mode.conflictWarning ??
                (mode.activeFunction === 'direct-programming'
                  ? 'Активно прямое программирование (только из памяти, не в MDI).'
                  : 'Активна функция фаски/скругления (работает в MDI, I/J/K свободны).')}
            </div>
          </div>
        </div>
      }
    >
      <svg
        viewBox="0 0 520 222"
        className="w-full h-auto block"
        role="img"
        aria-label="Схема переключения Функции 1 (Фаска 4.7) и Функции 2 (Прямое программирование 4.9)"
      >
        {/* Left block: Function 1 (4.7) */}
        <g transform="translate(16, 18)">
          <rect
            x="0"
            y="0"
            width="234"
            height="184"
            rx="8"
            fill={mode.activeFunction === 'chamfer-rounding' ? '#dcfce7' : '#faf6ec'}
            stroke={mode.activeFunction === 'chamfer-rounding' ? '#16a34a' : '#8f8778'}
            strokeWidth={mode.activeFunction === 'chamfer-rounding' ? 2 : 1.15}
          />
          <text x="12" y="22" fontSize="11" fontWeight="900" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
            Функция 1 · Разд. 4.7
          </text>
          <text x="12" y="38" fontSize="10" fontWeight="700" fill="#4e4d46">
            Фаска и скругление углов
          </text>
          <line x1="12" y1="48" x2="222" y2="48" stroke="#c7bfb0" />

          <text x="12" y="68" fontSize="10" fontWeight="700" fill="#14532d">✓ Фаска / радиус: Да</text>
          <text x="12" y="86" fontSize="10" fontWeight="700" fill="#991b1b">✕ Углы ,A и пересечения: Нет</text>
          <text x="12" y="104" fontSize="10" fontWeight="800" fill="#14532d">✓ Работа в MDI: Да!</text>
          <text x="12" y="122" fontSize="9.5" fontWeight="700" fill="#3f3e38">
            I, J, K свободны: {p3405 === 1 ? 'Да (CCR=1)' : 'Нет (заняты!)'}
          </text>

          <rect x="12" y="138" width="210" height="32" rx="5" fill="#fdfaf3" stroke="#9a9282" />
          <text x="117" y="158" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#094754" fontFamily="IBM Plex Mono, monospace">
            {p3405 === 1 ? 'X2.25 C0.05 ;' : 'X2.25 I-0.05 ;'}
          </text>
        </g>

        {/* Right block: Function 2 (4.9) */}
        <g transform="translate(270, 18)">
          <rect
            x="0"
            y="0"
            width="234"
            height="184"
            rx="8"
            fill={mode.activeFunction === 'direct-programming' ? '#dcfce7' : '#faf6ec'}
            stroke={mode.activeFunction === 'direct-programming' ? '#16a34a' : '#8f8778'}
            strokeWidth={mode.activeFunction === 'direct-programming' ? 2 : 1.15}
          />
          <text x="12" y="22" fontSize="11" fontWeight="900" fill="#1c1e1a" fontFamily="IBM Plex Mono, monospace">
            Функция 2 · Разд. 4.9
          </text>
          <text x="12" y="38" fontSize="10" fontWeight="700" fill="#4e4d46">
            Прямое программирование
          </text>
          <line x1="12" y1="48" x2="222" y2="48" stroke="#c7bfb0" />

          <text x="12" y="68" fontSize="10" fontWeight="700" fill="#14532d">✓ Фаска ,C и радиус ,R: Да</text>
          <text x="12" y="86" fontSize="10" fontWeight="800" fill="#14532d">✓ Угол ,A и поиск излома: Да!</text>
          <text x="12" y="104" fontSize="10" fontWeight="800" fill="#991b1b">✕ Работа в MDI: НЕТ (только MEM)</text>
          <text x="12" y="122" fontSize="9.5" fontWeight="700" fill="#096c80">
            3453#0 CRD → прямо в SETTING!
          </text>

          <rect x="12" y="138" width="210" height="32" rx="5" fill="#fdfaf3" stroke="#9a9282" />
          <text x="117" y="158" textAnchor="middle" fontSize="10" fontWeight="900" fill="#094754" fontFamily="IBM Plex Mono, monospace">
            X2.98 Z4.35 ,A22.5 ;
          </text>
        </g>

        {/* Center active indicator arrow */}
        <circle cx="260" cy="110" r="14" fill="#00b4d2" stroke="#053642" strokeWidth="1.4" />
        <text x="260" y="114" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff" fontFamily="IBM Plex Mono, monospace">
          {mode.activeFunction === 'direct-programming' ? '→' : mode.activeFunction === 'chamfer-rounding' ? '←' : '✕'}
        </text>
      </svg>
    </BlueprintViewport>
  );
}

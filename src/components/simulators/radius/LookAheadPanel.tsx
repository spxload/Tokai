import { useState } from 'react';
import { evaluateLookAheadRule } from '../../../math/radiusComp';

export function LookAheadPanel() {
  const [param19625, setParam19625] = useState<number>(3);
  const [nonMotionCount, setNonMotionCount] = useState<number>(2);
  const lookAhead = evaluateLookAheadRule(param19625, nonMotionCount);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-3">
        <div className="text-xs font-medium text-slate-700">
          Окно предчтения стойки: N = {lookAhead.param19625} кадров (формула (N − 3) ≥ M)
        </div>
        <div className="flex flex-wrap gap-2 p-4 rounded-lg border border-slate-200 bg-slate-50">
          {Array.from({ length: lookAhead.param19625 }).map((_, i) => {
            const isNonMotion = i >= 1 && i <= lookAhead.nonMotionBlocks;
            return (
              <div
                key={i}
                className={`px-3 py-2.5 rounded-md border font-mono text-xs min-w-[78px] text-center ${
                  isNonMotion
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-white border-sky-300 text-sky-900'
                }`}
              >
                <div className="font-semibold">{isNonMotion ? (i % 2 === 1 ? 'M8' : '#100=') : 'G1 X/Z'}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{isNonMotion ? 'без хода' : 'движение'}</div>
              </div>
            );
          })}
        </div>
        <div
          className={`p-3.5 rounded-lg border text-xs ${
            lookAhead.isValid ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="font-mono font-semibold">
            ({lookAhead.param19625} − 3) = {lookAhead.maxAllowedNonMotion} {lookAhead.isValid ? '≥' : '<'} M ({lookAhead.nonMotionBlocks}) ·{' '}
            {lookAhead.isValid ? 'НОРМА' : 'СРЫВ ВЕКТОРА / PS0033'}
          </div>
          <p className="mt-1">{lookAhead.consequence}</p>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <label className="block space-y-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700">Параметр 19625 (N, кадров)</span>
            <span className="font-mono tabular-nums font-semibold">{param19625}</span>
          </div>
          <input type="range" min={3} max={8} step={1} value={param19625} onChange={(e) => setParam19625(Number(e.target.value))} className="w-full accent-sky-600" />
        </label>
        <label className="block space-y-1">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-700">Кадров без движения подряд (M)</span>
            <span className="font-mono tabular-nums font-semibold">{nonMotionCount}</span>
          </div>
          <input type="range" min={0} max={6} step={1} value={nonMotionCount} onChange={(e) => setNonMotionCount(Number(e.target.value))} className="w-full accent-amber-600" />
        </label>
      </div>
    </div>
  );
}

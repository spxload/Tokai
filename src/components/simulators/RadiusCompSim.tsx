import { useState } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import { UndercutPanel } from './radius/UndercutPanel';
import { StartupPanel } from './radius/StartupPanel';
import { LookAheadPanel } from './radius/LookAheadPanel';
import { CollisionPanel } from './radius/CollisionPanel';

interface Props {
  ctx: ResolvedContext;
}

type SimTab = 'undercut' | 'startup' | 'lookahead' | 'collision';

const TABS: [SimTab, string][] = [
  ['undercut', '1. Недорез G40/G41'],
  ['startup', '2. Пуск A/B/C (5003)'],
  ['lookahead', '3. Предчтение (19625)'],
  ['collision', '4. Сектор PS0041'],
];

export function RadiusCompSim({ ctx }: Props) {
  const [tab, setTab] = useState<SimTab>('undercut');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-slate-500">
          {ctx.machine.shortName} · {ctx.machine.outerContourComp} · T={ctx.machine.primaryTipNumber}
        </span>
      </div>

      {tab === 'undercut' && <UndercutPanel ctx={ctx} />}
      {tab === 'startup' && <StartupPanel ctx={ctx} />}
      {tab === 'lookahead' && <LookAheadPanel />}
      {tab === 'collision' && <CollisionPanel />}
    </div>
  );
}

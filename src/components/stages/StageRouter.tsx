import type { ReactNode } from 'react';
import type { ResolvedContext } from '../../types/cnc';
import type { StagePreset, StageType } from '../../data/lessonEngine/types';
import type { ViewportTheme3D } from '../../App';
import { StageOrientation } from './StageOrientation';
import { StageUndercut } from './StageUndercut';
import { StageG41Rule } from './StageG41Rule';
import { StageStartup } from './StageStartup';
import { StageLookAhead } from './StageLookAhead';
import { StageCollision } from './StageCollision';
import { StageProgramPlay } from './StageProgramPlay';
import { StageAxesMirror } from './StageAxesMirror';
import { StageOffsetTable } from './StageOffsetTable';
import { StageEightTips } from './StageEightTips';
import { StageTwoEdges } from './StageTwoEdges';
import { StageDirectTwoFuncs } from './StageDirectTwoFuncs';
import { StageDirectFormats } from './StageDirectFormats';
import { StageDirectBurr } from './StageDirectBurr';
import { StageDirectAlarms } from './StageDirectAlarms';

interface Props {
  stageType: StageType;
  ctx: ResolvedContext;
  preset?: StagePreset;
  theme3D: ViewportTheme3D;
  onChangeTheme3D: (theme: ViewportTheme3D) => void;
  /** 826 4-row comparison table docked cleanly inside the right cockpit column */
  comparisonTable: ReactNode;
}

export function StageRouter({
  stageType,
  ctx,
  preset,
  theme3D,
  onChangeTheme3D,
  comparisonTable,
}: Props) {
  if (stageType === 'orientation') {
    return (
      <StageOrientation
        ctx={ctx}
        preset={preset}
        theme3D={theme3D}
        onChangeTheme3D={onChangeTheme3D}
        comparisonTable={comparisonTable}
      />
    );
  }

  if (stageType === 'undercut') {
    return (
      <StageUndercut
        ctx={ctx}
        preset={preset}
        theme3D={theme3D}
        onChangeTheme3D={onChangeTheme3D}
        comparisonTable={comparisonTable}
      />
    );
  }

  const stageNode = (() => {
    switch (stageType) {
      case 'g41-rule':
        return (
          <StageG41Rule
            ctx={ctx}
            preset={preset}
            theme3D={theme3D}
            onChangeTheme3D={onChangeTheme3D}
          />
        );
      case 'startup':
        return <StageStartup ctx={ctx} preset={preset} />;
      case 'look-ahead':
        return <StageLookAhead ctx={ctx} preset={preset} />;
      case 'collision':
        return <StageCollision ctx={ctx} preset={preset} />;
      case 'program-play':
        return <StageProgramPlay ctx={ctx} preset={preset} />;
      case 'axes-mirror':
        return <StageAxesMirror ctx={ctx} preset={preset} />;
      case 'offset-table':
        return <StageOffsetTable ctx={ctx} preset={preset} />;
      case 'eight-tips':
        return <StageEightTips ctx={ctx} preset={preset} />;
      case 'two-edges':
        return <StageTwoEdges ctx={ctx} preset={preset} />;
      case 'direct-two-funcs':
        return <StageDirectTwoFuncs ctx={ctx} preset={preset} />;
      case 'direct-formats':
        return <StageDirectFormats ctx={ctx} preset={preset} />;
      case 'direct-burr':
        return <StageDirectBurr ctx={ctx} preset={preset} />;
      case 'direct-alarms':
        return <StageDirectAlarms ctx={ctx} preset={preset} />;
    }
  })();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
      <div className="lg:col-span-7 min-w-0">{stageNode}</div>
      <aside className="lg:col-span-5 min-w-0">{comparisonTable}</aside>
    </div>
  );
}

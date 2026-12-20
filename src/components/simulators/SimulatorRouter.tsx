import type { ResolvedContext, SimulatorId } from '../../types/cnc';
import { KinematicsSim } from './KinematicsSim';
import { RadiusCompSim } from './RadiusCompSim';
import { DirectProgSim } from './DirectProgSim';
import { CyclesG71Sim } from './CyclesG71Sim';
import { CssG96Sim } from './CssG96Sim';
import { FullPartSim } from './FullPartSim';

interface Props {
  simulatorId: SimulatorId;
  ctx: ResolvedContext;
}

export function SimulatorRouter({ simulatorId, ctx }: Props) {
  switch (simulatorId) {
    case 'kinematics':
      return <KinematicsSim ctx={ctx} />;
    case 'radius-comp':
      return <RadiusCompSim ctx={ctx} />;
    case 'direct-prog':
      return <DirectProgSim ctx={ctx} />;
    case 'cycles-g71':
      return <CyclesG71Sim ctx={ctx} />;
    case 'css-g96':
      return <CssG96Sim ctx={ctx} />;
    case 'full-part':
      return <FullPartSim ctx={ctx} />;
  }
}

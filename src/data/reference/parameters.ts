import type { ParameterDef } from '../../types/cnc';
import { RADIUS_COMP_PARAMS } from './params/radiusParams';
import { DIRECT_AND_CSS_PARAMS } from './params/directAndCssParams';
import { CYCLE_PARAMS } from './params/cycleParams';

export { BIT_SET_PRESETS } from './params/bitSetPresets';

export const PARAMETERS_DATA: ParameterDef[] = [
  ...RADIUS_COMP_PARAMS,
  ...DIRECT_AND_CSS_PARAMS,
  ...CYCLE_PARAMS,
];

import type { ResolvedContext } from '../../types/cnc';
import type { InteractiveLesson } from './types';
import { buildGeometrySteps } from './stepsGeometry';
import { buildCompensationSteps } from './stepsCompensation';

export function buildRadiusInteractiveLesson(ctx: ResolvedContext): InteractiveLesson {
  const m = ctx.machine;
  const d = m.demo;

  return {
    id: 'interactive-radius-comp',
    orderNumber: '02',
    blockLabel: 'Блок II · Точность контура',
    title: `Компенсация радиуса пластины (${m.outerContourComp} / G40)`,
    subtitle: `Пошаговый интерактивный разбор для ${m.shortName}: от геометрии пластины R${m.defaultNoseRadiusMm} до готовой чистовой программы без брака и ложных аварий.`,
    estimatedMinutes: 14,
    machineSummary: `${m.shortName} · +Z ${d.zPlusWord} · ${m.outerContourComp} · T=${m.primaryTipNumber} · R${m.defaultNoseRadiusMm}`,
    controllerSummary: ctx.controller.name,
    manualSourceLabel: 'B-64694RU-1/01 (5.2, 5.4) · B-64700RU/01 (5002–5010, 19607, 19625)',
    steps: [...buildGeometrySteps(ctx), ...buildCompensationSteps(ctx)],
  };
}

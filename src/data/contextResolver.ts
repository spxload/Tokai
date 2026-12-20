import type {
  ControllerId,
  MachineId,
  ManualCitation,
  ResolvedContext,
} from '../types/cnc';
import { CONTROLLER_REVISIONS } from './controllers/revisions';
import { MACHINE_PROFILES } from './machines/profiles';

function computePdfPageString(printedPage: string, offset: number | null): string {
  if (offset === null) {
    return 'сверить по PDF стойки';
  }
  const rangeMatch = printedPage.match(/^(\d+)[–-](\d+)$/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]) + offset;
    const end = Number(rangeMatch[2]) + offset;
    return `PDF ${start}–${end}`;
  }
  const singleMatch = printedPage.match(/^(\d+)$/);
  if (singleMatch) {
    return `PDF ${Number(singleMatch[1]) + offset}`;
  }
  return `PDF (сдвиг +${offset})`;
}

export function resolveCncContext(
  controllerId: ControllerId,
  machineId: MachineId
): ResolvedContext {
  const controller = CONTROLLER_REVISIONS[controllerId];
  const machine = MACHINE_PROFILES[machineId];

  const formatCitation = (citation: ManualCitation): string => {
    const manualMeta = controller.manuals[citation.manualId];
    const pdfStr = computePdfPageString(citation.printedPage, manualMeta?.pdfOffset ?? null);
    const parts: string[] = [citation.manualId];
    if (citation.section) parts.push(citation.section);
    if (citation.figureOrTable) parts.push(citation.figureOrTable);
    parts.push(`печ. ${citation.printedPage} (${pdfStr})`);
    if (citation.note) parts.push(citation.note);
    return parts.join(' · ');
  };

  return {
    controller,
    machine,
    formatCitation,
  };
}

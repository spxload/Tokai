import { CloudDownload, SlidersHorizontal } from 'lucide-react';
import type { AppView, ControllerId, MachineId, ResolvedContext } from '../../types/cnc';
import { CONTROLLER_LIST } from '../../data/controllers/revisions';
import { MACHINE_LIST } from '../../data/machines/profiles';
import { BookIconSvg, LatheHeaderIconSvg } from '../stages/DraftingPatterns';

interface Props {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  ctx: ResolvedContext;
  onSelectController: (id: ControllerId) => void;
  onSelectMachine: (id: MachineId) => void;
  onOpenContextModal: () => void;
  onOpenUpdateModal: () => void;
  hasUpdateAvailable: boolean;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'map', label: 'Курс' },
  { id: 'lesson', label: 'Тренажёр' },
  { id: 'reference', label: 'Справочник' },
];

export function TopBar({
  activeView,
  onNavigate,
  ctx,
  onSelectController,
  onSelectMachine,
  onOpenContextModal,
  onOpenUpdateModal,
  hasUpdateAvailable,
}: Props) {
  return (
    <div className="sticky top-0 z-30 w-full max-w-full overflow-x-clip bg-[#f4efe2]/88 backdrop-blur-[2px] border-b border-[#7c7566] safe-top safe-x">
      {/* Slim 1-row 826 Drafting Header */}
      <header className="max-w-6xl mx-auto px-3 sm:px-6 h-12 flex items-center justify-between gap-2 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="flex items-center gap-2 text-left cursor-pointer group min-w-0 shrink-0"
        >
          {/* 1-to-1 826 line-art lathe glyph */}
          <LatheHeaderIconSvg className="w-9 h-6 text-[#1c1e1a] shrink-0" />
          <span className="font-extrabold text-[#1f211d] tracking-tight text-sm sm:text-[15px] whitespace-nowrap">
            Токарный Атлас ЧПУ
          </span>
        </button>

        {/* Clean single-line navigation links */}
        <nav aria-label="Основная навигация" className="hidden md:flex items-center gap-6 shrink-0">
          {NAV_ITEMS.map((item) => {
            const active =
              activeView === item.id || (item.id === 'reference' && activeView === 'checklist');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap border-b-2 ${
                  active
                    ? 'text-[#1f211d] border-[#00a8c6]'
                    : 'text-[#4e4d46] border-transparent hover:text-[#1f211d]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right controls: compact machine button + updates + reference book icon */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenContextModal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#faf6ec]/60 border border-[#7c7566] text-xs font-bold text-[#1f211d] hover:border-[#35342f] transition-colors cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#008fa8]" />
            <span className="hidden sm:inline">{ctx.machine.shortName}</span>
            <span className="sm:hidden">Станок</span>
          </button>

          <button
            type="button"
            onClick={onOpenUpdateModal}
            aria-label={hasUpdateAvailable ? 'Доступно обновление приложения' : 'Проверить обновления'}
            title={hasUpdateAvailable ? 'Доступно обновление приложения' : 'Проверить обновления'}
            className={`relative p-1.5 rounded-lg border transition-colors cursor-pointer ${
              hasUpdateAvailable
                ? 'bg-[#baf3fc]/90 border-[#009cb8] text-[#0b4a57]'
                : 'bg-[#faf6ec]/60 border-[#7c7566] text-[#1f211d] hover:border-[#35342f]'
            }`}
          >
            <CloudDownload className="w-4 h-4" />
            {hasUpdateAvailable && (
              <span
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#008fa8] ring-2 ring-[#f4efe2]"
                aria-hidden="true"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate(activeView === 'reference' ? 'lesson' : 'reference')}
            aria-label="Справочник FANUC и параметры"
            title="Справочник FANUC и параметры"
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
              activeView === 'reference'
                ? 'bg-[#baf3fc]/85 border-[#009cb8] text-[#0b4a57]'
                : 'bg-[#faf6ec]/60 border-[#7c7566] text-[#1f211d] hover:border-[#35342f]'
            }`}
          >
            <BookIconSvg className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Ultra-compact Context Bar (Desktop inline, Mobile single tight row <= 15% sticky total) */}
      <div className="bg-[#eae3d3]/65 border-t border-[#9a9282] w-full">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-1.5 flex items-center justify-between gap-2 text-[11px] min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-initial">
            <div className="grid grid-cols-2 sm:inline-flex bg-[#faf6ec]/55 border border-[#8f8778] rounded-lg p-0.5 w-full sm:w-auto min-w-0">
              {MACHINE_LIST.map((m) => {
                const mobileLabel = m.shortName.includes('·')
                  ? m.shortName.split('·').slice(1).join('·').trim()
                  : m.shortName;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMachine(m.id)}
                    className={`px-1.5 sm:px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer text-[11px] leading-tight text-center ${
                      ctx.machine.id === m.id
                        ? 'bg-[#baf3fc]/85 text-[#094754] border border-[#12a6c2]'
                        : 'text-[#4e4d46] hover:text-[#1f211d] border border-transparent'
                    }`}
                  >
                    <span className="hidden sm:inline whitespace-nowrap">{m.shortName}</span>
                    <span className="sm:hidden whitespace-nowrap">{mobileLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:inline-flex bg-[#faf6ec]/55 border border-[#8f8778] rounded-lg p-0.5 shrink-0">
              {CONTROLLER_LIST.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectController(c.id)}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer text-[11px] ${
                    ctx.controller.id === c.id
                      ? 'bg-[#1f211d] text-[#faf7f0]'
                      : 'text-[#4e4d46] hover:text-[#1f211d]'
                  }`}
                >
                  {c.shortName}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 font-mono text-[11px] text-[#3f3e38] tabular-nums whitespace-nowrap">
            <span>Ø{ctx.machine.demo.stockDiameterMm} мм</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#146c32]">{ctx.machine.outerContourComp}</span>
            <span aria-hidden="true">·</span>
            <span>T={ctx.machine.primaryTipNumber}</span>
            <span aria-hidden="true">·</span>
            <span>R{ctx.machine.defaultNoseRadiusMm}</span>
          </div>

          {/* Mobile compact nav switch to Course/Lesson */}
          <div className="flex md:hidden items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(activeView === 'lesson' ? 'map' : 'lesson')}
              className="px-2 py-0.5 rounded-md bg-[#faf6ec]/65 border border-[#7c7566] font-semibold text-[11px] text-[#1f211d] whitespace-nowrap cursor-pointer"
            >
              {activeView === 'lesson' ? 'Курс' : 'Тренажёр'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

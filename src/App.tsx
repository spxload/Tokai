import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloudDownload, RefreshCw, X } from 'lucide-react';
import type { AppView, ControllerId, MachineId } from './types/cnc';
import type { LessonId } from './data/lessonEngine/types';
import { resolveCncContext } from './data/contextResolver';
import { TopBar } from './components/layout/TopBar';
import { ContextModal } from './components/layout/ContextModal';
import { UpdateModal } from './components/layout/UpdateModal';
import { CourseHomeView } from './components/views/CourseHomeView';
import { InteractiveLessonView } from './components/lesson/InteractiveLessonView';
import { ReferenceView } from './components/views/ReferenceView';
import { LatheHeaderIconSvg } from './components/stages/DraftingPatterns';
import { registerNativeBackButton } from './services/nativeShell';
import {
  BAKED_APP_VERSION,
  checkForUpdates,
  getActiveAppVersion,
  getConfiguredGithubRepo,
  type UpdateCheckResult,
} from './services/updater';

const STORAGE_KEY = 'cnc_atlas_v3_state';

export type ViewportTheme3D = 'drafting' | 'dark';

interface PersistedState {
  controllerId: ControllerId;
  machineId: MachineId;
  activeLessonId: LessonId;
  stepByLesson: Record<string, number>;
  solvedQuizzes: string[];
  checkedSteps: number[];
  theme3D: ViewportTheme3D;
}

const VALID_LESSON_IDS: LessonId[] = [
  'lesson-01-kinematics',
  'interactive-radius-comp',
  'lesson-03-direct-prog',
];

function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error('empty');
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const activeLessonId =
      parsed.activeLessonId && VALID_LESSON_IDS.includes(parsed.activeLessonId)
        ? parsed.activeLessonId
        : 'lesson-01-kinematics';
    return {
      controllerId: parsed.controllerId ?? 'fanuc-0i-tf-plus',
      machineId: parsed.machineId ?? 'sowin-sz-205e2',
      activeLessonId,
      stepByLesson:
        parsed.stepByLesson && typeof parsed.stepByLesson === 'object'
          ? parsed.stepByLesson
          : {},
      solvedQuizzes: Array.isArray(parsed.solvedQuizzes) ? parsed.solvedQuizzes : [],
      checkedSteps: Array.isArray(parsed.checkedSteps) ? parsed.checkedSteps : [],
      theme3D: parsed.theme3D === 'dark' ? 'dark' : 'drafting',
    };
  } catch {
    return {
      controllerId: 'fanuc-0i-tf-plus',
      machineId: 'sowin-sz-205e2',
      activeLessonId: 'lesson-01-kinematics',
      stepByLesson: {},
      solvedQuizzes: [],
      checkedSteps: [],
      theme3D: 'drafting',
    };
  }
}

export default function App() {
  const initial = useMemo(() => loadState(), []);
  const [view, setView] = useState<AppView>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return 'lesson';
    }
    return 'map';
  });
  const [controllerId, setControllerId] = useState<ControllerId>(initial.controllerId);
  const [machineId, setMachineId] = useState<MachineId>(initial.machineId);
  const [activeLessonId, setActiveLessonId] = useState<LessonId>(initial.activeLessonId);
  const [stepByLesson, setStepByLesson] = useState<Record<string, number>>(initial.stepByLesson);
  const [solvedQuizzes, setSolvedQuizzes] = useState<string[]>(initial.solvedQuizzes);
  const [checkedSteps, setCheckedSteps] = useState<number[]>(initial.checkedSteps);
  const [theme3D, setTheme3D] = useState<ViewportTheme3D>(initial.theme3D);
  const [referenceQuery, setReferenceQuery] = useState<string>('');
  const [contextModalOpen, setContextModalOpen] = useState(false);

  // OTA Update state
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [currentVersion, setCurrentVersion] = useState<string>(BAKED_APP_VERSION);
  const [updateCheckResult, setUpdateCheckResult] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const ctx = useMemo(
    () => resolveCncContext(controllerId, machineId),
    [controllerId, machineId]
  );

  // Persist user progress locally
  useEffect(() => {
    const payload: PersistedState = {
      controllerId,
      machineId,
      activeLessonId,
      stepByLesson,
      solvedQuizzes,
      checkedSteps,
      theme3D,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [controllerId, machineId, activeLessonId, stepByLesson, solvedQuizzes, checkedSteps, theme3D]);

  const handleCheckUpdates = useCallback(async (repoOverride?: string) => {
    setCheckingUpdates(true);
    try {
      const ver = await getActiveAppVersion();
      setCurrentVersion(ver);
      const res = await checkForUpdates(repoOverride);
      setUpdateCheckResult(res);
      if (res.summary?.hasUpdate) {
        setBannerDismissed(false);
      }
    } finally {
      setCheckingUpdates(false);
    }
  }, []);

  // Silent auto-check on launch (1.8s delay so startup stays instant & 100% offline-safe)
  useEffect(() => {
    let active = true;
    void getActiveAppVersion().then((ver) => {
      if (active) setCurrentVersion(ver);
    });

    if (!getConfiguredGithubRepo()) return () => { active = false; };
    const timer = window.setTimeout(() => {
      if (!active) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void handleCheckUpdates();
    }, 1800);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [handleCheckUpdates]);

  // Android hardware Back button handling
  const backStateRef = useRef({ view, contextModalOpen, updateModalOpen });
  backStateRef.current = { view, contextModalOpen, updateModalOpen };

  useEffect(() => {
    return registerNativeBackButton(() => {
      const st = backStateRef.current;
      if (st.updateModalOpen) {
        setUpdateModalOpen(false);
        return true;
      }
      if (st.contextModalOpen) {
        setContextModalOpen(false);
        return true;
      }
      if (st.view !== 'map') {
        setView('map');
        return true;
      }
      return false;
    });
  }, []);

  const currentStepIndex = stepByLesson[activeLessonId] ?? 0;
  const hasUpdateAvailable = updateCheckResult?.summary?.hasUpdate === true;
  const latestRelease = updateCheckResult?.summary?.latest ?? null;

  const handleStartLessonStep = (lessonId: LessonId, idx: number) => {
    setActiveLessonId(lessonId);
    setStepByLesson((prev) => ({ ...prev, [lessonId]: idx }));
    setView('lesson');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeCurrentStep = (idx: number) => {
    setStepByLesson((prev) => ({ ...prev, [activeLessonId]: idx }));
  };

  const handleSolveQuiz = (quizId: string) => {
    setSolvedQuizzes((prev) => (prev.includes(quizId) ? prev : [...prev, quizId]));
  };

  const handleToggleChecklist = (step: number) => {
    setCheckedSteps((prev) =>
      prev.includes(step) ? prev.filter((s) => s !== step) : [...prev, step]
    );
  };

  const handleJumpToReference = (query: string) => {
    setReferenceQuery(query);
    setView('reference');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUpdateModal = () => {
    setUpdateModalOpen(true);
    if (!updateCheckResult && getConfiguredGithubRepo()) {
      void handleCheckUpdates();
    }
  };

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-clip flex flex-col text-[#1c1e1a] relative">
      {/* Unified fibrous cotton drafting paper grain across the entire interface (826 style) */}
      <div className="paper-grain-overlay" aria-hidden="true" />
      <TopBar
        activeView={view}
        onNavigate={(v) => {
          if (v === 'reference') setReferenceQuery('');
          setView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        ctx={ctx}
        onSelectController={setControllerId}
        onSelectMachine={setMachineId}
        onOpenContextModal={() => setContextModalOpen(true)}
        onOpenUpdateModal={handleOpenUpdateModal}
        hasUpdateAvailable={hasUpdateAvailable}
      />

      {/* Non-intrusive update banner when a newer GitHub release is detected */}
      {hasUpdateAvailable && latestRelease && !bannerDismissed && (
        <div className="w-full bg-[#daf5fb] border-b border-[#12a6c2] safe-x">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#094754]">
            <div className="flex items-center gap-2 min-w-0">
              <CloudDownload className="w-4 h-4 text-[#007a90] shrink-0" />
              <span className="font-semibold">
                Доступно обновление <span className="font-mono font-extrabold">{latestRelease.version}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setUpdateModalOpen(true)}
                className="px-2.5 py-1 rounded-md bg-[#008fa8] text-white font-bold hover:bg-[#00758a] transition-colors cursor-pointer"
              >
                Обновить
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Скрыть уведомление об обновлении"
                className="p-1 rounded-md text-[#094754] hover:bg-[#baf3fc] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 w-full min-w-0 px-3 sm:px-6 py-3 sm:py-5 safe-x">
        {view === 'map' && (
          <CourseHomeView
            ctx={ctx}
            activeLessonId={activeLessonId}
            stepByLesson={stepByLesson}
            solvedQuizIds={solvedQuizzes}
            onStartLessonStep={handleStartLessonStep}
            onOpenReference={() => setView('reference')}
          />
        )}

        {view === 'lesson' && (
          <InteractiveLessonView
            ctx={ctx}
            lessonId={activeLessonId}
            stepIndex={currentStepIndex}
            onChangeStep={handleChangeCurrentStep}
            solvedQuizIds={solvedQuizzes}
            onSolveQuiz={handleSolveQuiz}
            onBackToCourse={() => setView('map')}
            onJumpToReference={handleJumpToReference}
            theme3D={theme3D}
            onChangeTheme3D={setTheme3D}
          />
        )}

        {(view === 'reference' || view === 'checklist') && (
          <div className="max-w-5xl mx-auto">
            <ReferenceView
              ctx={ctx}
              initialQuery={referenceQuery}
              checkedSteps={checkedSteps}
              onToggleChecklist={handleToggleChecklist}
              onResetChecklist={() => setCheckedSteps([])}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-[#bdb4a3] bg-[#ebe4d4]/85 safe-bottom safe-x">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5b584f]">
          <div className="inline-flex items-center gap-2">
            <LatheHeaderIconSvg className="w-7 h-4.5 text-[#46453e] shrink-0" />
            <span>Токарный Атлас ЧПУ · {ctx.controller.name} · {ctx.machine.shortName}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] tabular-nums">
              +Z {ctx.machine.demo.zPlusWord} · {ctx.machine.outerContourComp} · T={ctx.machine.primaryTipNumber}
            </span>
            <button
              type="button"
              onClick={handleOpenUpdateModal}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#2d2b26] hover:text-[#007a90] underline decoration-[#9a9282] underline-offset-2 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${checkingUpdates ? 'animate-spin' : ''}`} />
              <span>{currentVersion} · Обновления</span>
            </button>
          </div>
        </div>
      </footer>

      <ContextModal
        open={contextModalOpen}
        onClose={() => setContextModalOpen(false)}
        ctx={ctx}
        onSelectController={setControllerId}
        onSelectMachine={setMachineId}
      />

      <UpdateModal
        open={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        currentVersion={currentVersion}
        checkResult={updateCheckResult}
        checking={checkingUpdates}
        onCheckNow={handleCheckUpdates}
      />
    </div>
  );
}

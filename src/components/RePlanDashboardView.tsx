import React, { lazy, Suspense, useCallback, useState } from 'react';
import { AlertTriangle, BookOpen, CalendarDays, BrainCircuit, Home, Plus, RotateCcw, Presentation, LibraryBig } from 'lucide-react';
import { DefenseLab } from '../defense/DefenseLab';
import { CourseDetailView } from './CourseDetailView';
import { CourseLibraryView } from './CourseLibraryView';
import { GlobalAddModal } from './GlobalAddModal';
import { GuidedRecoveryWizard } from './GuidedRecoveryWizard';
import { LearningDebtModal } from './LearningDebtModal';
import { UnifiedScheduleView } from './UnifiedScheduleView';
import { TodayDashboard } from './dashboard/TodayDashboard';
import { RecoveryPlanReview } from './recovery/RecoveryPlanReview';
import { SessionRecoveryFlow } from './recovery/SessionRecoveryFlow';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { FeedbackToast, ToastMessage } from './ui/FeedbackToast';
import { Course, CourseItem, LearningNode, ModelAdaptationLog, RecoverySimulation, SessionStatus, StudentProfile, StudentStateSnapshot, StudySession, Task, UnifiedScheduleItem } from '../types';
import { isNavItemActive, MainNavTab, transitionWorkflow } from '../workflow/workflow';
import { useCourseWorkflow } from '../workflow/useCourseWorkflow';

const KnowledgeHubView = lazy(async () => {
  const module = await import('./KnowledgeHubView');
  return { default: module.KnowledgeHubView };
});

interface RePlanDashboardViewProps {
  student: StudentProfile;
  courses: Course[];
  tasks: Task[];
  sessions: StudySession[];
  learningNodes: LearningNode[];
  stateSnapshot: StudentStateSnapshot;
  simulations: RecoverySimulation[];
  adaptationLogs: ModelAdaptationLog[];
  calendarSynced: boolean;
  isResetting: boolean;
  dataSource: 'loading' | 'server' | 'demo';
  onResetSeed: () => Promise<void>;
  onSyncCalendar: () => Promise<void>;
  onAddTask: (task: Partial<Task>) => Promise<void>;
  onUpdateSessionStatus: (id: string, status: SessionStatus, actualDuration?: number, notes?: string) => Promise<void>;
  onApplyPlan: (approvedIds: string[]) => Promise<void>;
  fetchState: () => Promise<void>;
}

export const RePlanDashboardView: React.FC<RePlanDashboardViewProps> = ({ student, courses, tasks, stateSnapshot, simulations, isResetting, dataSource, onResetSeed, onAddTask, onApplyPlan }) => {
  const [activeTab, setActiveTab] = useState<MainNavTab>('HOME');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [activeStudySession, setActiveStudySession] = useState<UnifiedScheduleItem | null>(null);
  const [recoverySession, setRecoverySession] = useState<UnifiedScheduleItem | null>(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const workflow = useCourseWorkflow();

  const navigate = (event: Parameters<typeof transitionWorkflow>[1]) => setActiveTab((current) => transitionWorkflow(current, event));
  const notify = useCallback((type: ToastMessage['type'], message: string, retry?: () => void) => setToast({ id: Date.now(), type, message, retry }), []);
  const runAction = useCallback(async (key: string, action: () => Promise<void>, success: string, errorMessage: string, onSuccess?: () => void) => {
    if (pendingAction) return false;
    setPendingAction(key);
    try {
      await action();
      if (success) notify('success', success);
      onSuccess?.();
      return true;
    } catch {
      notify('error', errorMessage, () => { void runAction(key, action, success, errorMessage, onSuccess); });
      return false;
    } finally {
      setPendingAction(null);
    }
  }, [notify, pendingAction]);

  const handleOpenCourse = async (course: CourseItem) => runAction('openCourse', () => workflow.openCourse(course), '', 'Unable to open the course. Please try again.', () => navigate({ type: 'OPEN_COURSE' }));
  const handleStartSession = (session: UnifiedScheduleItem) => {
    if (isStartingSession) return;
    setIsStartingSession(true);
    const openRequest = workflow.openCourseById(session.courseId);
    setActiveStudySession(session);
    navigate({ type: 'OPEN_COURSE' });
    void openRequest.catch(() => {
      setActiveStudySession(null);
      navigate({ type: 'GO_HOME' });
      notify('error', 'Unable to open this lesson. Please try again.', () => handleStartSession(session));
    }).finally(() => setIsStartingSession(false));
  };
  const handleScheduledSessionComplete = async () => {
    if (!activeStudySession) return false;
    const session = activeStudySession;
    return runAction('sessionComplete', async () => {
      await workflow.markScheduleLearned(session.id);
      await workflow.openCourseById(session.courseId);
    }, 'Study session completed and neuron collected.', 'Unable to save your check-in. Please try again.', () => setActiveStudySession(null));
  };
  const handleScheduledSessionMissed = () => {
    if (!activeStudySession) return;
    setRecoverySession(activeStudySession);
    setActiveStudySession(null);
  };
  const openRecovery = () => navigate({ type: 'GO_RECOVERY' });
  const navItems = [
    { id: 'HOME' as const, label: 'Today', icon: Home, event: 'GO_HOME' as const },
    { id: 'LEARN' as const, label: 'Courses', icon: BookOpen, event: 'GO_LEARN' as const },
    { id: 'SCHEDULE' as const, label: 'Schedule', icon: CalendarDays, event: 'GO_SCHEDULE' as const },
    { id: 'KNOWLEDGE' as const, label: 'Knowledge Hub', icon: LibraryBig, event: 'GO_KNOWLEDGE' as const },
    { id: 'DEFENSE' as const, label: 'Defense Lab', icon: Presentation, event: 'GO_DEFENSE' as const },
  ];

  return (
    <div className="workspace">
      <a className="skip-link focus-ring" href="#workspace-content">Skip to content</a>
      <header className="workspace-sidebar">
        <button onClick={() => navigate({ type: 'GO_HOME' })} aria-label="Go to Today" className="workspace-brand focus-ring">
          <span className="workspace-mark"><BrainCircuit size={21} aria-hidden="true" /></span>
          <span>RePlan</span>
        </button>

        <nav className="workspace-nav" aria-label="Main navigation">
          {[
            { label: 'Plan', items: [navItems[0], navItems[2]] },
            { label: 'Study', items: [navItems[1], navItems[3], navItems[4]] },
          ].map(({ label, items }) => (
            <div key={label} className="workspace-nav-group" role="group" aria-label={label}>
              <p className="workspace-nav-caption" aria-hidden="true">{label}</p>
          {items.map(({ id, label, icon: Icon, event }) => (
            <button key={id} onClick={() => navigate({ type: event })} aria-current={isNavItemActive(activeTab, id) ? 'page' : undefined} className="workspace-nav-item focus-ring">
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
            </div>
          ))}
        </nav>

        <div className="workspace-actions">
          {workflow.debtItems.length > 0 && (
            <button onClick={openRecovery} aria-current={activeTab === 'RECOVERY_WIZARD' ? 'page' : undefined} title="Recover plan" aria-label={`Recover plan, ${workflow.debtItems.length} items need attention`} className="workspace-utility focus-ring">
              <AlertTriangle size={17} aria-hidden="true" />
              <span className="workspace-action-label">Recovery</span>
              <span className="workspace-count" aria-hidden="true">{workflow.debtItems.length}</span>
            </button>
          )}
          <button onClick={() => setIsAddModalOpen(true)} title="Add course or session" aria-label="Add course or session" className="workspace-utility workspace-add focus-ring">
            <Plus size={18} aria-hidden="true" /><span className="workspace-action-label">Quick add</span>
          </button>
          <button onClick={() => setIsResetOpen(true)} title="Reset demo data" aria-label="Reset demo data" className="workspace-utility focus-ring">
            <RotateCcw size={17} aria-hidden="true" /><span className="workspace-action-label">Reset demo</span>
          </button>
        </div>
      </header>

      <div className="workspace-body">
      {dataSource === 'demo' && <div role="status" className="relative z-10 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-200">Unable to connect to the server. You are viewing demo data, and changes may not be saved.</div>}
      {workflow.loadError && <div role="alert" className="relative z-10 flex items-center justify-center gap-3 border-b border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-200"><span>Unable to load the latest data.</span><button onClick={() => void workflow.refresh()} className="font-bold underline underline-offset-4">Try again</button></div>}

      <main id="workspace-content" tabIndex={-1} className="workspace-content">
        {activeTab === 'KNOWLEDGE' && (
          <Suspense fallback={<p role="status" className="text-slate-300">Loading Knowledge Hub…</p>}>
            <KnowledgeHubView onTasksImported={() => { void workflow.refresh(); }} onNavigateToCalendar={() => navigate({ type: 'GO_SCHEDULE' })} />
          </Suspense>
        )}
        {activeTab === 'DEFENSE' && <DefenseLab />}
        {activeTab === 'HOME' && <TodayDashboard student={student} scheduleItems={workflow.scheduleItems} debtItems={workflow.debtItems} activeRiskCount={stateSnapshot.activeRiskCount} isLoading={workflow.isLoading} isStartingSession={isStartingSession} onStartSession={handleStartSession} onOpenSchedule={() => navigate({ type: 'GO_SCHEDULE' })} onOpenDebt={() => setIsDebtModalOpen(true)} onOpenRecovery={openRecovery} />}
        {activeTab === 'LEARN' && <CourseLibraryView courses={workflow.courseItems} scheduleItems={workflow.scheduleItems} onOpenSchedule={() => navigate({ type: 'GO_SCHEDULE' })} isLoading={workflow.isLoading} onOpenCourse={handleOpenCourse} onCourseCreated={(course) => { void workflow.refresh().then(() => handleOpenCourse(course)); }} />}
        {activeTab === 'COURSE_DETAIL' && workflow.selectedCourse && <CourseDetailView course={workflow.selectedCourse} nodes={workflow.courseNodes} edges={workflow.courseEdges} initialNodeId={activeStudySession?.nodeId} scheduledSession={activeStudySession} onScheduledSessionComplete={handleScheduledSessionComplete} onScheduledSessionMissed={handleScheduledSessionMissed} onBackToLibrary={() => navigate({ type: 'BACK_TO_LIBRARY' })} onUpdateNodeStatus={(nodeId, status) => status === 'COMPLETED' ? runAction('completeNode', () => workflow.completeNode(nodeId), 'Lesson progress updated.', 'Unable to update the lesson.') : Promise.resolve(false)} />}
        {activeTab === 'SCHEDULE' && <UnifiedScheduleView scheduleItems={workflow.scheduleItems} isLoading={workflow.isLoading} pendingAction={pendingAction} onMarkLearned={(id) => runAction('markLearned', () => workflow.markScheduleLearned(id), 'Study session marked as completed.', 'Unable to save your check-in.')} onMarkNotLearned={(id, reason, note) => runAction('markNotLearned', () => workflow.markScheduleNotLearned(id, reason, note), 'Recorded. RePlan will help you adapt.', 'Unable to save your check-in.')} onOpenLearningDebtModal={() => setIsDebtModalOpen(true)} onOpenRecovery={openRecovery} onAddCustomSchedule={(item) => runAction('addSchedule', () => workflow.addCustomSchedule(item), 'Study session added to schedule.', 'Unable to add the study session.')} debtCount={workflow.debtItems.length} availability={workflow.availability} onUpdateAvailability={(value) => runAction('availability', async () => { await workflow.updateAvailability(value); }, 'Availability saved and schedule optimized.', 'Unable to update availability.')} />}
        {activeTab === 'RECOVERY_WIZARD' && (workflow.debtItems.length > 0 ? <RecoveryPlanReview debtItems={workflow.debtItems} isApplying={pendingAction === 'recovery'} onBack={() => navigate({ type: 'GO_HOME' })} onApply={(intensity) => runAction('recovery', () => workflow.applyRecovery(intensity), 'Plan updated.', 'Unable to apply the plan. Please try again.', () => navigate({ type: 'GO_SCHEDULE' }))} /> : <div className="mx-auto max-w-5xl space-y-4"><button onClick={() => navigate({ type: 'GO_HOME' })} className="focus-ring rounded-xl px-3 py-2 text-sm font-bold text-slate-300 hover:bg-slate-900">← Back to today</button><GuidedRecoveryWizard tasks={tasks} courses={courses} simulations={simulations} onApplyPlan={onApplyPlan} onNavigateToCalendar={() => navigate({ type: 'GO_SCHEDULE' })} /></div>)}
      </main>
      </div>

      <LearningDebtModal isOpen={isDebtModalOpen} onClose={() => setIsDebtModalOpen(false)} debtItems={workflow.debtItems} onOpenRecovery={openRecovery} />
      <GlobalAddModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} courses={courses} onAddTask={onAddTask} onOpenSchedule={() => navigate({ type: 'GO_SCHEDULE' })} />
      <ConfirmDialog isOpen={isResetOpen} isBusy={isResetting || pendingAction === 'reset'} onCancel={() => setIsResetOpen(false)} onConfirm={() => void runAction('reset', async () => { await onResetSeed(); await workflow.refresh(); }, 'Demo data reset.', 'Unable to reset data.', () => setIsResetOpen(false))} />
      <FeedbackToast toast={toast} onClose={() => setToast(null)} />
      {recoverySession && <SessionRecoveryFlow session={recoverySession} onClose={() => setRecoverySession(null)} onDiagnose={workflow.diagnoseRecovery} onPreview={workflow.previewRecovery} onApply={workflow.applyRecoveryPlan} onApplied={() => { setRecoverySession(null); navigate({ type: 'GO_SCHEDULE' }); notify('success', 'Recovery plan updated.'); }} />}
    </div>
  );
};

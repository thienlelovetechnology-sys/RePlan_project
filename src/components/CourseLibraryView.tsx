import React, { useMemo, useState } from 'react';
import {
  Plus,
  BookOpen,
  ChevronRight,
} from 'lucide-react';
import { CourseItem, UnifiedScheduleItem } from '../types';
import { CourseCreateWizardModal } from './CourseCreateWizardModal';
import { MiniCourseGraphCover } from './MiniCourseGraphCover';
import { buildNeuronMapModel } from './neuron/neuronMapModel';
import { WeeklyCalendarStrip } from './schedule/WeeklyCalendarStrip';
import { formatDay, formatTime, parseScheduleDate } from '../utils/dateTime';

interface CourseLibraryViewProps {
  courses: CourseItem[];
  isLoading?: boolean;
  onOpenCourse: (course: CourseItem) => void;
  onCourseCreated: (course: CourseItem) => void;
  scheduleItems: UnifiedScheduleItem[];
  onOpenSchedule: () => void;
}

export const CourseLibraryView: React.FC<CourseLibraryViewProps> = ({
  courses,
  isLoading = false,
  onOpenCourse,
  onCourseCreated,
  scheduleItems,
  onOpenSchedule,
}) => {
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const collection = useMemo(() => {
    const models = courses.map((course) => buildNeuronMapModel(course, course.nodes || []));
    const collected = models.reduce((total, model) => total + model.collectedCount, 0);
    const collectible = models.reduce((total, model) => total + model.totalCollectible, 0);
    return {
      collected,
      total: collectible,
      percent: collectible > 0 ? Math.round((collected / collectible) * 100) : 0,
    };
  }, [courses]);

  // Helper to resolve human-readable current focus label
  const getCurrentFocusLabel = (course: CourseItem) => {
    if (course.status === 'COMPLETED' || (course.progress || 0) >= 1.0) {
      return 'Course completed at 100%';
    }

    if (course.nodes && course.nodes.length > 0) {
      const activeNode = course.nodes.find(
        (n) => n.id === course.currentNodeId || n.status === 'IN_PROGRESS'
      );
      if (activeNode) {
        return activeNode.title.replace(/^🎯\s*Mục tiêu:\s*/, '');
      }
      const nextAvailable = course.nodes.find((n) => n.status === 'AVAILABLE');
      if (nextAvailable) {
        return nextAvailable.title;
      }
    }

    return course.currentNodeId && !course.currentNodeId.startsWith('node-')
      ? course.currentNodeId
      : 'No lesson selected';
  };

  return (
    <div className="course-workspace">
      <div className="page-heading">
        <div className="flex items-center gap-3">
          
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Courses</h1>
        </div>

        {/* Primary Action Button */}
        <button
          onClick={() => setIsWizardOpen(true)}
          title="Create a course"
          aria-label="Create a course"
          className="liquid-primary focus-ring flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3 text-sm transition"
        >
          <Plus className="w-4 h-4" /> New course
        </button>
      </div>

      {!isLoading && courses.length > 0 && (
        <section className="replan-panel course-progress-summary" aria-label="Course progress">
          <div><strong>{collection.collected}/{collection.total} neurons mastered</strong><p className="text-sm text-secondary">Across all courses</p></div>
          <div><strong>{collection.percent}%</strong><progress className="replan-progress" max={100} value={collection.percent} aria-label="Overall course completion" /></div>
        </section>
      )}

      {isLoading ? (
        <div className="space-y-2" aria-label="Loading courses">
          {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded bg-slate-900" />)}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line bg-slate-900/50 p-10 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-indigo-300" />
          <h2 className="mt-4 text-xl font-black text-white">No courses yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">Create your first course and RePlan will break the goal into manageable learning steps.</p>
          <button onClick={() => setIsWizardOpen(true)} className="focus-ring mt-5 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-black text-white hover:bg-indigo-400">Create your first course</button>
        </div>
      ) : <ul className="course-register" aria-label="Course list">
        {courses.map((c) => {
          const mapModel = buildNeuronMapModel(c, c.nodes || []);
          const progressPct = mapModel.totalCollectible > 0 ? Math.round((mapModel.collectedCount / mapModel.totalCollectible) * 100) : 0;
          const isCompleted = mapModel.totalCollectible > 0 && mapModel.collectedCount === mapModel.totalCollectible;
          const currentFocusText = getCurrentFocusLabel(c);
          const nextDate = c.nextScheduleTime ? parseScheduleDate(c.nextScheduleTime) : null;
          const nextSession = scheduleItems
            .filter(item => item.courseId === c.id && (item.status === 'PLANNED' || item.status === 'RESCHEDULED'))
            .map(item => ({ item, date: parseScheduleDate(item.plannedStart) }))
            .filter(({ date }) => date && date.getTime() >= Date.now())
            .sort((left, right) => left.date!.getTime() - right.date!.getTime())[0];

          return (
            <li key={c.id}>
              <button onClick={() => onOpenCourse(c)} className="course-row focus-ring" style={{ borderInlineStartColor: c.color || 'var(--rp-primary)' }}>
                <div className="course-row-main">
                  <h2>{c.title}</h2>
                  {c.desiredOutcome && <p>{c.desiredOutcome}</p>}
                  <p><strong className="text-slate-200">Current focus</strong> · {currentFocusText}</p>
                </div>
                <div className="course-row-progress">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="replan-badge" data-tone={isCompleted ? 'success' : undefined}>{isCompleted ? 'Completed' : c.status === 'NOT_STARTED' ? 'Not started' : 'In progress'}</span>
                    <strong className="text-slate-100">{progressPct}%</strong>
                  </div>
                  <progress max={100} value={progressPct} aria-label={`Learning progress for ${c.title}`} />
                  <p>{c.targetDurationWeeks || 4} weeks</p>
                </div>
                <div className="course-row-map"><MiniCourseGraphCover course={c} /></div>
                <ChevronRight aria-hidden="true" size={17} />
              </button>
            </li>
          );
        })}
      </ul>}

      {!isLoading && courses.length > 0 && <section className="course-week" aria-labelledby="course-week-title">
        <h2 id="course-week-title" className="workspace-label mb-2">This week</h2>
        <WeeklyCalendarStrip items={scheduleItems} onOpenSchedule={onOpenSchedule} compact />
      </section>}

      {/* Wizard Modal */}
      <CourseCreateWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onCourseCreated={onCourseCreated}
      />
    </div>
  );
};

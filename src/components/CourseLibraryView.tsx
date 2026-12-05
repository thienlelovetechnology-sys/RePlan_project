import React, { useMemo, useState } from 'react';
import { BookOpen, CalendarDays, ChevronRight, Plus } from 'lucide-react';
import { CourseItem, UnifiedScheduleItem } from '../types';
import { CourseCreateWizardModal } from './CourseCreateWizardModal';
import { MiniCourseGraphCover } from './MiniCourseGraphCover';
import { buildNeuronMapModel } from './neuron/neuronMapModel';
import { WeeklyCalendarStrip } from './schedule/WeeklyCalendarStrip';
import { CollapsibleCard, HelpTip } from './ui/UiPrimitives';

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

  const getCurrentFocusLabel = (course: CourseItem) => {
    if (course.status === 'COMPLETED' || (course.progress || 0) >= 1.0) {
      return 'Hoàn thành 100%';
    }
    if (course.nodes && course.nodes.length > 0) {
      const activeNode = course.nodes.find(
        (n) => n.id === course.currentNodeId || n.status === 'IN_PROGRESS'
      );
      if (activeNode) return activeNode.title.replace(/^🎯\s*Mục tiêu:\s*/, '');
      const nextAvailable = course.nodes.find((n) => n.status === 'AVAILABLE');
      if (nextAvailable) return nextAvailable.title;
    }
    return course.currentNodeId && !course.currentNodeId.startsWith('node-')
      ? course.currentNodeId
      : 'Chưa chọn bài';
  };

  return (
    <div className="course-workspace">
      <div className="page-heading">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1>Courses</h1>
          {!isLoading && courses.length > 0 && (
            <span className="replan-badge font-semibold tabular-nums">
              {collection.collected}/{collection.total} neurons · {collection.percent}%
            </span>
          )}
          <HelpTip
            title="Thư viện khóa học"
            text="Mỗi khóa học chia nhỏ thành bản đồ Neuron kiến thức và lịch học tự động."
          />
        </div>

        <button
          type="button"
          onClick={() => setIsWizardOpen(true)}
          title="Create a course"
          aria-label="Create a course"
          data-variant="primary"
          data-size="sm"
          className="replan-button shrink-0"
        >
          <Plus size={16} aria-hidden="true" />
          <span>New course</span>
        </button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-label="Loading courses">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-xl bg-subtle" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="replan-panel p-8 text-center">
          <BookOpen className="mx-auto h-9 w-9 text-primary" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold">Chưa có khóa học</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-secondary">
            Tạo khóa học đầu tiên để RePlan chia nhỏ mục tiêu thành lộ trình.
          </p>
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            data-variant="primary"
            className="replan-button mt-4"
          >
            Tạo khóa học mới
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Course list">
          {courses.map((c) => {
            const mapModel = buildNeuronMapModel(c, c.nodes || []);
            const progressPct =
              mapModel.totalCollectible > 0
                ? Math.round((mapModel.collectedCount / mapModel.totalCollectible) * 100)
                : 0;
            const isCompleted =
              mapModel.totalCollectible > 0 &&
              mapModel.collectedCount === mapModel.totalCollectible;
            const currentFocusText = getCurrentFocusLabel(c);

            return (
              <li key={c.id} className="min-w-0">
                <div
                  className="replan-panel group flex h-full flex-col overflow-hidden transition hover:border-control"
                  style={{ borderTop: `3px solid ${c.color || 'var(--rp-primary)'}` }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenCourse(c)}
                    className="focus-ring flex flex-1 flex-col p-4 text-left"
                  >
                    <div className="mb-3 h-20 w-full overflow-hidden rounded-lg border border-line bg-canvas">
                      <MiniCourseGraphCover course={c} />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <h2 className="line-clamp-2 text-base font-semibold text-ink group-hover:text-primary">
                        {c.title}
                      </h2>
                      <ChevronRight
                        size={16}
                        className="mt-0.5 shrink-0 text-secondary transition group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-1.5 truncate text-xs text-secondary">
                      <strong className="text-ink">Tiếp theo:</strong> {currentFocusText}
                    </p>

                    <div className="mt-auto pt-3">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span
                          className="replan-badge"
                          data-tone={isCompleted ? 'success' : undefined}
                        >
                          {isCompleted
                            ? 'Completed'
                            : c.status === 'NOT_STARTED'
                            ? 'Not started'
                            : 'In progress'}
                        </span>
                        <span className="font-semibold tabular-nums text-ink">
                          {progressPct}%
                        </span>
                      </div>
                      <progress
                        className="h-1.5 w-full"
                        max={100}
                        value={progressPct}
                        aria-label={`Learning progress for ${c.title}`}
                      />
                    </div>
                  </button>

                  {c.desiredOutcome && (
                    <div className="flex items-center justify-between border-t border-line bg-subtle px-4 py-1.5 text-xs text-secondary">
                      <span>{c.targetDurationWeeks || 4} tuần</span>
                      <HelpTip
                        title="Mục tiêu khóa học"
                        text={c.desiredOutcome}
                        align="right"
                        label={`Xem mục tiêu của ${c.title}`}
                      />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && courses.length > 0 && (
        <CollapsibleCard
          title="This week"
          headingId="course-week-title"
          icon={<CalendarDays size={16} />}
          help="Xem nhanh các ca học trong tuần này."
          defaultOpen={false}
          storageKey="courses-week"
          headerAction={
            <button
              type="button"
              onClick={onOpenSchedule}
              className="replan-button"
              data-size="sm"
            >
              Mở lịch đầy đủ
            </button>
          }
        >
          <WeeklyCalendarStrip items={scheduleItems} onOpenSchedule={onOpenSchedule} compact />
        </CollapsibleCard>
      )}

      <CourseCreateWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        onCourseCreated={onCourseCreated}
      />
    </div>
  );
};

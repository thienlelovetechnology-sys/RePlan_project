import { recordStudyCheckIn } from '../study/streak';
import { useCallback, useEffect, useState } from 'react';
import {
  AvailabilityPreferences,
  CourseItem,
  DebtReasonType,
  LearningDebtItem,
  NeuronEdge,
  NeuronNode,
  RecoveryPreview,
  UnifiedScheduleItem,
} from '../types';
import { workflowApi } from '../services/workflowApi';

export function useCourseWorkflow() {
  const [courseItems, setCourseItems] = useState<CourseItem[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<CourseItem | null>(null);
  const [courseNodes, setCourseNodes] = useState<NeuronNode[]>([]);
  const [courseEdges, setCourseEdges] = useState<NeuronEdge[]>([]);
  const [scheduleItems, setScheduleItems] = useState<UnifiedScheduleItem[]>([]);
  const [debtItems, setDebtItems] = useState<LearningDebtItem[]>([]);
  const [availability, setAvailability] = useState<AvailabilityPreferences>({
    studyDays: [1, 2, 3, 4, 6],
    daysOff: [0],
    preferredStartTime: '19:00',
    maxDailyMinutes: 75,
    busyWindows: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoadError(null);
    try {
      const [courses, schedule, debt, availabilityData] = await Promise.all([
        workflowApi.getCourses(), workflowApi.getSchedule(), workflowApi.getDebt(), workflowApi.getAvailability(),
      ]);
      setCourseItems(courses.courses || []);
      setScheduleItems(schedule.schedule || []);
      setDebtItems(debt.debtList || []);
      setAvailability(availabilityData.preferences);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load learning data.');
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh().catch((error) => console.error('Error fetching course workflow data:', error));
  }, [refresh]);

  const openCourse = useCallback(async (course: CourseItem) => {
    try {
      const data = await workflowApi.getCourse(course.id);
      setSelectedCourse(data.course);
      setCourseNodes(data.nodes || []);
      setCourseEdges(data.edges || []);
    } catch (error) {
      throw error;
    }
  }, []);

  const openCourseById = useCallback(async (courseId: string) => {
    const course = courseItems.find((item) => item.id === courseId);
    if (!course) throw new Error('The course for this study session could not be found.');
    if (course.nodes?.length) {
      setSelectedCourse(course);
      setCourseNodes(course.nodes);
      setCourseEdges(course.edges || []);
      return;
    }
    await openCourse(course);
  }, [courseItems, openCourse]);

  const completeNode = useCallback(async (nodeId: string) => {
    if (!selectedCourse) return;

    await workflowApi.completeNode(selectedCourse.id, nodeId);
    await refresh();

    const data = await workflowApi.getCourse(selectedCourse.id);
    setSelectedCourse(data.course);
    setCourseNodes(data.nodes || []);
    setCourseEdges(data.edges || []);
  }, [refresh, selectedCourse]);

  const markScheduleLearned = useCallback(async (itemId: string) => {
    await workflowApi.updateScheduleStatus(itemId, 'LEARNED');
    recordStudyCheckIn(itemId);
    await refresh();
  }, [refresh]);

  const markScheduleNotLearned = useCallback(async (itemId: string, reason: DebtReasonType, note?: string) => {
    await workflowApi.updateScheduleStatus(itemId, 'NOT_LEARNED', reason, note);
    await refresh();
  }, [refresh]);

  const applyRecovery = useCallback(async (intensity: 'LIGHT' | 'BALANCED' | 'INTENSIVE') => {
    void intensity;
    await workflowApi.applyAiRecovery();
    await refresh();
  }, [refresh]);

  const applyAiRecovery = useCallback(async () => {
    await workflowApi.applyAiRecovery();
    await refresh();
  }, [refresh]);

  const addCustomSchedule = useCallback(async (newItem: {
    courseTitle: string;
    nodeTitle: string;
    plannedStart: string;
    plannedDurationMinutes: number;
    courseColor: string;
  }) => {
    await workflowApi.addSchedule(newItem);
    await refresh();
  }, [refresh]);

  const updateAvailability = useCallback(async (preferences: AvailabilityPreferences) => {
    const result = await workflowApi.updateAvailability(preferences);
    setAvailability(result.preferences);
    setScheduleItems(result.schedule || []);
    return result.rescheduledCount;
  }, []);

  const diagnoseRecovery = useCallback((scheduleItemId: string, reflectionText: string) =>
    workflowApi.diagnoseRecovery(scheduleItemId, reflectionText), []);

  const previewRecovery = useCallback((scheduleItemId: string, confirmedReasons: DebtReasonType[], studentNote?: string) =>
    workflowApi.previewRecovery(scheduleItemId, confirmedReasons, studentNote), []);

  const applyRecoveryPlan = useCallback(async (plan: RecoveryPreview, approvedChangeIds: string[]) => {
    const result = await workflowApi.applyRecoveryPlan(plan.planId, approvedChangeIds);
    await refresh();
    return result;
  }, [refresh]);

  return {
    courseItems,
    selectedCourse,
    courseNodes,
    courseEdges,
    scheduleItems,
    debtItems,
    availability,
    isLoading,
    loadError,
    refresh,
    openCourse,
    openCourseById,
    completeNode,
    markScheduleLearned,
    markScheduleNotLearned,
    applyRecovery,
    applyAiRecovery,
    addCustomSchedule,
    updateAvailability,
    diagnoseRecovery,
    previewRecovery,
    applyRecoveryPlan,
  };
}

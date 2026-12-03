import { AvailabilityPreferences, CourseItem, DebtReasonType, LearningDebtItem, NeuronEdge, NeuronNode, RecoveryDiagnosis, RecoveryPreview, UnifiedScheduleItem } from '../types';
import { apiRequest, jsonRequest } from './apiClient';

export const workflowApi = {
  getCourses: () => apiRequest<{ courses: CourseItem[] }>('/api/v1/courses'),
  getSchedule: () => apiRequest<{ schedule: UnifiedScheduleItem[] }>('/api/v1/schedule'),
  getDebt: () => apiRequest<{ debtList: LearningDebtItem[] }>('/api/v1/debt'),
  getAvailability: () => apiRequest<{ preferences: AvailabilityPreferences }>('/api/v1/availability'),
  updateAvailability: (preferences: AvailabilityPreferences) =>
    apiRequest<{ preferences: AvailabilityPreferences; schedule: UnifiedScheduleItem[]; rescheduledCount: number }>('/api/v1/availability', { ...jsonRequest(preferences), method: 'PUT' }),
  getCourse: (courseId: string) => apiRequest<{ course: CourseItem; nodes: NeuronNode[]; edges: NeuronEdge[] }>(`/api/v1/courses/${courseId}`),
  completeNode: (courseId: string, nodeId: string) => apiRequest(`/api/v1/courses/${courseId}/nodes/${nodeId}/complete`, { method: 'POST' }),
  updateScheduleStatus: (itemId: string, status: 'LEARNED' | 'NOT_LEARNED', reason?: DebtReasonType, note?: string) =>
    apiRequest(`/api/v1/schedule/${itemId}/status`, jsonRequest({ status, debtReason: reason, studentNote: note })),
  applyRecovery: (intensity: 'LIGHT' | 'BALANCED' | 'INTENSIVE') =>
    apiRequest('/api/v1/debt/recovery', jsonRequest({ intensity })),
  applyAiRecovery: () => apiRequest('/api/v1/debt/recovery-ai', { method: 'POST' }),
  diagnoseRecovery: (scheduleItemId: string, reflectionText: string) =>
    apiRequest<RecoveryDiagnosis>('/api/v1/recovery/diagnose', jsonRequest({ scheduleItemId, reflectionText })),
  previewRecovery: (scheduleItemId: string, confirmedReasons: DebtReasonType[], studentNote?: string) =>
    apiRequest<RecoveryPreview>('/api/v1/recovery/preview', jsonRequest({ scheduleItemId, confirmedReasons, studentNote })),
  applyRecoveryPlan: (planId: string, approvedChangeIds: string[]) =>
    apiRequest<{ success: boolean; idempotent: boolean; plan: RecoveryPreview; schedule: UnifiedScheduleItem[]; debtList: LearningDebtItem[] }>(
      '/api/v1/recovery/apply',
      jsonRequest({ planId, approvedChangeIds }),
    ),
  addSchedule: (item: {
    courseTitle: string;
    nodeTitle: string;
    plannedStart: string;
    plannedDurationMinutes: number;
    courseColor: string;
  }) => apiRequest('/api/v1/schedule/add', jsonRequest(item)),
};

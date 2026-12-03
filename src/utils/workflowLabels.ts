import { DebtReasonType, StudyScheduleStatus } from '../types';

export const DEBT_REASON_LABELS: Record<DebtReasonType, string> = {
  NO_TIME: 'Not enough time',
  TOO_TIRED: 'Too tired or distracted',
  TOO_DIFFICULT: 'Content was too difficult',
  MISSING_KNOWLEDGE: 'Missing prerequisite knowledge',
  SCHEDULE_CHANGED: 'Schedule changed',
  FORGOT: 'Forgot the session',
  OTHER: 'Other reason',
};

export const SCHEDULE_STATUS_LABELS: Record<StudyScheduleStatus, string> = {
  PLANNED: 'Planned',
  LEARNED: 'Completed',
  NOT_LEARNED: 'Not completed',
  SKIPPED: 'Skipped',
  RESCHEDULED: 'Rescheduled',
};

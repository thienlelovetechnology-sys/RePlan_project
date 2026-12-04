import React, { useState, useEffect } from 'react';
import { RePlanDashboardView } from './components/RePlanDashboardView';
import { deadlineStore } from './study/Deadlines';
import { apiRequest, jsonRequest } from './services/apiClient';

import {
  StudentProfile,
  Course,
  Task,
  StudySession,
  LearningNode,
  StudentStateSnapshot,
  RecoverySimulation,
  ModelAdaptationLog,
  SessionStatus,
} from './types';

import {
  seedStudent,
  seedCourses,
  seedTasks,
  seedStudySessions,
  seedLearningNodes,
  seedStateSnapshot,
  seedRecoverySimulations,
  seedAdaptationLogs,
} from './data/seedData';

export default function App() {
  const [student, setStudent] = useState<StudentProfile>(seedStudent);
  const [courses, setCourses] = useState<Course[]>(seedCourses);
  const [tasks, setTasks] = useState<Task[]>(seedTasks);
  const [sessions, setSessions] = useState<StudySession[]>(seedStudySessions);
  const [learningNodes, setLearningNodes] = useState<LearningNode[]>(seedLearningNodes);
  const [stateSnapshot, setStateSnapshot] = useState<StudentStateSnapshot>(seedStateSnapshot);
  const [simulations, setSimulations] = useState<RecoverySimulation[]>(seedRecoverySimulations);
  const [adaptationLogs, setAdaptationLogs] = useState<ModelAdaptationLog[]>(seedAdaptationLogs);
  const [calendarSynced, setCalendarSynced] = useState<boolean>(true);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [dataSource, setDataSource] = useState<'loading' | 'server' | 'demo'>('loading');

  // Fetch full state from backend on mount
  const fetchState = async () => {
    try {
      const data = await apiRequest<{
        student?: StudentProfile;
        courses?: Course[];
        tasks?: Task[];
        sessions?: StudySession[];
        learningNodes?: LearningNode[];
        stateSnapshot?: StudentStateSnapshot;
        recoverySimulations?: RecoverySimulation[];
        adaptationLogs?: ModelAdaptationLog[];
      }>('/api/v1/state');
      if (data.student) setStudent(data.student);
      if (data.courses) setCourses(data.courses);
      if (data.tasks) setTasks(data.tasks);
      if (data.sessions) setSessions(data.sessions);
      if (data.learningNodes) setLearningNodes(data.learningNodes);
      if (data.stateSnapshot) setStateSnapshot(data.stateSnapshot);
      if (data.recoverySimulations) setSimulations(data.recoverySimulations);
      if (data.adaptationLogs) setAdaptationLogs(data.adaptationLogs);
      setDataSource('server');
    } catch (err) {
      setDataSource('demo');
      console.warn('Backend fetch failed, showing labelled demo data', err);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  // Reset to seed broken week
  const handleResetSeed = async () => {
    setIsResetting(true);
    try {
      await apiRequest('/api/v1/reset-seed', { method: 'POST' });
      await fetchState();
    } catch (err) {
      console.error('Reset failed', err);
      throw err;
    } finally {
      setIsResetting(false);
    }
  };

  // Sync Google Calendar
  const handleSyncCalendar = async () => {
    try {
      await apiRequest('/api/v1/calendar/sync', { method: 'POST' });
      setCalendarSynced(true);
    } catch (err) {
      throw err;
    }
  };

  // Add Task
  const handleAddTask = async (newTaskData: Partial<Task>) => {
    try {
      const { task } = await apiRequest<{ task: Task }>('/api/v1/tasks', jsonRequest(newTaskData));
      await fetchState();
      try {
        deadlineStore.update(previous => ({ ...previous, [task.id]: task }));
      } catch (error) {
        console.warn('The task was created but its deadline could not be saved locally', error);
      }
    } catch (err) {
      console.error('Failed to add task', err);
      throw err;
    }
  };

  // Update session status & log execution duration
  const handleUpdateSessionStatus = async (
    sessionId: string,
    status: SessionStatus,
    actualDurationMinutes?: number,
    notes?: string
  ) => {
    try {
      await apiRequest(`/api/v1/sessions/${sessionId}/status`, jsonRequest({ status, actualDurationMinutes, notes }, 'PATCH'));
      await fetchState();
    } catch (err) {
      console.error('Failed to update session status', err);
      throw err;
    }
  };

  // Apply Recovery Plan
  const handleApplyPlan = async (approvedChangeIds: string[]) => {
    try {
      await apiRequest('/api/v1/recovery/apply', jsonRequest({ approvedChangeIds }));
      await fetchState();
    } catch (err) {
      console.error('Failed to apply recovery plan', err);
      throw err;
    }
  };

  return (
    <RePlanDashboardView
      student={student}
      courses={courses}
      tasks={tasks}
      sessions={sessions}
      learningNodes={learningNodes}
      stateSnapshot={stateSnapshot}
      simulations={simulations}
      adaptationLogs={adaptationLogs}
      calendarSynced={calendarSynced}
      isResetting={isResetting}
      dataSource={dataSource}
      onResetSeed={handleResetSeed}
      onSyncCalendar={handleSyncCalendar}
      onAddTask={handleAddTask}
      onUpdateSessionStatus={handleUpdateSessionStatus}
      onApplyPlan={handleApplyPlan}
      fetchState={fetchState}
    />
  );
}

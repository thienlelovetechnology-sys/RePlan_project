import { spawn } from 'node:child_process';
import process from 'node:process';

const port = 4173;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['build/server.cjs'], {
  cwd: process.cwd(),
  env: { ...process.env, NODE_ENV: 'production', PORT: String(port), OPENAI_API_KEY: '', GEMINI_API_KEY: '', API_KEY: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});

let output = '';
let lastConnectionError = '';
server.stdout.on('data', (chunk) => { output += chunk.toString(); });
server.stderr.on('data', (chunk) => { output += chunk.toString(); });

const request = async (path, init) => {
  const response = await fetch(`${baseUrl}${path}`, init);
  const text = await response.text();
  let body = text;
  try {
    body = JSON.parse(text);
  } catch {
    // HTML responses are intentionally kept as text for the shell check.
  }
  if (!response.ok) {
    throw new Error(`${init?.method || 'GET'} ${path} returned ${response.status}: ${text}`);
  }
  return body;
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const waitForServer = async () => {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    try {
      await request('/');
      return;
    } catch (error) {
      lastConnectionError = error instanceof Error ? error.message : String(error);
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error(`Server did not start in time.\nLast connection error: ${lastConnectionError}\n${output}`);
};

try {
  await waitForServer();

  const html = await request('/');
  assert(typeof html === 'string' && html.includes('id="root"'), 'UI shell does not contain #root');
  const assetPath = html.match(/<script[^>]+src="([^"]+\.js)"/)?.[1];
  assert(assetPath, 'UI shell does not reference a JavaScript bundle');
  const bundle = await request(assetPath);
  assert(bundle.includes('Start study session'), 'Today Dashboard primary action is missing');
  assert(bundle.includes('Recover plan'), 'Contextual recovery action is missing');
  assert(bundle.includes('This week'), 'Weekly learning calendar is missing');
  assert(bundle.includes('Neuron map'), 'Neuron map guidance is missing');
  assert(bundle.includes('Study this neuron'), 'Neuron next-best-action is missing');
  assert(bundle.includes('Routine & study availability'), 'Availability planner is missing');
  assert(bundle.includes('What will you be able to do?'), 'Detailed neuron curriculum is missing');
  assert(bundle.includes('What got in the way?'), 'Post-session recovery reflection is missing');
  assert(bundle.includes('Rule engine'), 'Transparent recovery analysis label is missing');
  assert(bundle.includes('Review before updating'), 'Recovery before/after approval is missing');
  assert(bundle.includes('Constraint-aware planning engine'), 'Truthful course-planning mode card is missing');

  const state = await request('/api/v1/state');
  assert(state.student?.name, 'State workflow did not return a student');

  const courses = await request('/api/v1/courses');
  const schedule = await request('/api/v1/schedule');
  const debtBefore = await request('/api/v1/debt');
  assert(courses.courses?.length > 0, 'Learn workflow returned no courses');
  assert(courses.courses.every((course) => Array.isArray(course.nodes) && course.nodes.length > 0), 'Course cards do not receive real neuron nodes');
  assert(courses.courses.every((course) => Array.isArray(course.edges)), 'Course cards do not receive graph edges');
  assert(schedule.schedule?.length > 0, 'Schedule workflow returned no sessions');
  assert(schedule.schedule.every((item) => !Number.isNaN(new Date(item.plannedStart).getTime())), 'Schedule contains a non-ISO date');

  const capabilities = await request('/api/v1/capabilities');
  assert(capabilities.diagnosisMode === 'RULE_ENGINE' && capabilities.planningMode === 'RULE_ENGINE', 'Fallback capabilities are not disclosed truthfully');

  const coreSession = schedule.schedule.find((item) => item.status === 'PLANNED');
  const diagnosis = await request('/api/v1/recovery/diagnose', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scheduleItemId: coreSession.id, reflectionText: 'Mình quá mệt và bài quá khó vì chưa chắc kiến thức nền.' }),
  });
  assert(diagnosis.analysisMode === 'RULE_ENGINE', 'Rule fallback is not visibly distinguishable');
  assert(diagnosis.primaryReason === 'TOO_TIRED', 'Fatigue was not identified as the primary reason');
  assert(diagnosis.secondaryReasons.includes('TOO_DIFFICULT') || diagnosis.secondaryReasons.includes('MISSING_KNOWLEDGE'), 'Knowledge difficulty was not identified as a secondary reason');
  assert(!Object.prototype.hasOwnProperty.call(diagnosis, 'confidence'), 'Rule fallback fabricated a confidence score');
  const afterDiagnosisSchedule = await request('/api/v1/schedule');
  const afterDiagnosisDebt = await request('/api/v1/debt');
  assert(afterDiagnosisSchedule.schedule.length === schedule.schedule.length && afterDiagnosisDebt.debtList.length === debtBefore.debtList.length, 'Diagnosis mutated learning state');

  const preview = await request('/api/v1/recovery/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scheduleItemId: coreSession.id, confirmedReasons: ['TOO_TIRED', 'TOO_DIFFICULT'] }),
  });
  assert(preview.status === 'PREVIEW' && preview.changes.length === 3, 'Combined fatigue and difficulty did not produce a three-step plan');
  assert(preview.changes[0].kind === 'PREREQUISITE_BRIDGE', 'Prerequisite bridge is not first');
  assert(preview.changes.filter((change) => change.kind === 'SPLIT_SESSION').length === 2, 'Difficult lesson was not divided into two sessions');
  assert(preview.changes.every((change) => change.durationMinutes >= 15 && change.durationMinutes <= 20), 'Fatigue-aware recovery durations are outside 15–20 minutes');
  for (let index = 1; index < preview.changes.length; index += 1) {
    const previous = preview.changes[index - 1];
    const previousEnd = new Date(previous.plannedStart).getTime() + previous.durationMinutes * 60_000;
    assert(new Date(preview.changes[index].plannedStart).getTime() >= previousEnd, 'Recovery sessions violate prerequisite ordering');
  }
  const afterPreviewSchedule = await request('/api/v1/schedule');
  const afterPreviewDebt = await request('/api/v1/debt');
  assert(afterPreviewSchedule.schedule.length === schedule.schedule.length && afterPreviewDebt.debtList.length === debtBefore.debtList.length, 'Recovery preview mutated schedule or debt');

  const defaultAvailability = await request('/api/v1/availability');
  const proposedByDay = new Map();
  for (const change of preview.changes) {
    const date = new Date(change.plannedStart);
    assert(!defaultAvailability.preferences.daysOff.includes(date.getDay()), 'Preview scheduled work on a day off');
    const startMinutes = date.getHours() * 60 + date.getMinutes();
    const endMinutes = startMinutes + change.durationMinutes;
    assert(!defaultAvailability.preferences.busyWindows.some((window) => window.dayOfWeek === date.getDay() && startMinutes < Number(window.endTime.slice(0, 2)) * 60 + Number(window.endTime.slice(3)) && endMinutes > Number(window.startTime.slice(0, 2)) * 60 + Number(window.startTime.slice(3))), 'Preview overlaps a busy window');
    const key = change.plannedStart.slice(0, 10);
    proposedByDay.set(key, (proposedByDay.get(key) || 0) + change.durationMinutes);
  }
  for (const [dateKey, proposedMinutes] of proposedByDay) {
    const existingMinutes = schedule.schedule.filter((item) => item.id !== coreSession.id && item.status === 'PLANNED' && item.plannedStart.startsWith(dateKey)).reduce((sum, item) => sum + item.plannedDurationMinutes, 0);
    assert(existingMinutes + proposedMinutes <= defaultAvailability.preferences.maxDailyMinutes, 'Preview exceeds the daily learning limit');
  }

  const approvedChangeIds = preview.changes.slice(0, 2).map((change) => change.id);
  const applied = await request('/api/v1/recovery/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId: preview.planId, approvedChangeIds }),
  });
  assert(applied.idempotent === false, 'First recovery application was incorrectly treated as idempotent');
  assert(applied.schedule.filter((item) => item.recoveryPlanId === preview.planId).length === 2, 'Rejected recovery change was still applied');
  const reapplied = await request('/api/v1/recovery/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planId: preview.planId, approvedChangeIds: preview.changes.map((change) => change.id) }),
  });
  assert(reapplied.idempotent === true, 'Repeated recovery application is not idempotent');
  assert(reapplied.schedule.filter((item) => item.recoveryPlanId === preview.planId).length === 2, 'Idempotent apply duplicated recovery sessions');

  const availability = await request('/api/v1/availability');
  const updatedAvailability = await request('/api/v1/availability', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...availability.preferences,
      studyDays: [1, 2, 4, 6],
      daysOff: [0, 3],
      preferredStartTime: '19:00',
      learningPreferences: 'Deep, project-based learning with small prerequisite concepts and frequent quizzes.',
      maxDailyMinutes: 60,
      busyWindows: [{ id: 'test-busy', dayOfWeek: 2, startTime: '19:00', endTime: '21:00', label: 'Lịch bận kiểm thử' }],
    }),
  });
  assert(updatedAvailability.preferences.daysOff.includes(3), 'Availability update did not save a day off');
  assert(updatedAvailability.schedule.filter((item) => item.status === 'PLANNED' && item.source !== 'CUSTOM').every((item) => ![0, 3].includes(new Date(item.plannedStart).getDay())), 'AI scheduled a lesson on a day off');

  const createdCourse = await request('/api/v1/courses/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      goalTopic: 'Data Analysis Foundations',
      desiredOutcome: 'Hoàn thành một dự án phân tích dữ liệu',
      availableMinutesPerDay: 30,
      targetDurationWeeks: 4,
      studyDays: [1, 2, 4, 6],
      preferredStartTime: '19:00',
    }),
  });
  assert(createdCourse.schedule.length >= 7, 'Creating a neuron course did not schedule every lesson');
  assert(createdCourse.nodes.filter((node) => node.level === 0).length >= 20, 'Course does not contain a deep layer of supporting Level 0 neurons');
  assert(createdCourse.nodes.filter((node) => node.level === 1).length >= 12, 'Course does not contain enough Level 1 lessons and checkpoints');
  assert(createdCourse.nodes.filter((node) => node.type === 'QUIZ').length === 4, 'Each Level 2 cluster must have its own mastery quiz');
  assert(createdCourse.nodes.some((node) => node.level === 3 && node.type === 'ASSESSMENT' && node.title.includes('A–Z')), 'Course is missing the Level 3 comprehensive final test');
  assert(createdCourse.nodes.filter((node) => node.level === 1 && !['QUIZ', 'ASSESSMENT'].includes(node.type)).every((node) => node.preparationChecklist?.length && node.completionChecklist?.length && node.studyLocation), 'Level 1 lessons are missing preparation, location, or completion details');
  assert(createdCourse.nodes.filter((node) => node.chapterNumber).every((node) => node.learningObjectives?.length && node.lessonOutline?.length && node.successCriteria?.length), 'Generated neuron lessons are not textbook-detailed');
  assert(createdCourse.schedule.every((item) => item.chapterLabel && item.lessonGoal && item.source === 'COURSE_PLAN'), 'Scheduled neuron lessons are missing curriculum context');

  const currentScheduleForLegacy = await request('/api/v1/schedule');
  const scheduleItem = currentScheduleForLegacy.schedule.find((item) => item.status === 'PLANNED' && item.source !== 'RECOVERY');
  await request(`/api/v1/schedule/${scheduleItem.id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'NOT_LEARNED', debtReason: 'NO_TIME' }),
  });
  const freshSchedule = await request('/api/v1/schedule');
  const difficultItem = freshSchedule.schedule.find((item) => item.status === 'PLANNED' && item.id !== scheduleItem.id);
  await request(`/api/v1/schedule/${difficultItem.id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'NOT_LEARNED', debtReason: 'TOO_DIFFICULT' }),
  });
  const debtAfter = await request('/api/v1/debt');
  assert(debtAfter.debtList.length === debtBefore.debtList.length + 2, 'Schedule check-in did not create reason-aware learning debt items');

  const recovery = await request('/api/v1/debt/recovery-ai', { method: 'POST' });
  assert(recovery.aiActionLogs.some((log) => log.action.includes('Chia nhỏ')), 'Difficult lesson was not split during recovery');
  assert(recovery.aiActionLogs.some((log) => log.action.includes('khung giờ trống')), 'No-time lesson was not rescheduled to an open slot');

  const course = courses.courses[0];
  const detail = await request(`/api/v1/courses/${course.id}`);
  assert(detail.course?.id === course.id, 'Course detail workflow returned the wrong course');
  const availableNode = detail.nodes.find((node) => node.status === 'AVAILABLE');
  if (availableNode) {
    await request(`/api/v1/courses/${course.id}/nodes/${availableNode.id}/complete`, { method: 'POST' });
  }

  await request('/api/v1/reset-seed', { method: 'POST' });
  const debtAfterReset = await request('/api/v1/debt');
  assert(debtAfterReset.debtList.length === debtBefore.debtList.length, 'Reset did not restore the learning debt baseline');
  console.log('UI smoke test passed: Today Dashboard, detailed neuron curriculum, automatic scheduling, availability constraints, reason-aware recovery, shared neuron map, and reset workflows.');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  server.kill();
}

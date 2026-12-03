export type PriorityLevel = 'HIGH' | 'MEDIUM' | 'LOW';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type SessionStatus = 'PLANNED' | 'COMPLETE' | 'PARTIAL' | 'MISSED' | 'SKIPPED';
export type PlanAction = 'KEEP' | 'MOVE' | 'SPLIT' | 'DEFER' | 'PREREQ_BRIDGE' | 'REDUCE_SCOPE';
export type RecoveryStrategy = 'DEADLINE_FIRST' | 'BALANCED' | 'RECOVERY_FIRST';

export interface ProtectedWindow {
  id: string;
  day: string; // e.g. 'Friday', 'Sunday'
  startTime: string; // '18:00'
  endTime: string; // '22:00'
  label: string; // 'Rest & Recovery', 'Family Time'
}

export interface DurationBiasFactor {
  category: string;
  biasMultiplier: number; // e.g. 1.25 (+25%)
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  availableHoursPerWeekMinutes: number; // e.g. 700m (11h40m)
  feasibleCapacityMinutes: number; // e.g. 440m (7h20m)
  protectedRecoveryWindows: ProtectedWindow[];
  durationBiasFactors: DurationBiasFactor[];
}

export interface Course {
  id: string;
  code: string;
  title: string;
  color: string;
}

export interface Task {
  id: string;
  courseId: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  deadline: string; // ISO string
  priority: PriorityLevel;
  status: TaskStatus;
  isOptional?: boolean;
  prerequisiteNodeId?: string;
  riskScore: number; // 0.0 to 1.0
  riskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  riskFactors: {
    factor: string;
    description: string;
    weight: number;
  }[];
}

export interface LearningNode {
  id: string;
  code: string;
  title: string;
  description: string;
  masteryLevel: number; // 0 to 100
  isDebt: boolean;
}

export interface StudySession {
  id: string;
  taskId: string;
  taskTitle: string;
  courseCode: string;
  courseColor: string;
  plannedStart: string; // ISO string or format '2026-09-16T14:00'
  plannedEnd: string;
  plannedDurationMinutes: number;
  actualDurationMinutes?: number;
  status: SessionStatus;
  isPrerequisiteBridge?: boolean;
  notes?: string;
}

export interface FrictionHypothesis {
  category: 'OVERLOAD' | 'TASK_SIZE' | 'AMBIGUITY' | 'SCHEDULE_CONFLICT' | 'KNOWLEDGE_GAP' | 'ESTIMATE_ERROR';
  label: string;
  confidence: number; // 0.0 to 1.0
  reasoning: string;
}

export interface FrictionAssessment {
  observedEvidence: string[];
  studentReportedEvidence: string[];
  hypotheses: FrictionHypothesis[];
  unknowns: string[];
  recommendedActions: string[];
}

export interface StudentStateSnapshot {
  capacityMinutes: number;
  committedMinutes: number;
  feasibleCapacityMinutes: number;
  recoveryBufferMinutes: number;
  activeRiskCount: number;
  learningDebtNodes: string[];
  modelConfidence: number;
}

export interface PlanChange {
  id: string;
  action: PlanAction;
  taskId: string;
  taskTitle: string;
  courseCode: string;
  originalTime?: string;
  newTime?: string;
  durationMinutes: number;
  description: string;
  explanationText: string;
  userApproved: boolean;
}

export interface RecoverySimulation {
  strategy: RecoveryStrategy;
  title: string;
  description: string;
  isRecommended?: boolean;
  metrics: {
    deadlineRiskPercent: number;
    learningCoveragePercent: number;
    protectedBufferMinutes: number;
    planChurnCount: number;
  };
  changes: PlanChange[];
}

export interface ModelAdaptationLog {
  id: string;
  timestamp: string;
  triggerEvent: string;
  adjustment: string;
  impactDescription: string;
}

export interface RagDocument {
  id: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
  relevanceScore?: number;
}

export interface RoadmapMilestone {
  phase: number;
  title: string;
  targetDurationDays: number;
  description: string;
  keyTopics: string[];
  prerequisites: string[];
  tasks: {
    title: string;
    courseCode: string;
    estimatedMinutes: number;
    priority: PriorityLevel;
    description: string;
    isLab?: boolean;
  }[];
}

export interface CertificationPathwayResponse {
  certificationTitle: string;
  certificationCode: string;
  provider: string;
  overview: string;
  examDomains: {
    domainName: string;
    weightPercent: number;
    description: string;
  }[];
  retrievedDocuments: {
    title: string;
    snippet: string;
    relevance: number;
  }[];
  totalEstimatedHours: number;
  recommendedWeeklyPaceHours: number;
  estimatedWeeksToCompletion: number;
  milestones: RoadmapMilestone[];
}

export type AiProvider = 'openai' | 'gemini';
export type AiModelTier = 'light' | 'heavy';

export interface AiModelConfig {
  provider: AiProvider;
  tier: AiModelTier;
  modelId: string;
}

export interface KnowledgeFile {
  id: string;
  filename: string;
  fileSize: string;
  mimeType: string;
  uploadTimestamp: string;
  pageCount: number;
  status: 'READY' | 'EXTRACTING' | 'OCR_PROCESSING' | 'CHUNKING' | 'INDEXING';
  ocrMethod: 'native_text' | 'tesseract_ocr' | 'visual_layout';
  conceptsExtracted: string[];
}

export interface QuizQuestion {
  id: string;
  conceptId: string;
  conceptName: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  sourceReference: string;
}

export interface QuizSession {
  id: string;
  topic: string;
  questions: QuizQuestion[];
  userAnswers: Record<string, string>;
  isCompleted: boolean;
  scorePercent?: number;
  xpEarned?: number;
  masteryDelta?: number;
}

export interface ConceptMasteryItem {
  id: string;
  name: string;
  category: string;
  masteryLevel: number; // 0 - 100%
  learningDebtScore: number; // 0 - 100
  isUrgentDebt: boolean;
  examRelevance: 'High' | 'Medium' | 'Low';
  lastReviewed: string;
  sourceFiles: string[];
}

// ==================== NEW REPLAN COURSE & NEURON GRAPH TYPES ====================

export type NodeType = 'OUTCOME' | 'PHASE' | 'LESSON' | 'QUIZ' | 'RESOURCE' | 'GOAL' | 'THEORY' | 'PRACTICE' | 'ASSESSMENT' | 'PROJECT' | 'REVIEW' | 'PREREQUISITE_BRIDGE';
export type NodeStatus = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';

export interface NeuronNode {
  id: string;
  courseId: string;
  title: string;
  type: NodeType;
  status: NodeStatus;
  estimatedMinutes: number;
  required: boolean;
  level?: 0 | 1 | 2 | 3;
  parentNodeId?: string;
  studyLocation?: string;
  preparationChecklist?: string[];
  completionChecklist?: string[];
  phaseId?: string;
  learningOutcomes?: string[];
  prerequisiteNodeIds: string[];
  contentHtml?: string;
  summaryText?: string;
  quizQuestions?: QuizQuestion[];
  sources?: string[];
  chapterNumber?: number;
  lessonNumber?: number;
  learningObjectives?: string[];
  lessonOutline?: Array<{ title: string; detail: string }>;
  practicePrompt?: string;
  successCriteria?: string[];
  scheduledStart?: string;
  scheduleItemId?: string;
  x?: number;
  y?: number;
}

export interface NeuronEdge {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  relationship: 'PREREQUISITE' | 'NEXT';
}

export interface CourseItem {
  id: string;
  title: string;
  goalTopic: string;
  desiredOutcome: string;
  availableMinutesPerDay: number;
  availableDays: string[];
  targetDurationWeeks: number;
  status: 'ACTIVE' | 'NOT_STARTED' | 'COMPLETED';
  progress: number; // 0.0 to 1.0
  currentNodeId: string;
  nextScheduleTime?: string;
  knowledgeGapsCount?: number;
  targetCompletionDate?: string;
  color?: string;
  iconName?: string;
  learningPreferences?: string;
  nodes?: NeuronNode[];
  edges?: NeuronEdge[];
}

export type StudyScheduleStatus = 'PLANNED' | 'LEARNED' | 'NOT_LEARNED' | 'SKIPPED' | 'RESCHEDULED';

export interface UnifiedScheduleItem {
  id: string;
  courseId: string;
  courseTitle: string;
  courseColor: string;
  nodeId: string;
  nodeTitle: string;
  nodeType: NodeType;
  plannedStart: string; // ISO String
  plannedDurationMinutes: number;
  status: StudyScheduleStatus;
  debtReason?: string;
  studentNote?: string;
  chapterLabel?: string;
  lessonGoal?: string;
  source?: 'COURSE_PLAN' | 'CUSTOM' | 'RECOVERY';
  adaptationNote?: string;
}

export interface BusyTimeWindow {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  label: string;
}

export interface AvailabilityPreferences {
  studyDays: number[];
  daysOff: number[];
  preferredStartTime: string;
  maxDailyMinutes: number;
  busyWindows: BusyTimeWindow[];
}

export type DebtReasonType = 'NO_TIME' | 'TOO_TIRED' | 'TOO_DIFFICULT' | 'MISSING_KNOWLEDGE' | 'SCHEDULE_CHANGED' | 'FORGOT' | 'OTHER';

export interface LearningDebtItem {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  nodeId: string;
  nodeTitle: string;
  sourceScheduleItemId: string;
  minutes: number;
  reason: DebtReasonType;
  studentNote?: string;
  createdAt: string;
  status: 'OPEN' | 'PLANNED_FOR_RECOVERY' | 'RESOLVED';
}

export type RecoveryAnalysisMode = 'LIVE_MODEL' | 'RULE_ENGINE';

export interface RecoveryDiagnosis {
  scheduleItemId: string;
  analysisMode: RecoveryAnalysisMode;
  primaryReason: DebtReasonType;
  secondaryReasons: DebtReasonType[];
  explanation: string;
  unknowns: string[];
  confidence?: number;
}

export type RecoveryChangeKind = 'PREREQUISITE_BRIDGE' | 'SPLIT_SESSION' | 'REDUCED_SESSION' | 'RESCHEDULED_SESSION' | 'RECALL_SESSION' | 'SKIP_OPTIONAL';

export interface RecoveryPlanChange {
  id: string;
  kind: RecoveryChangeKind;
  title: string;
  explanation: string;
  plannedStart?: string;
  durationMinutes: number;
  nodeType: NodeType;
  required: boolean;
}

export interface RecoveryPreview {
  planId: string;
  scheduleItemId: string;
  analysisMode: 'RULE_ENGINE';
  confirmedReasons: DebtReasonType[];
  before: {
    title: string;
    plannedStart: string;
    durationMinutes: number;
  };
  changes: RecoveryPlanChange[];
  protectedConstraints: string[];
  explanation: string;
  status: 'PREVIEW' | 'APPLIED';
}

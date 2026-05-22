const API_BASE = '/api';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

// ── Types ──────────────────────────────────────────────────────────────────────

export interface AssessmentItem {
  id: string;
  type: string;
  credits: number;
}

export interface Course {
  courseUnitId: string;
  nameEn: string;
  nameFi: string;
  credits: number;
  assessmentItems: AssessmentItem[];
}

export interface AtRiskData {
  studentId: string;
  programmeName: string;
  totalCredits: number;
  earnedCredits: number;
  riskLevel: 'red' | 'yellow' | 'green';
  graduationEstimate: string;
  creditsNeededThisSemester: number;
  gap: number;
  semestersRemaining: number;
}

export interface ProgressData {
  earnedCredits: number;
  totalCredits: number;
  percentage: number;
  streakDays: number;
  riskLevel: 'red' | 'yellow' | 'green';
  graduationEstimate: string;
  creditsNeededThisSemester: number;
  recentCredits: Array<{
    name: string;
    credits: number;
    grade: string;
    date: string;
  }>;
}

export interface Topic {
  topic: string;
  status: 'NEW' | 'PARTIAL' | 'KNOWN';
  reason: string;
}

export interface StudyPlanResponse {
  courseUnitId: string;
  courseName: string;
  assessmentType: string;
  topics: Topic[];
  socialProof: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ReadinessResponse {
  reply: string;
  isComplete: boolean;
  evaluation: {
    readinessLevel: 'STRONG' | 'PARTIAL' | 'WEAK';
    topicsToReview: string[];
    message: string;
  } | null;
  updatedHistory: ChatMessage[];
}

export interface SidebarResponse {
  reply: string;
  flaggedTopic: string | null;
  updatedHistory: ChatMessage[];
}

// ── API calls ──────────────────────────────────────────────────────────────────

export const DEMO_STUDENT_ID = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

export const api = {
  getAtRisk: (studentId = DEMO_STUDENT_ID) =>
    apiFetch<AtRiskData>('/at-risk', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    }),

  getCourses: () =>
    apiFetch<{ courses: Course[] }>('/courses'),

  getProgress: (studentId = DEMO_STUDENT_ID) =>
    apiFetch<ProgressData>(`/progress/${encodeURIComponent(studentId)}`),

  getTeacherDescription: (courseUnitId: string) =>
    apiFetch<{ description: string | null }>(
      `/teacher/description/${encodeURIComponent(courseUnitId)}`
    ),

  saveTeacherDescription: (courseUnitId: string, description: string) =>
    apiFetch<{ saved: boolean }>('/teacher/description', {
      method: 'POST',
      body: JSON.stringify({ courseUnitId, description }),
    }),

  generateStudyPlan: (courseUnitId: string, assessmentItemId: string, teacherDescription: string) =>
    apiFetch<StudyPlanResponse>('/study-plan', {
      method: 'POST',
      body: JSON.stringify({ courseUnitId, assessmentItemId, teacherDescription }),
    }),

  readinessCheck: (
    courseName: string,
    topics: string[],
    assessmentType: string,
    message: string,
    conversationHistory: ChatMessage[],
  ) =>
    apiFetch<ReadinessResponse>('/readiness/check', {
      method: 'POST',
      body: JSON.stringify({ courseName, topics, assessmentType, message, conversationHistory }),
    }),

  sidebarChat: (
    courseName: string,
    topics: string[],
    message: string,
    conversationHistory: ChatMessage[],
  ) =>
    apiFetch<SidebarResponse>('/sidebar/chat', {
      method: 'POST',
      body: JSON.stringify({ courseName, topics, message, conversationHistory }),
    }),
};

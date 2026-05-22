const API_BASE = import.meta.env.VITE_API_URL ?? '';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getAtRisk: (studentId?: string) =>
    apiFetch('/at-risk', {
      method: 'POST',
      body: JSON.stringify({ studentId }),
    }),

  getCourses: () =>
    apiFetch<{ courses: Course[] }>('/courses'),

  getProgress: (studentId: string) =>
    apiFetch<ProgressData>(`/progress/${encodeURIComponent(studentId)}`),

  getTeacherDescription: (courseUnitId: string) =>
    apiFetch<{ description: string | null }>(
      `/teacher/description/${encodeURIComponent(courseUnitId)}`
    ),

  saveTeacherDescription: (courseUnitId: string, description: string) =>
    apiFetch('/teacher/description', {
      method: 'POST',
      body: JSON.stringify({ courseUnitId, description }),
    }),

  generateStudyPlan: (body: StudyPlanRequest) =>
    apiFetch<StudyPlanResponse>('/study-plan', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  readinessCheck: (body: ReadinessRequest) =>
    apiFetch<ReadinessResponse>('/readiness/check', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  sidebarChat: (body: SidebarRequest) =>
    apiFetch<SidebarResponse>('/sidebar/chat', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

export interface Course {
  courseUnitId: string;
  nameEn: string;
  nameFi: string;
  credits: number;
  assessmentItems: AssessmentItem[];
}

export interface AssessmentItem {
  id: string;
  type: string;
  credits: number;
}

export interface ProgressData {
  earnedCredits: number;
  totalCredits: number;
  percentage: number;
  streakDays: number;
  riskLevel: 'red' | 'yellow' | 'green';
  graduationEstimate: string;
  creditsNeededThisSemester: number;
  recentCredits: Array<{ name: string; credits: number; grade: string; date: string }>;
}

export interface StudyPlanRequest {
  courseUnitId: string;
  assessmentItemId?: string;
  teacherDescription: string;
  studentId?: string;
}

export interface StudyPlanResponse {
  courseName: string;
  assessmentType: string;
  topics: Array<{ topic: string; status: 'NEW' | 'PARTIAL' | 'KNOWN'; reason: string }>;
  socialProof: string;
}

export interface ReadinessRequest {
  courseName: string;
  topics: string[];
  assessmentType: string;
  message: string;
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface ReadinessResponse {
  reply: string;
  isComplete: boolean;
  evaluation: {
    readinessLevel: 'STRONG' | 'PARTIAL' | 'WEAK';
    topicsToReview: string[];
    message: string;
  } | null;
  updatedHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface SidebarRequest {
  courseName: string;
  topics: string[];
  assessmentType?: string;
  teacherDescription?: string;
  allTopics?: Array<{ topic: string; status: string; reason: string }>;
  message: string;
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface SidebarResponse {
  reply: string;
  flaggedTopic: string | null;
  updatedHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export type RiskLevel = 'red' | 'yellow' | 'green';

export interface RiskResult {
  totalCredits: number;
  earnedCredits: number;
  studyRightExpiry: string | null;
  studyRightStart: string;
  semestersElapsed: number;
  semestersRemaining: number;
  requiredPacePerSemester: number;
  actualPacePerSemester: number;
  gap: number;
  riskLevel: RiskLevel;
  graduationEstimate: string;
  creditsNeededThisSemester: number;
}

function semestersBetween(start: Date, end: Date): number {
  const months = (end.getFullYear() - start.getFullYear()) * 12
    + (end.getMonth() - start.getMonth());
  return Math.max(1, Math.round(months / 6));
}

function addSemesters(from: Date, semesters: number): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + semesters * 6);
  return d;
}

export function calculateRisk(
  totalCredits: number,
  earnedCredits: number,
  studyRightStart: string,
  studyRightExpiry: string | null,
): RiskResult {
  const now = new Date();
  const start = new Date(studyRightStart);
  const expiry = studyRightExpiry ? new Date(studyRightExpiry) : null;

  const semestersElapsed = semestersBetween(start, now);
  const semestersRemaining = expiry
    ? Math.max(1, semestersBetween(now, expiry))
    : 6; // assume 3 years if no expiry

  const creditsRemaining = totalCredits - earnedCredits;
  const requiredPacePerSemester = creditsRemaining / semestersRemaining;
  const actualPacePerSemester = earnedCredits / semestersElapsed;

  const gap = requiredPacePerSemester - actualPacePerSemester;

  let riskLevel: RiskLevel = 'green';
  if (gap > 5) riskLevel = 'red';
  else if (gap > 2) riskLevel = 'yellow';

  // Graduation estimate at current pace
  const semestersToFinish = actualPacePerSemester > 0
    ? Math.ceil(creditsRemaining / actualPacePerSemester)
    : 99;
  const graduationDate = addSemesters(now, semestersToFinish);
  const graduationEstimate = graduationDate.getFullYear() > 2050
    ? 'Unlikely at current pace'
    : graduationDate.toLocaleDateString('en-FI', { month: 'long', year: 'numeric' });

  return {
    totalCredits,
    earnedCredits,
    studyRightExpiry: studyRightExpiry ?? null,
    studyRightStart,
    semestersElapsed,
    semestersRemaining,
    requiredPacePerSemester: Math.round(requiredPacePerSemester * 10) / 10,
    actualPacePerSemester: Math.round(actualPacePerSemester * 10) / 10,
    gap: Math.round(gap * 10) / 10,
    riskLevel,
    graduationEstimate,
    creditsNeededThisSemester: Math.max(0, Math.ceil(requiredPacePerSemester)),
  };
}

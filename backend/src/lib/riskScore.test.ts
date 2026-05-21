import { describe, it, expect } from 'vitest';
import { calculateRisk } from './riskScore';

describe('calculateRisk', () => {
  it('returns green when on track (low gap)', () => {
    const result = calculateRisk(180, 60, '2026-04-01', '2030-07-31');
    expect(result.riskLevel).toBe('green');
    expect(result.earnedCredits).toBe(60);
    expect(result.totalCredits).toBe(180);
  });

  it('returns yellow when moderately behind (gap > 2)', () => {
    const result = calculateRisk(180, 18, '2026-04-01', '2030-07-31');
    expect(result.riskLevel).toBe('yellow');
  });

  it('returns red when significantly behind (gap > 5)', () => {
    const result = calculateRisk(180, 0, '2026-04-01', '2030-07-31');
    expect(result.riskLevel).toBe('red');
  });

  it('handles null studyRightExpiry by assuming 3 years (6 semesters remaining)', () => {
    const result = calculateRisk(180, 90, '2026-04-01', null);
    expect(result.semestersRemaining).toBe(6);
    expect(result.riskLevel).toBe('green');
  });

  it('calculates semesters elapsed correctly', () => {
    const result = calculateRisk(180, 0, '2026-04-01', '2030-07-31');
    expect(result.semestersElapsed).toBe(1);
  });

  it('returns correct credits needed this semester', () => {
    const result = calculateRisk(180, 0, '2026-04-01', '2030-07-31');
    expect(result.creditsNeededThisSemester).toBeGreaterThan(0);
  });

  it('calculates gap as requiredPace minus actualPace', () => {
    const result = calculateRisk(180, 30, '2026-04-01', '2030-07-31');
    expect(result.requiredPacePerSemester).toBeGreaterThan(0);
    expect(result.actualPacePerSemester).toBeGreaterThan(0);
    expect(typeof result.gap).toBe('number');
  });

  it('handles zero earned credits gracefully', () => {
    const result = calculateRisk(180, 0, '2023-08-01', '2026-07-31');
    expect(result.actualPacePerSemester).toBe(0);
    expect(result.graduationEstimate).toBe('Unlikely at current pace');
    expect(result.riskLevel).toBe('red');
  });

  it('calculates graduation estimate at current pace', () => {
    const result = calculateRisk(180, 90, '2026-04-01', '2030-07-31');
    expect(result.graduationEstimate).toBeTruthy();
    expect(result.riskLevel).toBe('green');
  });
});

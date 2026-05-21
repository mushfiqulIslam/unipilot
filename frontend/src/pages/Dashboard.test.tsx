import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Dashboard } from './Dashboard';

vi.mock('../api', () => ({
  api: {
    getProgress: vi.fn(),
  },
}));

vi.mock('react-router-dom', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));

import { api } from '../api';

const DEMO_STUDENT = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

function createProgressData(overrides = {}) {
  return {
    earnedCredits: 60,
    totalCredits: 180,
    percentage: 33,
    streakDays: 5,
    riskLevel: 'yellow' as const,
    graduationEstimate: 'May 2027',
    creditsNeededThisSemester: 30,
    recentCredits: [
      { name: 'Mathematics 101', credits: 5, grade: '4', date: '2025-03-15' },
      { name: 'Programming Basics', credits: 5, grade: '5', date: '2025-04-01' },
    ],
    ...overrides,
  };
}

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows "Loading your progress..." while loading', () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));
    render(<Dashboard />);
    expect(screen.getByText('Loading your progress...')).toBeInTheDocument();
  });

  it('shows error message when api fails', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Network error'));
    render(<Dashboard />);
    expect(await screen.findByText(/Error: Network error/)).toBeInTheDocument();
  });

  it('shows Welcome back with RiskBadge and ProgressBar when loaded', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockResolvedValue(createProgressData());
    render(<Dashboard />);
    expect(await screen.findByText(/Welcome back, Matti/)).toBeInTheDocument();
    expect(screen.getByText('Moderate')).toBeInTheDocument();
    expect(screen.getByText('60 / 180 credits')).toBeInTheDocument();
    expect(screen.getByText('May 2027')).toBeInTheDocument();
  });

  it('shows red alert when riskLevel is red', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockResolvedValue(
      createProgressData({ riskLevel: 'red', creditsNeededThisSemester: 20 })
    );
    render(<Dashboard />);
    expect(await screen.findByText(/You need 20 credits this semester/)).toBeInTheDocument();
  });

  it('shows streak message when streakDays > 0', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockResolvedValue(
      createProgressData({ streakDays: 7 })
    );
    render(<Dashboard />);
    expect(await screen.findByText(/7-day streak/)).toBeInTheDocument();
  });

  it('does not show streak message when streakDays is 0', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockResolvedValue(
      createProgressData({ streakDays: 0 })
    );
    render(<Dashboard />);
    await screen.findByText(/Welcome back, Matti/);
    expect(screen.queryByText(/streak/)).not.toBeInTheDocument();
  });

  it('shows "No completed credits yet" when recentCredits is empty', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockResolvedValue(
      createProgressData({ recentCredits: [] })
    );
    render(<Dashboard />);
    expect(await screen.findByText(/No completed credits yet/)).toBeInTheDocument();
  });

  it('renders recent credits list with name, credits, grade', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockResolvedValue(createProgressData());
    render(<Dashboard />);
    expect(await screen.findByText('Mathematics 101')).toBeInTheDocument();
    expect(screen.getAllByText(/5cr/)).toHaveLength(2);
    expect(screen.getByText(/Grade 4/)).toBeInTheDocument();
    expect(screen.getByText('Programming Basics')).toBeInTheDocument();
    expect(screen.getByText(/Grade 5/)).toBeInTheDocument();
  });

  it('renders Browse My Courses link', async () => {
    (api.getProgress as ReturnType<typeof vi.fn>).mockResolvedValue(createProgressData());
    render(<Dashboard />);
    expect(await screen.findByText('Browse My Courses')).toBeInTheDocument();
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/courses');
  });
});

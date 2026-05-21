import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CourseList } from './CourseList';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('../api', () => ({
  api: {
    getCourses: vi.fn(),
  },
  apiFetch: vi.fn(),
}));

import { api } from '../api';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('CourseList', () => {
  it('shows loading state initially', () => {
    (api.getCourses as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));
    render(<CourseList />);
    expect(screen.getByText('Loading courses...')).toBeInTheDocument();
  });

  it('shows error message on API failure', async () => {
    (api.getCourses as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Network error'));
    render(<CourseList />);
    expect(await screen.findByText('Error: Network error')).toBeInTheDocument();
  });

  it('renders course cards with nameEn, nameFi, credits', async () => {
    const courses = [
      { courseUnitId: 'c1', nameEn: 'Math', nameFi: 'Matikka', credits: 5, assessmentItems: [] },
      { courseUnitId: 'c2', nameEn: 'Physics', nameFi: 'Fysiikka', credits: 3, assessmentItems: [] },
    ];
    (api.getCourses as ReturnType<typeof vi.fn>).mockResolvedValue({ courses });
    render(<CourseList />);
    expect(await screen.findByText('Math')).toBeInTheDocument();
    expect(screen.getByText('Matikka')).toBeInTheDocument();
    expect(screen.getByText('5cr')).toBeInTheDocument();
    expect(screen.getByText('Physics')).toBeInTheDocument();
    expect(screen.getByText('Fysiikka')).toBeInTheDocument();
    expect(screen.getByText('3cr')).toBeInTheDocument();
  });

  it('renders assessment item buttons with type and credits', async () => {
    const courses = [{
      courseUnitId: 'c1', nameEn: 'Math', nameFi: '', credits: 5,
      assessmentItems: [
        { id: 'a1', type: 'Exam', credits: 3 },
        { id: 'a2', type: 'Assignment', credits: 2 },
      ],
    }];
    (api.getCourses as ReturnType<typeof vi.fn>).mockResolvedValue({ courses });
    render(<CourseList />);
    expect(await screen.findByRole('button', { name: /Exam/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Assignment/ })).toBeInTheDocument();
  });

  it('clicking an assessment item navigates to correct URL', async () => {
    const user = userEvent.setup();
    const courses = [{
      courseUnitId: 'c1', nameEn: 'Math', nameFi: '', credits: 5,
      assessmentItems: [{ id: 'a1', type: 'Exam', credits: 3 }],
    }];
    (api.getCourses as ReturnType<typeof vi.fn>).mockResolvedValue({ courses });
    render(<CourseList />);
    const button = await screen.findByRole('button', { name: /Exam/ });
    await user.click(button);
    expect(mockNavigate).toHaveBeenCalledWith('/assignment/c1/a1');
  });

  it('hides loading text and shows no credits when courses empty', async () => {
    (api.getCourses as ReturnType<typeof vi.fn>).mockResolvedValue({ courses: [] });
    render(<CourseList />);
    await screen.findByText('Your Courses');
    expect(screen.queryByText('Loading courses...')).not.toBeInTheDocument();
    expect(screen.queryByText(/cr/)).not.toBeInTheDocument();
  });
});

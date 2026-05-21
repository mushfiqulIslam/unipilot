import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AssignmentDetail } from './AssignmentDetail';
import { api, StudyPlanResponse } from '../api';

vi.mock('../api', () => ({
  api: {
    getTeacherDescription: vi.fn(),
    saveTeacherDescription: vi.fn(),
    generateStudyPlan: vi.fn(),
  },
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useParams: vi.fn(),
  useNavigate: () => mockNavigate,
}));

vi.mock('../components/TopicList', () => ({
  TopicList: (props: { topics: Array<{ topic: string }> }) => (
    <div data-testid="topic-list">
      {props.topics.map((t, i) => <span key={i}>{t.topic}</span>)}
    </div>
  ),
}));

import { useParams } from 'react-router-dom';

function setParams(courseUnitId = 'COURSE_1', assessmentItemId = 'ITEM_A') {
  (useParams as Mock).mockReturnValue({ courseUnitId, assessmentItemId });
}

const samplePlan: StudyPlanResponse = {
  courseName: 'Algorithms',
  assessmentType: 'EXAM',
  topics: [
    { topic: 'Sorting', status: 'NEW', reason: 'Not covered' },
    { topic: 'Graphs', status: 'KNOWN', reason: 'Already done' },
  ],
  socialProof: '85% of peers recommend starting with Sorting.',
};

describe('AssignmentDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setParams();
    (api.getTeacherDescription as Mock).mockResolvedValue({ description: null });
  });

  it('renders textarea and generate button', () => {
    render(<AssignmentDetail />);
    expect(screen.getByPlaceholderText(/binary search tree/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Generate Study Plan' })).toBeInTheDocument();
  });

  it('loads existing teacher description if available', async () => {
    (api.getTeacherDescription as Mock).mockResolvedValue({ description: 'Build a BST' });
    render(<AssignmentDetail />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Build a BST')).toBeInTheDocument();
    });
    expect(screen.getByText(/Previous description loaded/)).toBeInTheDocument();
  });

  it('does not show previous-description hint when no saved description exists', async () => {
    (api.getTeacherDescription as Mock).mockResolvedValue({ description: null });
    render(<AssignmentDetail />);

    await waitFor(() => {
      expect(api.getTeacherDescription).toHaveBeenCalled();
    });
    expect(screen.queryByText(/Previous description loaded/)).not.toBeInTheDocument();
  });

  it('shows loading text on generate button while generating', async () => {
    (api.saveTeacherDescription as Mock).mockResolvedValue({});
    (api.generateStudyPlan as Mock).mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve(samplePlan), 100))
    );

    const user = userEvent.setup();
    render(<AssignmentDetail />);

    const textarea = screen.getByPlaceholderText(/binary search tree/);
    await user.type(textarea, 'Build a BST');
    await user.click(screen.getByRole('button', { name: 'Generate Study Plan' }));

    expect(screen.getByRole('button', { name: 'Generating plan...' })).toBeInTheDocument();
  });

  it('shows error when API fails', async () => {
    (api.saveTeacherDescription as Mock).mockResolvedValue({});
    (api.generateStudyPlan as Mock).mockRejectedValue(new Error('Network error'));

    const user = userEvent.setup();
    render(<AssignmentDetail />);

    const textarea = screen.getByPlaceholderText(/binary search tree/);
    await user.type(textarea, 'Build a BST');
    await user.click(screen.getByRole('button', { name: 'Generate Study Plan' }));

    await waitFor(() => {
      expect(screen.getByText(/Error: Network error/)).toBeInTheDocument();
    });
  });

  it('shows study plan with TopicList after generation', async () => {
    (api.saveTeacherDescription as Mock).mockResolvedValue({});
    (api.generateStudyPlan as Mock).mockResolvedValue(samplePlan);

    const user = userEvent.setup();
    render(<AssignmentDetail />);

    const textarea = screen.getByPlaceholderText(/binary search tree/);
    await user.type(textarea, 'Build a BST');
    await user.click(screen.getByRole('button', { name: 'Generate Study Plan' }));

    await waitFor(() => {
      expect(screen.getByText('Your Study Plan: Algorithms')).toBeInTheDocument();
    });
    expect(screen.getByText(/85% of peers/)).toBeInTheDocument();
    expect(screen.getByTestId('topic-list')).toBeInTheDocument();
    expect(screen.getByText('Sorting')).toBeInTheDocument();
    expect(screen.getByText('Graphs')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start Learning' })).toBeInTheDocument();
  });

  it('navigates to /study on "Start Learning" click with correct state', async () => {
    (api.saveTeacherDescription as Mock).mockResolvedValue({});
    (api.generateStudyPlan as Mock).mockResolvedValue(samplePlan);

    const user = userEvent.setup();
    render(<AssignmentDetail />);

    const textarea = screen.getByPlaceholderText(/binary search tree/);
    await user.type(textarea, 'Build a BST');
    await user.click(screen.getByRole('button', { name: 'Generate Study Plan' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Start Learning' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Start Learning' }));

    expect(mockNavigate).toHaveBeenCalledWith('/study', {
      state: {
        courseName: 'Algorithms',
        assessmentType: 'EXAM',
        topics: ['Sorting'],
        allTopics: samplePlan.topics,
      },
    });
  });

  it('button is disabled when description is empty', () => {
    render(<AssignmentDetail />);
    expect(screen.getByRole('button', { name: 'Generate Study Plan' })).toBeDisabled();
  });

  it('button is enabled when description has content', async () => {
    const user = userEvent.setup();
    render(<AssignmentDetail />);

    const textarea = screen.getByPlaceholderText(/binary search tree/);
    await user.type(textarea, 'Build a BST');

    expect(screen.getByRole('button', { name: 'Generate Study Plan' })).not.toBeDisabled();
  });
});

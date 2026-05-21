import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudyView } from './StudyView';

vi.mock('../api', () => ({
  api: {
    sidebarChat: vi.fn(),
  },
}));

const mockNavigate = vi.fn();

vi.mock('react-router-dom', () => ({
  useLocation: vi.fn(),
  useNavigate: () => mockNavigate,
}));

vi.mock('../components/ChatBox', () => ({
  ChatBox: ({ messages, onSend, loading, placeholder }: {
    messages: Array<{ role: string; content: string }>;
    onSend: (msg: string) => void;
    loading: boolean;
    placeholder?: string;
  }) => (
    <div data-testid="chatbox">
      <span data-testid="msg-count">{messages.length}</span>
      <span data-testid="loading-state">{String(loading)}</span>
      <span data-testid="placeholder">{placeholder}</span>
      <button data-testid="send-msg" onClick={() => onSend('test message')}>Send Test</button>
    </div>
  ),
}));

import { useLocation } from 'react-router-dom';
import { api } from '../api';

function mockState(overrides = {}) {
  return {
    courseName: 'Calculus 101',
    assessmentType: 'Exam',
    topics: ['Limits', 'Derivatives', 'Integrals', 'Chain Rule'],
    allTopics: [
      { topic: 'Limits', status: 'NEW', reason: 'Not covered' },
      { topic: 'Derivatives', status: 'PARTIAL', reason: 'Some knowledge' },
      { topic: 'Integrals', status: 'KNOWN', reason: 'Mastered' },
      { topic: 'Chain Rule', status: 'NEW', reason: 'Not covered' },
    ],
    ...overrides,
  };
}

describe('StudyView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useLocation as ReturnType<typeof vi.fn>).mockReturnValue({ state: mockState() });
  });

  it('shows "No assignment selected" when no state', () => {
    (useLocation as ReturnType<typeof vi.fn>).mockReturnValue({ state: null });
    render(<StudyView />);
    expect(screen.getByText('No assignment selected.')).toBeInTheDocument();
  });

  it('renders course name and topic progress', () => {
    render(<StudyView />);
    expect(screen.getByText('Calculus 101')).toBeInTheDocument();
    expect(screen.getByText('Topics covered: 0/4')).toBeInTheDocument();
  });

  it('shows topics with checkboxes and status labels', () => {
    render(<StudyView />);
    expect(screen.getByText('Limits')).toBeInTheDocument();
    expect(screen.getAllByText('NEW').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Derivatives')).toBeInTheDocument();
    expect(screen.getByText('PARTIAL')).toBeInTheDocument();
    expect(screen.getByText('Integrals')).toBeInTheDocument();
    expect(screen.getByText('KNOWN')).toBeInTheDocument();
    expect(screen.getByText('Chain Rule')).toBeInTheDocument();
  });

  it('shows topic reason text', () => {
    render(<StudyView />);
    expect(screen.getAllByText('Not covered').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Some knowledge')).toBeInTheDocument();
    expect(screen.getByText('Mastered')).toBeInTheDocument();
  });

  it('toggles checkbox on click', async () => {
    const user = userEvent.setup();
    render(<StudyView />);
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes[0]).not.toBeChecked();
    await user.click(checkboxes[0]);
    expect(checkboxes[0]).toBeChecked();
  });

  it('updates progress count when topics are checked', async () => {
    const user = userEvent.setup();
    render(<StudyView />);

    expect(screen.getByText('Topics covered: 0/4')).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);

    expect(screen.getByText('Topics covered: 2/4')).toBeInTheDocument();
  });

  it('shows "I\'m Ready" button when enough topics checked (>= 50% of 4 = 2)', async () => {
    const user = userEvent.setup();
    render(<StudyView />);

    expect(screen.getByText(/Study 2 more topics first/)).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);

    expect(screen.getByText("I'm Ready — Check Me")).toBeInTheDocument();
  });

  it('shows "Study X more topics" when not enough checked', () => {
    render(<StudyView />);
    expect(screen.getByText('Study 2 more topics first')).toBeInTheDocument();
  });

  it('navigates to /readiness when "I\'m Ready" is clicked', async () => {
    const user = userEvent.setup();
    render(<StudyView />);

    const checkboxes = screen.getAllByRole('checkbox');
    await user.click(checkboxes[0]);
    await user.click(checkboxes[1]);

    await user.click(screen.getByText("I'm Ready — Check Me"));
    expect(mockNavigate).toHaveBeenCalledWith('/readiness', { state: mockState() });
  });

  it('renders chat header with correct title', () => {
    render(<StudyView />);
    expect(screen.getByText('UniPilot AI Guide')).toBeInTheDocument();
    expect(screen.getByText("Asks questions, doesn't give answers")).toBeInTheDocument();
  });

  it('renders ChatBox with initial assistant message', () => {
    render(<StudyView />);
    expect(screen.getByTestId('placeholder')).toHaveTextContent('Ask about any topic...');
    expect(screen.getByTestId('msg-count')).toHaveTextContent('1');
    expect(screen.getByTestId('loading-state')).toHaveTextContent('false');
  });

  it('calls api.sidebarChat on send and updates chat', async () => {
    (api.sidebarChat as ReturnType<typeof vi.fn>).mockResolvedValue({
      reply: 'Here is some help with Limits',
      flaggedTopic: null,
      updatedHistory: [],
    });
    const user = userEvent.setup();
    render(<StudyView />);

    await user.click(screen.getByTestId('send-msg'));

    expect(api.sidebarChat).toHaveBeenCalledWith({
      courseName: 'Calculus 101',
      topics: ['Limits', 'Derivatives', 'Integrals', 'Chain Rule'],
      message: 'test message',
      conversationHistory: expect.any(Array),
    });
  });

  it('handles api error gracefully on send', async () => {
    (api.sidebarChat as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Network error'));
    const user = userEvent.setup();
    render(<StudyView />);

    await user.click(screen.getByTestId('send-msg'));

    expect(api.sidebarChat).toHaveBeenCalled();
  });

  it('falls back to mapping topics when allTopics is not provided', () => {
    (useLocation as ReturnType<typeof vi.fn>).mockReturnValue({
      state: {
        courseName: 'Physics',
        assessmentType: 'Quiz',
        topics: ['Gravity', 'Motion'],
      },
    });
    render(<StudyView />);
    expect(screen.getByText('Physics')).toBeInTheDocument();
    expect(screen.getByText('Gravity')).toBeInTheDocument();
    expect(screen.getByText('Motion')).toBeInTheDocument();
    expect(screen.getAllByText('NEW').length).toBeGreaterThanOrEqual(2);
  });

  it('has correct teal accent colors on checkboxes', () => {
    render(<StudyView />);
    const checkboxes = screen.getAllByRole('checkbox');
    checkboxes.forEach((cb) => {
      expect(cb).toHaveStyle({ accentColor: '#0D9488' });
    });
  });

  it('applies line-through and muted color to checked topic labels', async () => {
    const user = userEvent.setup();
    render(<StudyView />);

    const limitsLabel = screen.getByText('Limits');
    expect(limitsLabel).toHaveStyle({ textDecoration: 'none' });

    await user.click(screen.getAllByRole('checkbox')[0]);

    expect(limitsLabel).toHaveStyle({ textDecoration: 'line-through', color: '#94a3b8' });
  });

  it('shows disabled button style when not enough topics checked', () => {
    render(<StudyView />);
    const button = screen.getByText(/Study 2 more topics first/);
    expect(button).toHaveStyle({ background: '#cbd5e1' });
  });

  it('shows active button style when enough topics checked', async () => {
    const user = userEvent.setup();
    render(<StudyView />);

    await user.click(screen.getAllByRole('checkbox')[0]);
    await user.click(screen.getAllByRole('checkbox')[1]);

    const button = screen.getByText("I'm Ready — Check Me");
    expect(button).toHaveStyle({ background: '#0D9488' });
  });

  it('shows status tag with appropriate colors', () => {
    render(<StudyView />);
    const newTags = screen.getAllByText('NEW');
    newTags.forEach((tag) => {
      expect(tag).toHaveStyle({ color: '#dc2626' });
    });
    expect(screen.getByText('PARTIAL')).toHaveStyle({ color: '#d97706' });
    expect(screen.getByText('KNOWN')).toHaveStyle({ color: '#16a34a' });
  });

  it('renders progress bar element', () => {
    render(<StudyView />);
    const progressBarWrapper = screen.getByText('Topics covered: 0/4')
      .closest('.card')!
      .querySelector('div[style]');
    expect(progressBarWrapper).toBeTruthy();
  });
});

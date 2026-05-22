import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadinessCheck } from './ReadinessCheck';

const mockNavigate = vi.fn();
let mockLocationState: any = null;

vi.mock('../api', () => ({
  api: {
    readinessCheck: vi.fn(),
  },
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: mockLocationState }),
}));

vi.mock('../components/ChatBox', () => ({
  ChatBox: ({ messages, onSend, loading, placeholder }: {
    messages: Array<{ role: string; content: string }>;
    onSend: (message: string) => void;
    loading: boolean;
    placeholder: string;
  }) => (
    <div data-testid="chat-box">
      <div data-testid="chat-messages">
        {messages.map((m, i) => (
          <div key={i} data-testid={`chat-msg-${m.role}`}>{m.content}</div>
        ))}
      </div>
      {loading && <div data-testid="chat-loading">loading</div>}
      <button
        data-testid="chat-send"
        onClick={() => onSend('test answer')}
        disabled={loading}
      >
        Send
      </button>
      <div data-testid="chat-placeholder">{placeholder}</div>
    </div>
  ),
}));

import { api } from '../api';

function createLocationState(overrides = {}) {
  return {
    courseName: 'Mathematics 101',
    assessmentType: 'Exam',
    topics: ['Algebra', 'Calculus', 'Geometry'],
    ...overrides,
  };
}

function createEval(overrides = {}) {
  return {
    readinessLevel: 'STRONG' as const,
    topicsToReview: [] as string[],
    message: 'You are well prepared!',
    ...overrides,
  };
}

function createReadinessResponse(overrides = {}) {
  return {
    reply: 'Good answer!',
    isComplete: false,
    evaluation: null,
    updatedHistory: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockLocationState = null;
});

describe('ReadinessCheck', () => {
  it('uses demo readiness context when opened directly without location state', () => {
    render(<ReadinessCheck />);
    expect(screen.getByRole('heading', { name: /Data Structures 02/ })).toBeInTheDocument();
    expect(screen.getByTestId('chat-box')).toBeInTheDocument();
  });

  it('renders course name in the header when state is present', () => {
    mockLocationState = createLocationState();
    render(<ReadinessCheck />);
    expect(screen.getByRole('heading', { name: /Readiness Check/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Mathematics 101/ })).toBeInTheDocument();
  });

  it('renders the initial assistant message in the chat', () => {
    mockLocationState = createLocationState();
    render(<ReadinessCheck />);
    expect(screen.getByText(/Great work studying!/)).toBeInTheDocument();
  });

  it('shows ChatBox initially when no result yet', () => {
    mockLocationState = createLocationState();
    render(<ReadinessCheck />);
    expect(screen.getByTestId('chat-box')).toBeInTheDocument();
  });

  it('renders custom placeholder text in ChatBox', () => {
    mockLocationState = createLocationState();
    render(<ReadinessCheck />);
    expect(screen.getByTestId('chat-placeholder').textContent).toBe('Type your answer...');
  });

  it('calls readinessCheck API when user sends a message', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(createReadinessResponse());
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(api.readinessCheck).toHaveBeenCalledWith({
      courseName: 'Mathematics 101',
      topics: ['Algebra', 'Calculus', 'Geometry'],
      assessmentType: 'Exam',
      message: 'test answer',
      conversationHistory: expect.any(Array),
    });
  });

  it('shows loading state while waiting for API response', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByTestId('chat-loading')).toBeInTheDocument();
  });

  it('shows error message in chat when API fails', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('fail'));
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText('Something went wrong. Try again.')).toBeInTheDocument();
  });

  it('shows result card when API returns isComplete=true', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({ isComplete: true, evaluation: createEval() })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText("You're Ready!")).toBeInTheDocument();
    expect(screen.queryByTestId('chat-box')).not.toBeInTheDocument();
  });

  it('shows STRONG result with "You\'re Ready!" message', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({ readinessLevel: 'STRONG', message: 'You are well prepared!' }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText("You're Ready!")).toBeInTheDocument();
    expect(screen.getByText('You are well prepared!')).toBeInTheDocument();
  });

  it('shows PARTIAL result with "Almost There!" message', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({
          readinessLevel: 'PARTIAL',
          message: 'You know some topics but need review.',
          topicsToReview: ['Calculus'],
        }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText('Almost There!')).toBeInTheDocument();
    expect(screen.getByText('You know some topics but need review.')).toBeInTheDocument();
  });

  it('shows WEAK result with "Keep Going!" and no primary CTA button', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({
          readinessLevel: 'WEAK',
          message: 'You should study more.',
          topicsToReview: ['Algebra', 'Calculus', 'Geometry'],
        }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText('Keep Going!')).toBeInTheDocument();
    expect(screen.queryByText('Start Your Assignment')).not.toBeInTheDocument();
    expect(screen.queryByText('Review & Start')).not.toBeInTheDocument();
  });

  it('shows STRONG CTA button "Start Your Assignment"', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({ readinessLevel: 'STRONG' }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText('Start Your Assignment')).toBeInTheDocument();
  });

  it('shows PARTIAL CTA button "Review & Start"', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({ readinessLevel: 'PARTIAL' }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText('Review & Start')).toBeInTheDocument();
  });

  it('displays topics to review when present', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({
          readinessLevel: 'PARTIAL',
          topicsToReview: ['Algebra', 'Calculus'],
        }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.getByText(/Algebra, Calculus/)).toBeInTheDocument();
  });

  it('does not show topics to review when list is empty', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({ topicsToReview: [] }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    expect(screen.queryByText('Topics to revisit:')).not.toBeInTheDocument();
  });

  it('navigates back on "Back to Study" button click', async () => {
    mockLocationState = createLocationState();
    (api.readinessCheck as ReturnType<typeof vi.fn>).mockResolvedValue(
      createReadinessResponse({
        isComplete: true,
        evaluation: createEval({ readinessLevel: 'STRONG' }),
      })
    );
    const user = userEvent.setup();
    render(<ReadinessCheck />);
    await user.click(screen.getByTestId('chat-send'));
    await user.click(screen.getByText('Back to Study'));
    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });
});

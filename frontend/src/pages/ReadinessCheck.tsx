import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ChatBox, ChatMessage } from '../components/ChatBox';
import { ArrowLeft, CheckCircle, ArrowClockwise } from '@phosphor-icons/react';

const DEFAULT_READINESS_STATE = {
  courseName: 'Data Structures 02',
  assessmentType: 'Project Work',
  topics: ['Stacks and Queues', 'Linked Lists', 'Trees and Graphs', 'Complexity Analysis'],
};

export function ReadinessCheck() {
  const location = useLocation();
  const navigate = useNavigate();
  const state =
    (location.state as {
      courseName: string;
      assessmentType: string;
      topics: string[];
    } | null) ?? DEFAULT_READINESS_STATE;

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Great work preparing! Let's do a quick readiness check for ${state?.courseName ?? 'your assignment'} — this will show you exactly what you've mastered and what needs a quick review. Ready? Just answer in your own words — there are no wrong answers here.`,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    readinessLevel: string;
    topicsToReview: string[];
    message: string;
  } | null>(null);

  const handleSend = async (message: string) => {
    const newHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(newHistory);
    setLoading(true);
    try {
      const res = await api.readinessCheck({
        courseName: state.courseName,
        topics: state.topics,
        assessmentType: state.assessmentType,
        message,
        conversationHistory: chatHistory,
      });
      setChatHistory([...newHistory, { role: 'assistant', content: res.reply }]);
      if (res.isComplete && res.evaluation) {
        setResult(res.evaluation);
      }
    } catch {
      setChatHistory([
        ...newHistory,
        { role: 'assistant', content: 'Something went wrong. Try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const LEVEL_CONFIG = {
    STRONG: {
      style: {
        background: 'var(--success-bg)',
        border: '1px solid #86efac',
        color: 'var(--success-text)',
      },
      title: "You're Ready!",
      cta: 'Start Your Assignment',
    },
    PARTIAL: {
      style: {
        background: 'var(--warning-bg)',
        border: '1px solid #fcd34d',
        color: 'var(--warning-text)',
      },
      title: 'Almost There!',
      cta: 'Review & Start',
    },
    WEAK: {
      style: {
        background: 'var(--accent-bg)',
        border: '1px solid var(--accent-border)',
        color: 'var(--accent)',
      },
      title: 'Keep Going!',
      cta: 'Study More First',
    },
  };

  const config = result ? LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG] : null;

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <button
        className="btn-outline"
        onClick={() => navigate(-1)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          marginBottom: 16,
          fontSize: '0.8125rem',
        }}
      >
        <ArrowLeft size={14} weight="bold" />
        Back to Study
      </button>

      <div style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Readiness Check — {state.courseName}</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', marginTop: 4 }}>
          Answer in your own words. There's no grading — this is just for you.
        </p>
      </div>

      {result && config ? (
        <div
          className={`card ${result.readinessLevel === 'STRONG' ? 'readiness-strong-card' : ''}`}
          style={
            result.readinessLevel === 'STRONG'
              ? { padding: '28px 32px' }
              : { background: config.style.background, border: config.style.border }
          }
        >
          {result.readinessLevel === 'STRONG' ? (
            <>
              <div style={{ fontSize: '2.25rem', lineHeight: 1, marginBottom: 8 }}>🎉</div>
              <h2
                style={{
                  margin: '0 0 6px',
                  fontSize: '1.75rem',
                  color: '#065f46',
                  letterSpacing: '-0.02em',
                }}
              >
                You're ready, Matti.
              </h2>
              <p style={{ fontSize: '0.9375rem', color: '#065f46', marginBottom: 16, fontWeight: 500 }}>
                {result.message}
              </p>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <CheckCircle size={22} weight="fill" color={config.style.color} />
                <h3 style={{ margin: 0, color: config.style.color }}>{config.title}</h3>
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)' }}>{result.message}</p>
            </>
          )}
          {result.topicsToReview.length > 0 && (
            <p
              style={{
                fontSize: '0.8125rem',
                color: 'var(--text-secondary)',
                marginTop: 8,
              }}
            >
              Topics to revisit: <strong>{result.topicsToReview.join(', ')}</strong>
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            {result.readinessLevel !== 'WEAK' && (
              <button
                className="btn-accent"
                onClick={() => navigate('/courses')}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {config.cta}
              </button>
            )}
            <button
              className="btn-outline"
              onClick={() => navigate(-1)}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <ArrowClockwise size={14} weight="bold" />
              Back to Study
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            height: 500,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <ChatBox
            messages={chatHistory}
            onSend={handleSend}
            loading={loading}
            placeholder="Type your answer..."
          />
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, ChatMessage } from '../api';
import { ChatBox } from '../components/ChatBox';

interface ReadinessState {
  courseName: string;
  assessmentType: string;
  studyTopics: string[];
}

const RESULT_CONFIG = {
  STRONG: {
    bg: '#e9f7ef', border: '#27ae60', icon: '🎉',
    heading: "You're Ready!",
    cta: 'Start Your Assignment',
  },
  PARTIAL: {
    bg: '#fef9e7', border: '#f39c12', icon: '💪',
    heading: 'Almost There!',
    cta: 'Review & Start',
  },
  WEAK: {
    bg: '#eaf0fb', border: '#7c6fff', icon: '📖',
    heading: 'Keep Going!',
    cta: 'Study More',
  },
};

export function ReadinessCheck() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as ReadinessState | null;

  const [messages, setMessages] = useState<ChatMessage[]>([{
    role: 'assistant',
    content: `Great work studying! Let's do a quick readiness check for **${state?.courseName ?? 'your assignment'}**.\n\nAnswer in your own words — there's no grading here, this is just to help you feel confident before you start. Ready? I'll ask you a few questions one at a time.`,
  }]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    readinessLevel: 'STRONG' | 'PARTIAL' | 'WEAK';
    topicsToReview: string[];
    message: string;
  } | null>(null);

  if (!state) {
    return (
      <div className="container">
        <div className="card">
          <p>No assignment selected. <a href="/courses" style={{ color: '#0f3460' }}>Go back to courses.</a></p>
        </div>
      </div>
    );
  }

  const { courseName, assessmentType, studyTopics } = state;

  const handleSend = async (message: string) => {
    if (result) return; // stop after evaluation
    const updated: ChatMessage[] = [...messages, { role: 'user', content: message }];
    setMessages(updated);
    setLoading(true);
    try {
      const res = await api.readinessCheck(
        courseName, studyTopics, assessmentType, message, messages
      );
      const aiMsg: ChatMessage = { role: 'assistant', content: res.reply };
      setMessages([...updated, aiMsg]);
      if (res.isComplete && res.evaluation) {
        setResult(res.evaluation);
      }
    } catch {
      setMessages([...updated, {
        role: 'assistant',
        content: 'Something went wrong. Please try again.',
      }]);
    } finally {
      setLoading(false);
    }
  };

  const cfg = result ? RESULT_CONFIG[result.readinessLevel] : null;

  return (
    <>
      <div className="card">
        <h2>🎯 Readiness Check</h2>
        <p style={{ fontSize: 13, color: '#888', marginTop: 4 }}>
          {courseName} · {assessmentType}
        </p>
      </div>

      {/* Result card — shown after evaluation */}
      {result && cfg && (
        <div className="card" style={{ border: `2px solid ${cfg.border}`, background: cfg.bg }}>
          <h2 style={{ marginBottom: 8 }}>{cfg.icon} {cfg.heading}</h2>
          <p style={{ fontSize: 15, marginBottom: 12 }}>{result.message}</p>
          {result.topicsToReview.length > 0 && (
            <p style={{ fontSize: 13, color: '#555', marginBottom: 16 }}>
              Topics to revisit: <strong>{result.topicsToReview.join(', ')}</strong>
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {result.readinessLevel !== 'WEAK' && (
              <button onClick={() => navigate('/courses')}>
                {cfg.cta} →
              </button>
            )}
            <button
              onClick={() => navigate(-1)}
              style={{ background: '#f1f3f5', color: '#1a1a2e' }}
            >
              ← Back to Study
            </button>
          </div>
        </div>
      )}

      {/* Chat interface */}
      <div style={{
        background: '#fff', borderRadius: 12,
        border: '1px solid #e0e0e0',
        height: 460, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        <ChatBox
          messages={messages}
          onSend={handleSend}
          loading={loading}
          disabled={!!result}
          placeholder="Type your answer..."
        />
      </div>
    </>
  );
}

import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ChatBox, ChatMessage } from '../components/ChatBox';

export function ReadinessCheck() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    courseName: string; assessmentType: string; topics: string[];
  };

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Great work studying! Let's do a quick readiness check for ${state?.courseName ?? 'your assignment'}. Ready? I'll ask you a few questions — just answer in your own words.`,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ readinessLevel: string; topicsToReview: string[]; message: string } | null>(null);

  if (!state) return <div className="card" style={{ color: '#dc2626' }}>No assignment selected.</div>;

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
      setChatHistory([...newHistory, { role: 'assistant', content: 'Something went wrong. Try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const LEVEL_CONFIG = {
    STRONG: { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', cta: 'Start Your Assignment' },
    PARTIAL: { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', cta: 'Review & Start' },
    WEAK:   { bg: '#f0fdfa', border: '#0D9488', text: '#0D9488', cta: 'Study More First' },
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 20 }}>Readiness Check — {state.courseName}</h2>
        <p style={{ color: '#94a3b8', margin: '4px 0 0', fontSize: 13 }}>
          Answer in your own words. There's no grading — this is just for you.
        </p>
      </div>

      {result ? (
        <div className="card" style={{
          background: LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.bg,
          border: `2px solid ${LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.border}`,
        }}>
          <h3 style={{ marginTop: 0, color: LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.text }}>
            {result.readinessLevel === 'STRONG' ? "You're Ready!" : result.readinessLevel === 'PARTIAL' ? 'Almost There!' : 'Keep Going!'}
          </h3>
          <p style={{ fontSize: 15 }}>{result.message}</p>
          {result.topicsToReview.length > 0 && (
            <p style={{ fontSize: 13, color: '#475569' }}>
              Topics to revisit: <strong>{result.topicsToReview.join(', ')}</strong>
            </p>
          )}
          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            {result.readinessLevel !== 'WEAK' && (
              <button
                onClick={() => navigate('/courses')}
                style={{
                  background: '#0D9488', color: '#fff', border: 'none',
                  borderRadius: 10, padding: '10px 20px', cursor: 'pointer', fontWeight: 700,
                }}
              >
                {LEVEL_CONFIG[result.readinessLevel as keyof typeof LEVEL_CONFIG]?.cta}
              </button>
            )}
            <button
              onClick={() => navigate(-1)}
              style={{
                background: '#fff', color: '#0D9488', border: '2px solid #0D9488',
                borderRadius: 10, padding: '10px 20px', cursor: 'pointer', fontWeight: 600,
              }}
            >
              Back to Study
            </button>
          </div>
        </div>
      ) : (
        <div style={{
          background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12,
          height: 500, display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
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

import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ChatBox, ChatMessage } from '../components/ChatBox';
import { ArrowLeft, CheckCircle } from '@phosphor-icons/react';

interface StudyState {
  courseName: string;
  assessmentType: string;
  topics: string[];
  allTopics: Array<{ topic: string; status: string; reason: string }>;
  teacherDescription?: string;
}

export function StudyView() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as StudyState;

  const [checkedTopics, setCheckedTopics] = useState<Set<number>>(new Set());
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hey! I'm your study guide for ${state?.courseName ?? 'this assignment'}. Think of me as a personal tutor — I can explain any topic, answer your questions, and help you feel ready. What would you like to start with?`,
    },
  ]);
  const [loading, setLoading] = useState(false);

  if (!state)
    return (
      <div className="card empty-state">
        <p style={{ color: 'var(--text-muted)' }}>No assignment selected.</p>
      </div>
    );

  const allTopics =
    state.allTopics ?? state.topics.map((t) => ({ topic: t, status: 'NEW', reason: '' }));
  const doneCount = checkedTopics.size;
  const totalCount = allTopics.length;

  const handleSend = async (message: string) => {
    const newHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(newHistory);
    setLoading(true);
    try {
      const res = await api.sidebarChat({
        courseName: state.courseName,
        topics: state.topics,
        assessmentType: state.assessmentType,
        allTopics: allTopics,
        message,
        conversationHistory: chatHistory,
      });
      setChatHistory([...newHistory, { role: 'assistant', content: res.reply }]);
    } catch {
      setChatHistory([
        ...newHistory,
        { role: 'assistant', content: 'Sorry, something went wrong.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggle = (i: number) => {
    setCheckedTopics((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  const minRequired = Math.ceil(totalCount * 0.5);
  const canProceed = doneCount >= minRequired;

  return (
    <div className="study-view-grid">
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
        <div
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '16px 20px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <button
              className="btn-outline"
              onClick={() => navigate('/courses')}
              style={{ padding: '4px 8px' }}
            >
              <ArrowLeft size={16} weight="bold" />
            </button>
            <div>
              <h3 style={{ margin: 0, fontSize: '0.9rem' }}>{state.courseName}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', margin: 0 }}>
                Topics covered: {doneCount}/{totalCount}
              </p>
            </div>
          </div>
          <div
            style={{
              background: '#f4f4f5',
              borderRadius: 4,
              height: 4,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${totalCount > 0 ? (doneCount / totalCount) * 100 : 0}%`,
                background: 'var(--accent)',
                height: '100%',
                borderRadius: 4,
                transition: 'width 0.3s',
              }}
            />
          </div>
        </div>

        <div
          className="card"
          style={{ flex: 1, overflowY: 'auto' }}
        >
          {allTopics.map((t, i) => (
            <label
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                padding: '10px 0',
                borderBottom: '1px solid var(--border)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={checkedTopics.has(i)}
                onChange={() => toggle(i)}
                style={{
                  marginTop: 3,
                  accentColor: 'var(--accent)',
                  width: 16,
                  height: 16,
                  flexShrink: 0,
                }}
              />
              <div>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    textDecoration: checkedTopics.has(i) ? 'line-through' : 'none',
                    color: checkedTopics.has(i) ? 'var(--text-muted)' : 'var(--text-primary)',
                  }}
                >
                  {t.topic}
                  <span
                    className={`badge ${
                      t.status === 'NEW'
                        ? 'badge-red'
                        : t.status === 'PARTIAL'
                          ? 'badge-yellow'
                          : 'badge-green'
                    }`}
                    style={{ marginLeft: 8 }}
                  >
                    {t.status}
                  </span>
                </div>
                <div
                  style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 3 }}
                >
                  {t.reason}
                </div>
              </div>
            </label>
          ))}
        </div>

        <button
          onClick={() => navigate('/readiness', { state })}
          disabled={!canProceed}
          className={canProceed ? 'btn-accent' : ''}
          style={{
            padding: '12px',
            fontSize: '0.875rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {canProceed ? (
            <>
              <CheckCircle size={18} weight="fill" />I'm Ready — Check Me
            </>
          ) : (
            `Study ${minRequired - doneCount} more topics first`
          )}
        </button>
      </div>

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border)',
            background: 'var(--text-primary)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <strong style={{ fontFamily: 'var(--font-heading)', fontSize: '0.8125rem' }}>
              UniPilot AI Tutor
            </strong>
            <div style={{ fontSize: '0.6875rem', color: '#94a3b8', marginTop: 2 }}>
              Your personal tutor — ask me anything
            </div>
          </div>
          <span
            style={{
              fontSize: '0.625rem',
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: '#fbbf24',
              border: '1px solid #fbbf24',
              padding: '3px 8px',
              borderRadius: 999,
            }}
            title="Claude 3 Haiku on Amazon Bedrock"
          >
            Claude · Bedrock
          </span>
        </div>
        <ChatBox
          messages={chatHistory}
          onSend={handleSend}
          loading={loading}
          placeholder="Ask about any topic..."
        />
      </div>
    </div>
  );
}

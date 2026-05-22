import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, Topic, ChatMessage } from '../api';
import { ChatBox } from '../components/ChatBox';

interface StudyState {
  courseName: string;
  assessmentType: string;
  topics: Topic[];
  studyTopics: string[]; // NEW + PARTIAL only, passed to AI
}

const STATUS_COLOR: Record<string, string> = {
  NEW: '#e74c3c',
  PARTIAL: '#f39c12',
  KNOWN: '#27ae60',
};

export function StudyView() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as StudyState | null;

  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [messages, setMessages] = useState<ChatMessage[]>([{
    role: 'assistant',
    content: `Hi! I'm here to help you understand the topics for **${state?.courseName ?? 'your assignment'}**. Ask me anything — I'll guide you with questions rather than just giving answers. What would you like to explore first?`,
  }]);
  const [loading, setLoading] = useState(false);

  if (!state) {
    return (
      <div className="container">
        <div className="card">
          <p>No assignment selected. <a href="/courses" style={{ color: '#0f3460' }}>Go back to courses.</a></p>
        </div>
      </div>
    );
  }

  const { courseName, assessmentType, topics, studyTopics } = state;
  const doneCount = checked.size;
  const totalCount = topics.length;
  const pct = Math.round((doneCount / totalCount) * 100);
  const canProceed = doneCount >= Math.ceil(totalCount * 0.5);

  const toggleCheck = (i: number) => {
    setChecked(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  const handleSend = async (message: string) => {
    const updated: ChatMessage[] = [...messages, { role: 'user', content: message }];
    setMessages(updated);
    setLoading(true);
    try {
      const res = await api.sidebarChat(courseName, studyTopics, message, messages);
      setMessages([...updated, { role: 'assistant', content: res.reply }]);
    } catch {
      setMessages([...updated, { role: 'assistant', content: 'Something went wrong. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 57px)', overflow: 'hidden' }}>

      {/* Left panel — topic checklist */}
      <div style={{
        width: 360, minWidth: 300, display: 'flex', flexDirection: 'column',
        borderRight: '1px solid #e0e0e0', background: '#f8f9fa', overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e0e0e0', background: '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>{courseName}</h3>
            <span style={{ fontSize: 13, color: '#888' }}>{doneCount}/{totalCount}</span>
          </div>
          <div style={{ background: '#eee', borderRadius: 4, height: 6, marginTop: 8 }}>
            <div style={{
              width: `${pct}%`, background: '#7c6fff',
              height: '100%', borderRadius: 4, transition: 'width 0.3s',
            }} />
          </div>
        </div>

        {/* Topic list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px' }}>
          {topics.map((t, i) => (
            <label key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '10px 0', borderBottom: '1px solid #eee', cursor: 'pointer',
            }}>
              <input
                type="checkbox"
                checked={checked.has(i)}
                onChange={() => toggleCheck(i)}
                style={{ marginTop: 3, width: 'auto' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: 14, fontWeight: 600,
                  textDecoration: checked.has(i) ? 'line-through' : 'none',
                  color: checked.has(i) ? '#aaa' : '#1a1a2e',
                }}>
                  {t.topic}
                  <span style={{
                    marginLeft: 8, fontSize: 11,
                    color: STATUS_COLOR[t.status] ?? '#888',
                    fontWeight: 400,
                  }}>
                    {t.status}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{t.reason}</div>
              </div>
            </label>
          ))}
        </div>

        {/* Ready button */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #e0e0e0', background: '#fff' }}>
          {canProceed ? (
            <button
              onClick={() => navigate('/readiness', { state: { courseName, assessmentType, studyTopics } })}
              style={{ width: '100%' }}
            >
              ✅ I'm Ready — Check Me
            </button>
          ) : (
            <button disabled style={{ width: '100%', opacity: 0.4 }}>
              Study {Math.ceil(totalCount * 0.5) - doneCount} more topic(s) first
            </button>
          )}
          <button
            onClick={() => navigate(-1)}
            style={{ width: '100%', marginTop: 8, background: '#f1f3f5', color: '#1a1a2e' }}
          >
            ← Back
          </button>
        </div>
      </div>

      {/* Right panel — AI sidebar */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{
          padding: '12px 20px', borderBottom: '1px solid #e0e0e0',
          background: '#1a1a2e', color: '#fff',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontSize: 18 }}>🤖</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>UniPilot AI Guide</div>
            <div style={{ fontSize: 12, color: '#aaa' }}>Asks questions — doesn't give answers directly</div>
          </div>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <ChatBox
            messages={messages}
            onSend={handleSend}
            loading={loading}
            placeholder="Ask about any topic..."
          />
        </div>
      </div>
    </div>
  );
}

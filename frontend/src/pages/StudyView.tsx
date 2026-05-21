import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { ChatBox, ChatMessage } from '../components/ChatBox';

interface StudyState {
  courseName: string;
  assessmentType: string;
  topics: string[];
  allTopics: Array<{ topic: string; status: string; reason: string }>;
}

export function StudyView() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as StudyState;

  const [checkedTopics, setCheckedTopics] = useState<Set<number>>(new Set());
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hi! I'm here to help you understand the topics for ${state?.courseName ?? 'your assignment'}. What would you like to explore first?`,
    },
  ]);
  const [loading, setLoading] = useState(false);

  if (!state) return <div className="card" style={{ color: '#dc2626' }}>No assignment selected.</div>;

  const allTopics = state.allTopics ?? state.topics.map(t => ({ topic: t, status: 'NEW', reason: '' }));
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
        message,
        conversationHistory: chatHistory,
      });
      setChatHistory([...newHistory, { role: 'assistant', content: res.reply }]);
    } catch {
      setChatHistory([...newHistory, { role: 'assistant', content: 'Sorry, something went wrong.' }]);
    } finally {
      setLoading(false);
    }
  };

  const toggle = (i: number) => {
    setCheckedTopics(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  return (
    <div style={{ display: 'flex', gap: 20, height: 'calc(100vh - 100px)' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="card" style={{ flex: 'none' }}>
          <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>{state.courseName}</h3>
          <p style={{ color: '#94a3b8', margin: 0, fontSize: 13 }}>
            Topics covered: {doneCount}/{totalCount}
          </p>
          <div style={{ marginTop: 8, background: '#e2e8f0', borderRadius: 6, height: 6 }}>
            <div style={{
              width: `${totalCount > 0 ? (doneCount / totalCount) * 100 : 0}%`,
              background: '#0D9488', height: '100%', borderRadius: 6, transition: 'width 0.3s',
            }} />
          </div>
        </div>

        <div className="card" style={{ flex: 1, overflowY: 'auto' }}>
          {allTopics.map((t, i) => (
            <label key={i} style={{
              display: 'flex', alignItems: 'flex-start', gap: 12,
              padding: '10px 0', borderBottom: '1px solid #e2e8f0', cursor: 'pointer',
            }}>
              <input
                type="checkbox"
                checked={checkedTopics.has(i)}
                onChange={() => toggle(i)}
                style={{ marginTop: 2, accentColor: '#0D9488' }}
              />
              <div>
                <div style={{
                  fontWeight: 600, fontSize: 14,
                  textDecoration: checkedTopics.has(i) ? 'line-through' : 'none',
                  color: checkedTopics.has(i) ? '#94a3b8' : '#134E4A',
                }}>
                  {t.topic}
                  <span style={{ marginLeft: 8, fontSize: 11, color: t.status === 'NEW' ? '#dc2626' : t.status === 'PARTIAL' ? '#d97706' : '#16a34a' }}>
                    {t.status}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{t.reason}</div>
              </div>
            </label>
          ))}
        </div>

        <button
          onClick={() => navigate('/readiness', { state })}
          style={{
            background: doneCount >= Math.ceil(totalCount * 0.5) ? '#0D9488' : '#cbd5e1',
            color: '#fff', border: 'none', borderRadius: 10,
            padding: '14px', fontSize: 16, cursor: 'pointer', fontWeight: 700,
          }}
        >
          {doneCount >= Math.ceil(totalCount * 0.5) ? "I'm Ready — Check Me" : `Study ${Math.ceil(totalCount * 0.5) - doneCount} more topics first`}
        </button>
      </div>

      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden',
      }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', background: '#134E4A', color: '#fff' }}>
          <strong>UniPilot AI Guide</strong>
          <span style={{ fontSize: 12, color: '#99f6e4', marginLeft: 8 }}>Asks questions, doesn't give answers</span>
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

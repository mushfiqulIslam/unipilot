import { useState, useEffect, useRef } from 'react';
import { ChatMessage } from '../api';

interface Props {
  messages: ChatMessage[];
  onSend: (message: string) => void;
  loading: boolean;
  placeholder?: string;
  disabled?: boolean;
}

export function ChatBox({ messages, onSend, loading, placeholder = 'Type your message...', disabled = false }: Props) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = () => {
    if (!input.trim() || loading || disabled) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex',
            justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
          }}>
            <div style={{
              background: m.role === 'user' ? '#0f3460' : '#f1f3f5',
              color: m.role === 'user' ? '#fff' : '#1a1a2e',
              padding: '10px 14px',
              borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              maxWidth: '78%',
              fontSize: 14,
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
            }}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              background: '#f1f3f5', color: '#888',
              padding: '10px 14px', borderRadius: '16px 16px 16px 4px',
              fontSize: 13,
            }}>
              UniPilot is thinking...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        display: 'flex', gap: 8, padding: '12px 16px',
        borderTop: '1px solid #eee', background: '#fff',
      }}>
        <input
          style={{
            flex: 1, padding: '10px 14px',
            borderRadius: 8, border: '1.5px solid #d0d0d0',
            fontSize: 14, outline: 'none', marginBottom: 0,
          }}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
          placeholder={disabled ? 'Readiness check complete' : placeholder}
          disabled={loading || disabled}
        />
        <button
          onClick={send}
          disabled={loading || disabled || !input.trim()}
          style={{
            background: '#7c6fff', color: '#fff', border: 'none',
            borderRadius: 8, padding: '10px 18px',
            cursor: 'pointer', fontWeight: 600, fontSize: 14,
            opacity: (loading || disabled || !input.trim()) ? 0.5 : 1,
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}

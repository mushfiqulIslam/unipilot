import { useEffect, useRef, useState } from 'react';
import { PaperPlaneRight } from '@phosphor-icons/react';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatBoxProps {
  messages: ChatMessage[];
  onSend: (message: string) => void;
  loading: boolean;
  placeholder?: string;
}

export function ChatBox({
  messages,
  onSend,
  loading,
  placeholder = 'Type your message...',
}: ChatBoxProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof bottomRef.current?.scrollIntoView === 'function') {
      bottomRef.current.scrollIntoView({ block: 'end' });
    }
  }, [messages, loading]);

  const send = () => {
    if (!input.trim() || loading) return;
    onSend(input.trim());
    setInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              background: m.role === 'user' ? 'var(--text-primary)' : '#f4f4f5',
              color: m.role === 'user' ? '#fff' : 'var(--text-primary)',
              borderRadius: m.role === 'user' ? '10px 10px 2px 10px' : '10px 10px 10px 2px',
              padding: '10px 14px',
              maxWidth: '82%',
              fontSize: '0.8125rem',
              lineHeight: 1.55,
            }}
          >
            {m.content}
          </div>
        ))}
        {loading && (
          <div
            style={{
              alignSelf: 'flex-start',
              background: '#f4f4f5',
              color: 'var(--text-secondary)',
              borderRadius: '10px 10px 10px 2px',
              padding: '12px 16px',
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
            aria-label="Claude is thinking"
            role="status"
          >
            <span className="ai-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span style={{ fontStyle: 'italic' }}>Claude is thinking…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div
        style={{
          display: 'flex',
          gap: 8,
          padding: '10px 14px',
          borderTop: '1px solid var(--border)',
        }}
      >
        <input
          style={{
            flex: 1,
            padding: '8px 12px',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
            fontSize: '0.8125rem',
            background: '#f4f4f5',
          }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder={placeholder}
          disabled={loading}
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          style={{
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <PaperPlaneRight size={18} weight="fill" />
        </button>
      </div>
    </div>
  );
}

import { Topic } from '../api';

interface Props {
  topics: Topic[];
}

const STATUS = {
  NEW:     { bg: '#fde8e8', border: '#e74c3c', label: '🔴 New topic',      color: '#c0392b' },
  PARTIAL: { bg: '#fef9e7', border: '#f39c12', label: '🟡 Partial knowledge', color: '#b7770d' },
  KNOWN:   { bg: '#e9f7ef', border: '#27ae60', label: '🟢 Already known',  color: '#1e8449' },
};

export function TopicList({ topics }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {topics.map((t, i) => {
        const s = STATUS[t.status];
        return (
          <div key={i} style={{
            background: s.bg,
            border: `1.5px solid ${s.border}`,
            borderRadius: 8,
            padding: '10px 14px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{t.topic}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: s.color }}>{s.label}</span>
            </div>
            <div style={{ fontSize: 13, color: '#555' }}>{t.reason}</div>
          </div>
        );
      })}
    </div>
  );
}

interface Topic {
  topic: string;
  status: 'NEW' | 'PARTIAL' | 'KNOWN';
  reason: string;
}

const STATUS_CONFIG = {
  NEW:     { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626', label: 'New' },
  PARTIAL: { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Partial' },
  KNOWN:   { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Known' },
};

export function TopicList({ topics }: { topics: Topic[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {topics.map((t, i) => {
        const cfg = STATUS_CONFIG[t.status];
        return (
          <div key={i} style={{
            border: `2px solid ${cfg.border}`, background: cfg.bg,
            borderRadius: 12, padding: '12px 16px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{t.topic}</span>
              <span style={{
                background: cfg.border, color: '#fff', fontSize: 11,
                padding: '1px 8px', borderRadius: 999, fontWeight: 600,
              }}>{cfg.label}</span>
            </div>
            <div style={{ fontSize: 13, color: '#475569' }}>{t.reason}</div>
          </div>
        );
      })}
    </div>
  );
}

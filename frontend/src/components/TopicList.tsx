interface Topic {
  topic: string;
  status: 'NEW' | 'PARTIAL' | 'KNOWN';
  reason: string;
}

const STATUS_CLASS = {
  NEW: { badge: 'badge-red', label: 'New' },
  PARTIAL: { badge: 'badge-yellow', label: 'Partial' },
  KNOWN: { badge: 'badge-green', label: 'Known' },
};

export function TopicList({ topics }: { topics: Topic[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {topics.map((t, i) => {
        const cfg = STATUS_CLASS[t.status];
        return (
          <div
            key={i}
            style={{
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              borderRadius: 'var(--radius)',
              padding: '14px 16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: '0.875rem' }}>
                {t.topic}
              </span>
              <span className={`badge ${cfg.badge}`}>{cfg.label}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t.reason}
            </div>
          </div>
        );
      })}
    </div>
  );
}

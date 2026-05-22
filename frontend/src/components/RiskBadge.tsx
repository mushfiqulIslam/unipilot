interface Props {
  level: 'red' | 'yellow' | 'green';
}

const CONFIG = {
  red:    { emoji: '🔴', label: 'High Risk',     bg: '#fde8e8', color: '#c0392b', border: '#e74c3c' },
  yellow: { emoji: '🟡', label: 'Moderate Risk', bg: '#fef9e7', color: '#b7770d', border: '#f39c12' },
  green:  { emoji: '🟢', label: 'On Track',      bg: '#e9f7ef', color: '#1e8449', border: '#27ae60' },
};

export function RiskBadge({ level }: Props) {
  const c = CONFIG[level];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      background: c.bg, color: c.color,
      border: `1px solid ${c.border}`,
      padding: '4px 12px', borderRadius: 999,
      fontWeight: 700, fontSize: 13,
    }}>
      {c.emoji} {c.label}
    </span>
  );
}

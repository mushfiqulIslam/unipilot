export function RiskBadge({ level }: { level: 'red' | 'yellow' | 'green' }) {
  const config = {
    red:    { label: 'High Risk', bg: '#fef2f2', border: '#fca5a5', text: '#dc2626' },
    yellow: { label: 'Moderate',  bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
    green:  { label: 'On Track',  bg: '#f0fdf4', border: '#86efac', text: '#16a34a' },
  }[level];
  return (
    <span style={{
      background: config.bg, color: config.text,
      padding: '4px 14px', borderRadius: 999, fontWeight: 700, fontSize: 13,
      border: `2px solid ${config.border}`,
    }}>
      {config.label}
    </span>
  );
}

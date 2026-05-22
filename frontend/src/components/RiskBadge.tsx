export function RiskBadge({ level }: { level: 'red' | 'yellow' | 'green' }) {
  return (
    <span
      className={`badge ${
        level === 'red' ? 'badge-red' : level === 'yellow' ? 'badge-yellow' : 'badge-green'
      }`}
    >
      {level === 'red' ? 'High Risk' : level === 'yellow' ? 'Moderate' : 'On Track'}
    </span>
  );
}

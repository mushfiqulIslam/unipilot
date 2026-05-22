interface Props {
  earned: number;
  total: number;
  estimate: string;
  needed: number;
}

export function ProgressBar({ earned, total, estimate, needed }: Props) {
  const pct = Math.min(100, Math.round((earned / total) * 100));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}>
        <span><strong>{earned}</strong> / {total} credits completed</span>
        <span style={{ color: '#7c6fff', fontWeight: 700 }}>{pct}%</span>
      </div>
      <div style={{ background: '#eee', borderRadius: 8, height: 10, overflow: 'hidden' }}>
        <div style={{
          width: `${pct}%`,
          background: 'linear-gradient(90deg, #7c6fff, #0f3460)',
          height: '100%',
          borderRadius: 8,
          transition: 'width 0.6s ease',
        }} />
      </div>
      <div style={{ marginTop: 8, fontSize: 13, color: '#666', display: 'flex', justifyContent: 'space-between' }}>
        <span>Estimated graduation: <strong>{estimate}</strong></span>
        {needed > 0 && (
          <span style={{ color: '#c0392b', fontWeight: 600 }}>
            ⚠ Need {needed} cr this semester
          </span>
        )}
      </div>
    </div>
  );
}

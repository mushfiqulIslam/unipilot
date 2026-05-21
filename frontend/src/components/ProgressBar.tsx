export function ProgressBar({
  earned, total, estimate, needed,
}: { earned: number; total: number; estimate: string; needed: number }) {
  const pct = Math.min(100, Math.round((earned / total) * 100));
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>{earned} / {total} credits</span>
        <span style={{ color: '#64748b' }}>{pct}%</span>
      </div>
      <div style={{ background: '#e2e8f0', borderRadius: 8, height: 12, overflow: 'hidden' }}>
        <div
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          style={{ width: `${pct}%`, background: '#0D9488', height: '100%', borderRadius: 8, transition: 'width 0.5s' }}
        />
      </div>
      <div style={{ marginTop: 8, fontSize: 13, color: '#475569' }}>
        Estimated graduation: <strong>{estimate}</strong>
        {needed > 0 && <span style={{ marginLeft: 16, color: '#d97706' }}>
          Need <strong>{needed} cr</strong> this semester
        </span>}
      </div>
    </div>
  );
}

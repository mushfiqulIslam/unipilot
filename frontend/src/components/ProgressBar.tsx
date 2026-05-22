import { motion } from 'framer-motion';

export function ProgressBar({
  earned,
  total,
  estimate,
  needed,
}: {
  earned: number;
  total: number;
  estimate: string;
  needed: number;
}) {
  const pct = Math.min(100, Math.round((earned / total) * 100));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: '1.05rem' }}>
          {earned} / {total} credits
        </span>
        <span style={{ fontFamily: 'var(--font-heading)', color: 'var(--text-muted)', fontWeight: 600 }}>
          {pct}%
        </span>
      </div>
      <div
        style={{
          background: '#f4f4f5',
          borderRadius: 4,
          height: 6,
          overflow: 'hidden',
        }}
      >
        <motion.div
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          style={{
            height: '100%',
            background: pct < 10 ? 'var(--danger)' : pct < 50 ? 'var(--warning)' : 'var(--accent)',
            borderRadius: 4,
          }}
        />
      </div>
      <div style={{ marginTop: 10, fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
        Estimated graduation:{' '}
        <strong style={{ color: 'var(--text-primary)' }}>{estimate}</strong>
        {needed > 0 && (
          <span style={{ marginLeft: 20, color: 'var(--warning-text)' }}>
            Need <strong>{needed} cr</strong> this semester
          </span>
        )}
      </div>
    </div>
  );
}

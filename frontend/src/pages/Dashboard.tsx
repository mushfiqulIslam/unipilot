import { useEffect, useState } from 'react';
import { api, ProgressData } from '../api';
import { RiskBadge } from '../components/RiskBadge';
import { ProgressBar } from '../components/ProgressBar';
import { Link } from 'react-router-dom';

const DEMO_STUDENT = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

export function Dashboard() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getProgress(DEMO_STUDENT).then(setData).catch(e => setError(e.message));
  }, []);

  if (error) return <div className="card" style={{ color: '#dc2626' }}>Error: {error}</div>;
  if (!data) return <div className="card">Loading your progress...</div>;

  return (
    <>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Welcome back, Matti</h2>
          <RiskBadge level={data.riskLevel} />
        </div>

        <ProgressBar
          earned={data.earnedCredits}
          total={data.totalCredits}
          estimate={data.graduationEstimate}
          needed={data.creditsNeededThisSemester}
        />

        {data.riskLevel === 'red' && (
          <div style={{
            background: '#fef2f2', border: '2px solid #fca5a5',
            borderRadius: 12, padding: 16, marginBottom: 16,
          }}>
            <strong style={{ color: '#dc2626' }}>You need {data.creditsNeededThisSemester} credits this semester</strong>
            <p style={{ margin: '8px 0 0', color: '#475569', fontSize: 14 }}>
              Your study right expires soon. Let's tackle one assignment at a time to get back on track.
            </p>
          </div>
        )}

        {data.streakDays > 0 && (
          <div style={{ fontSize: 14, color: '#0D9488', fontWeight: 600 }}>
            {data.streakDays}-day streak — keep it up!
          </div>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Recent Completions</h3>
        {data.recentCredits.length === 0 ? (
          <p style={{ color: '#94a3b8' }}>No completed credits yet. Start with a course below.</p>
        ) : (
          data.recentCredits.map((rc, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '8px 0', borderBottom: i < data.recentCredits.length - 1 ? '1px solid #e2e8f0' : 'none',
            }}>
              <span style={{ fontSize: 14 }}>{rc.name}</span>
              <span style={{ fontSize: 13, color: '#475569' }}>
                {rc.credits}cr &middot; Grade {rc.grade}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="card" style={{ textAlign: 'center' }}>
        <h3 style={{ marginTop: 0 }}>Ready to study?</h3>
        <p style={{ color: '#475569', marginBottom: 16 }}>
          Pick an assignment to get your personalized study plan.
        </p>
        <Link to="/courses">
          <button style={{
            background: '#0D9488', color: '#fff', border: 'none',
            borderRadius: 12, padding: '12px 28px', fontSize: 16,
            cursor: 'pointer', fontWeight: 600,
          }}>
            Browse My Courses
          </button>
        </Link>
      </div>
    </>
  );
}

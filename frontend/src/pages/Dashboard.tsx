import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ProgressData } from '../api';
import { RiskBadge } from '../components/RiskBadge';
import { ProgressBar } from '../components/ProgressBar';

export function Dashboard() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getProgress().then(setData).catch(e => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="card">
        <p className="status-error">Failed to load dashboard: {error}</p>
      </div>
    );
  }

  if (!data) {
    return <div className="card"><p style={{ color: '#888' }}>Loading your progress...</p></div>;
  }

  return (
    <>
      {/* Header card */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>👋 Welcome back, Matti</h2>
          <RiskBadge level={data.riskLevel} />
          {data.streakDays > 0 && (
            <span style={{ marginLeft: 'auto', fontSize: 14, color: '#7c6fff', fontWeight: 600 }}>
              🔥 {data.streakDays}-day streak
            </span>
          )}
        </div>
        <ProgressBar
          earned={data.earnedCredits}
          total={data.totalCredits}
          estimate={data.graduationEstimate}
          needed={data.creditsNeededThisSemester}
        />
      </div>

      {/* At-risk warning */}
      {data.riskLevel === 'red' && (
        <div className="card" style={{ border: '2px solid #e74c3c', background: '#fde8e8' }}>
          <h3 style={{ color: '#c0392b', marginBottom: 8 }}>⚠️ You are behind pace</h3>
          <p style={{ fontSize: 14, color: '#555', marginBottom: 12 }}>
            You need <strong>{data.creditsNeededThisSemester} credits this semester</strong> to stay on track for graduation.
            Let's tackle one assignment at a time.
          </p>
          <Link to="/courses">
            <button>📚 Start a Course Now</button>
          </Link>
        </div>
      )}

      {data.riskLevel === 'yellow' && (
        <div className="card" style={{ border: '2px solid #f39c12', background: '#fef9e7' }}>
          <h3 style={{ color: '#b7770d', marginBottom: 8 }}>📌 Slightly behind</h3>
          <p style={{ fontSize: 14, color: '#555', marginBottom: 12 }}>
            You are a little behind pace. Complete <strong>{data.creditsNeededThisSemester} credits this semester</strong> to get back on track.
          </p>
          <Link to="/courses">
            <button>📚 Browse Courses</button>
          </Link>
        </div>
      )}

      {/* Recent completions */}
      <div className="card">
        <h2>Recent Completions</h2>
        {data.recentCredits.length === 0 ? (
          <p style={{ color: '#888', fontSize: 14, marginTop: 8 }}>
            No completed credits yet. Start with a course below.
          </p>
        ) : (
          <div style={{ marginTop: 8 }}>
            {data.recentCredits.map((rc, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 0', borderBottom: i < data.recentCredits.length - 1 ? '1px solid #eee' : 'none',
              }}>
                <span style={{ fontSize: 14 }}>{rc.name}</span>
                <span style={{ fontSize: 13, color: '#666' }}>
                  {rc.credits}cr &nbsp;·&nbsp; Grade {rc.grade}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CTA */}
      {data.riskLevel === 'green' && (
        <div className="card" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: 8 }}>✅ You're on track!</h2>
          <p style={{ color: '#666', marginBottom: 16, fontSize: 14 }}>
            Keep the momentum going. Pick your next assignment to get a personalized study plan.
          </p>
          <Link to="/courses">
            <button>📚 Browse My Courses →</button>
          </Link>
        </div>
      )}
    </>
  );
}

import { useEffect, useState } from 'react';
import { api, ProgressData } from '../api';
import { RiskBadge } from '../components/RiskBadge';
import { ProgressBar } from '../components/ProgressBar';
import { Link } from 'react-router-dom';
import { ArrowRight, Fire, Clock, Books } from '@phosphor-icons/react';

const DEMO_STUDENT = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

export function Dashboard() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getProgress(DEMO_STUDENT).then(setData).catch((e) => setError(e.message));
  }, []);

  if (error)
    return (
      <>
        <div
          style={{
            marginBottom: 20,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 320px' }}>
            <h1
              className="hero-gradient-text"
              style={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.15, margin: 0 }}
            >
              Your AI copilot to graduation
            </h1>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '0.875rem',
                margin: '6px 0 0',
                maxWidth: 520,
              }}
            >
              Personalised study plans, a tutor in your pocket, and a readiness check before every
              assignment — so no Finnish student gets left behind.
            </p>
          </div>
          <span className="bedrock-badge" title="AI powered by Claude 3 Haiku on Amazon Bedrock">
            Powered by Amazon Bedrock · Claude 3
          </span>
        </div>
        <div className="card empty-state">
          <Books size={32} color="var(--text-muted)" />
          <h3 style={{ marginTop: 12 }}>Couldn't reach your progress data</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginTop: 6 }}>
            You can still browse courses and try the AI tutor while we reconnect.
          </p>
          <Link to="/courses">
            <button
              className="btn-accent"
              style={{
                marginTop: 14,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 24px',
              }}
            >
              Browse My Courses
              <ArrowRight size={16} weight="bold" />
            </button>
          </Link>
        </div>
      </>
    );

  if (!data)
    return (
      <div className="card empty-state">
        <Books size={32} color="var(--text-muted)" />
        <h3 style={{ marginTop: 12 }}>Loading your progress...</h3>
      </div>
    );

  return (
    <>
      <div
        style={{
          marginBottom: 20,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: '1 1 320px' }}>
          <h1
            className="hero-gradient-text"
            style={{
              fontSize: '1.75rem',
              fontWeight: 700,
              lineHeight: 1.15,
              margin: 0,
            }}
          >
            Your AI copilot to graduation
          </h1>
          <p
            style={{
              color: 'var(--text-secondary)',
              fontSize: '0.875rem',
              margin: '6px 0 0',
              maxWidth: 520,
            }}
          >
            Personalised study plans, a tutor in your pocket, and a readiness check before every
            assignment — so no Finnish student gets left behind.
          </p>
        </div>
        <span className="bedrock-badge" title="AI powered by Claude 3 Haiku on Amazon Bedrock">
          Powered by Amazon Bedrock · Claude 3
        </span>
      </div>

      <div className="card" style={{ padding: '28px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem' }}>Welcome back, Matti</h2>
          <RiskBadge level={data.riskLevel} />
        </div>

        <ProgressBar
          earned={data.earnedCredits}
          total={data.totalCredits}
          estimate={data.graduationEstimate}
          needed={data.creditsNeededThisSemester}
        />

        {data.riskLevel === 'red' && (
          <div
            style={{
              background: 'var(--danger-bg)',
              border: '1px solid #fca5a5',
              borderRadius: 'var(--radius)',
              padding: 16,
              marginTop: 20,
            }}
          >
            <strong style={{ color: 'var(--danger-text)', fontSize: '0.875rem' }}>
              You need {data.creditsNeededThisSemester} credits this degree
            </strong>
            <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
              Your study right expires soon. Let's tackle one assignment at a time to get back on
              track.
            </p>
          </div>
        )}

        {data.streakDays > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginTop: 16,
              fontSize: '0.8125rem',
              color: 'var(--warning-text)',
              fontWeight: 500,
            }}
          >
            <Fire size={16} weight="fill" />
            {data.streakDays}-day streak — keep it up!
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 0 }}>
            <Clock size={18} weight="fill" color="var(--text-muted)" />
            Recent Completions
          </h3>
          {data.recentCredits.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', marginTop: 8 }}>
              No completed credits yet.
            </p>
          ) : (
            <div style={{ marginTop: 12 }}>
              {data.recentCredits.map((rc, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderBottom: i < data.recentCredits.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <span style={{ fontSize: '0.8125rem', fontWeight: 500 }}>{rc.name}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {rc.credits}cr · Grade {rc.grade}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: 12 }}>
          <Books size={28} color="var(--text-muted)" />
          <h3 style={{ margin: 0 }}>Ready to study?</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem' }}>
            Pick an assignment to get your personalized study plan.
          </p>
          <Link to="/courses">
            <button
              className="btn-accent"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 24px',
                fontSize: '0.875rem',
              }}
            >
              Browse My Courses
              <ArrowRight size={16} weight="bold" />
            </button>
          </Link>
        </div>
      </div>
    </>
  );
}

import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

interface HealthStatus {
  status: string;
  timestamp: string;
  team: string;
}

export function HomePage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<HealthStatus>('/health')
      .then(setHealth)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <div className="card">
        <h2>Welcome!</h2>
        <p>
          This is your team's hackathon environment. The frontend is served via
          CloudFront, the API runs on Lambda, and data is stored in DynamoDB and S3.
        </p>
        <p style={{ marginTop: '1rem' }}>
          Edit <code>frontend/src/</code> for the UI and <code>backend/src/routes/</code> for the API.
          Run <code>npm run deploy</code> from the root to deploy changes.
        </p>
      </div>

      <div className="card">
        <h2>API Health Check</h2>
        {error && <p className="status-error">Error: {error}</p>}
        {health && (
          <>
            <p>Status: <span className="status-ok">{health.status}</span></p>
            <p>Team: {health.team}</p>
            <p>Timestamp: {health.timestamp}</p>
          </>
        )}
        {!health && !error && <p>Loading...</p>}
      </div>
    </>
  );
}

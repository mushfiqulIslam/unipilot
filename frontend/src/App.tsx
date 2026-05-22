import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { CourseList } from './pages/CourseList';
import { AssignmentDetail } from './pages/AssignmentDetail';
import { StudyView } from './pages/StudyView';
import { ReadinessCheck } from './pages/ReadinessCheck';
import { DataPage } from './pages/Data';

// StudyView is full-screen — no header/nav/container
function useIsFullscreen() {
  const { pathname } = useLocation();
  return pathname === '/study';
}

export function App() {
  const fullscreen = useIsFullscreen();

  if (fullscreen) {
    return (
      <>
        {/* Minimal top bar for full-screen study view */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '10px 20px', background: '#1a1a2e',
          borderBottom: '1px solid #333',
        }}>
          <Link to="/" style={{ color: '#7c6fff', textDecoration: 'none', fontWeight: 700, fontSize: 16 }}>
            🎓 UniPilot
          </Link>
          <span style={{ color: '#666', fontSize: 13 }}>/ Study Mode</span>
        </div>
        <Routes>
          <Route path="/study" element={<StudyView />} />
        </Routes>
      </>
    );
  }

  return (
    <>
      <header>
        <h1>🎓 UniPilot</h1>
        <p>AI Academic Copilot · Digivisio 2030</p>
      </header>

      <nav>
        <Link to="/">Dashboard</Link>
        <Link to="/courses">Courses</Link>
        <Link to="/data">Dataset</Link>
      </nav>

      <div className="container">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/courses" element={<CourseList />} />
          <Route path="/assignment/:courseUnitId/:assessmentItemId" element={<AssignmentDetail />} />
          <Route path="/readiness" element={<ReadinessCheck />} />
          <Route path="/data" element={<DataPage />} />
        </Routes>
      </div>
    </>
  );
}

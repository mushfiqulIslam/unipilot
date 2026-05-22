import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { CourseList } from './pages/CourseList';
import { AssignmentDetail } from './pages/AssignmentDetail';
import { StudyView } from './pages/StudyView';
import { ReadinessCheck } from './pages/ReadinessCheck';
import { DataPage } from './pages/Data';
import { LandingPage } from './pages/LandingPage';

export function App() {
  const { pathname } = useLocation();
  const isStudyView = pathname === '/study';
  const isLanding = pathname === '/';

  return (
    <>
      {isLanding && (
        <Routes>
          <Route path="/" element={<LandingPage />} />
        </Routes>
      )}
      {!isLanding && !isStudyView && (
        <>
          <header>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', maxWidth: 800, margin: '0 auto' }}>
              <div>
                <h1>UniPilot</h1>
                <p>AI Academic Copilot</p>
              </div>
              <nav style={{ padding: 0, background: 'none', border: 'none' }}>
                <Link to="/dashboard">Dashboard</Link>
                <Link to="/courses">Courses</Link>
                <Link to="/data">Data</Link>
              </nav>
            </div>
          </header>
          <div className="container">
            <Routes>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/courses" element={<CourseList />} />
              <Route path="/assignment/:courseUnitId/:assessmentItemId" element={<AssignmentDetail />} />
              <Route path="/readiness" element={<ReadinessCheck />} />
              <Route path="/data" element={<DataPage />} />
            </Routes>
          </div>
        </>
      )}
      {isStudyView && (
        <div style={{ padding: 16 }}>
          <Routes>
            <Route path="/study" element={<StudyView />} />
          </Routes>
        </div>
      )}
    </>
  );
}

import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { GraduationCap, BookOpen, Database } from '@phosphor-icons/react';
import { Dashboard } from './pages/Dashboard';
import { CourseList } from './pages/CourseList';
import { AssignmentDetail } from './pages/AssignmentDetail';
import { StudyView } from './pages/StudyView';
import { ReadinessCheck } from './pages/ReadinessCheck';
import { DataPage } from './pages/Data';

export function App() {
  const { pathname } = useLocation();
  const isStudyView = pathname === '/study';

  return (
    <>
      {!isStudyView && (
        <>
          <header
            style={{
              background: '#fff',
              borderBottom: '1px solid var(--border)',
              padding: '0 20px',
              position: 'sticky',
              top: 0,
              zIndex: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                maxWidth: 900,
                margin: '0 auto',
                height: 56,
              }}
            >
              <Link
                to="/"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  textDecoration: 'none',
                  color: 'var(--text-primary)',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                  }}
                >
                  UniPilot
                </span>
              </Link>
              <nav style={{ display: 'flex', gap: 4 }}>
                <Link
                  to="/"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8125rem',
                    fontWeight: 500,
                    color: pathname === '/' ? 'var(--text-primary)' : 'var(--text-muted)',
                    background: pathname === '/' ? '#f4f4f5' : 'transparent',
                    textDecoration: 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  <GraduationCap size={16} weight="fill" />
                  Dashboard
                </Link>
                <Link
                  to="/courses"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8125rem',
                    fontWeight: 500,
                    color: pathname === '/courses' ? 'var(--text-primary)' : 'var(--text-muted)',
                    background: pathname === '/courses' ? '#f4f4f5' : 'transparent',
                    textDecoration: 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  <BookOpen size={16} weight="fill" />
                  Courses
                </Link>
                <Link
                  to="/data"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 14px',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.8125rem',
                    fontWeight: 500,
                    color: pathname === '/data' ? 'var(--text-primary)' : 'var(--text-muted)',
                    background: pathname === '/data' ? '#f4f4f5' : 'transparent',
                    textDecoration: 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  <Database size={16} weight="fill" />
                  Data
                </Link>
              </nav>
            </div>
          </header>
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

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, Course } from '../api';

export function CourseList() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getCourses()
      .then(r => setCourses(r.courses))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (error) return <div className="card" style={{ color: '#dc2626' }}>Error: {error}</div>;

  return (
    <>
      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: 20 }}>Your Courses</h2>
        <p style={{ color: '#475569' }}>Select a course to generate your study plan.</p>
      </div>
      {loading && <div className="card">Loading courses...</div>}
      {!loading && courses.map(course => (
        <div key={course.courseUnitId} className="card" style={{ cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>{course.nameEn}</h3>
            <span style={{ color: '#0D9488', fontWeight: 700 }}>{course.credits}cr</span>
          </div>
          {course.nameFi && <p style={{ color: '#94a3b8', fontSize: 13, margin: '0 0 12px' }}>{course.nameFi}</p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {course.assessmentItems.map(item => (
              <button
                key={item.id}
                onClick={() => navigate(`/assignment/${encodeURIComponent(course.courseUnitId)}/${encodeURIComponent(item.id)}`)}
                style={{
                  background: '#f0fdfa', border: '2px solid #0D9488',
                  color: '#0D9488', borderRadius: 10, padding: '6px 16px',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600,
                }}
              >
                {item.type} &middot; {item.credits}cr
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

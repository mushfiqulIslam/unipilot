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
      .then(r => setCourses(r.courses.filter(c => c.credits > 0))) // skip zero-credit course realisations
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (error) return <div className="card"><p className="status-error">Error: {error}</p></div>;

  return (
    <>
      <div className="card">
        <h2>📚 Your Courses</h2>
        <p style={{ color: '#666', fontSize: 14, marginTop: 4 }}>
          Select an assignment to generate your personalized study plan.
        </p>
      </div>

      {loading && <div className="card"><p style={{ color: '#888' }}>Loading courses...</p></div>}

      {courses.map(course => (
        <div key={course.courseUnitId} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16 }}>{course.nameEn}</h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#888' }}>{course.nameFi}</p>
            </div>
            <span style={{
              background: '#e8f0fe', color: '#0f3460',
              padding: '3px 10px', borderRadius: 999,
              fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap',
            }}>
              {course.credits} cr
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {course.assessmentItems.map(item => (
              <button
                key={item.id}
                onClick={() =>
                  navigate(`/assignment/${encodeURIComponent(course.courseUnitId)}/${encodeURIComponent(item.id)}`, {
                    state: { courseName: course.nameEn, assessmentType: item.type },
                  })
                }
                style={{
                  background: '#f4f0ff', border: '1.5px solid #7c6fff',
                  color: '#5b4cd4', borderRadius: 8,
                  padding: '6px 14px', fontSize: 13, fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {item.type} · {item.credits}cr
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

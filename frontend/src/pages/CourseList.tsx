import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, Course } from '../api';
import { Books, ArrowRight } from '@phosphor-icons/react';

export function CourseList() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getCourses()
      .then((r) => setCourses(r.courses))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (error)
    return (
      <div className="card" style={{ color: 'var(--danger)' }}>
        Error: {error}
      </div>
    );

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>Your Courses</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 4 }}>
          Select a course to generate your study plan.
        </p>
      </div>

      {loading && (
        <div className="card empty-state">
          <Books size={32} color="var(--text-muted)" />
          <h3 style={{ marginTop: 12 }}>Loading courses...</h3>
        </div>
      )}

      {!loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {courses.map((course) => (
            <div
              key={course.courseUnitId}
              className="card"
              style={{
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {course.nameEn}
                  </h3>
                  <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: '0.8125rem', flexShrink: 0 }}>
                    {course.credits}cr
                  </span>
                </div>
                {course.nameFi && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', margin: '2px 0 0' }}>
                    {course.nameFi}
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {course.assessmentItems.map((item) => (
                  <button
                    key={item.id}
                    className="btn-outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(
                        `/assignment/${encodeURIComponent(course.courseUnitId)}/${encodeURIComponent(item.id)}`
                      );
                    }}
                    style={{
                      fontSize: '0.75rem',
                      padding: '5px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    {item.type} · {item.credits}cr
                    <ArrowRight size={12} weight="bold" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

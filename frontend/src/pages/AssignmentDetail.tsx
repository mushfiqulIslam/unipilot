import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { api, Topic } from '../api';
import { TopicList } from '../components/TopicList';

interface LocationState {
  courseName: string;
  assessmentType: string;
}

export function AssignmentDetail() {
  const { courseUnitId, assessmentItemId } = useParams<{
    courseUnitId: string;
    assessmentItemId: string;
  }>();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;

  const decodedCourseId = decodeURIComponent(courseUnitId ?? '');
  const decodedItemId = decodeURIComponent(assessmentItemId ?? '');

  const [description, setDescription] = useState('');
  const [topics, setTopics] = useState<Topic[] | null>(null);
  const [courseName, setCourseName] = useState(state?.courseName ?? 'Course');
  const [assessmentType, setAssessmentType] = useState(state?.assessmentType ?? 'Assignment');
  const [socialProof, setSocialProof] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load previously saved teacher description if any
  useEffect(() => {
    if (!decodedCourseId) return;
    api.getTeacherDescription(decodedCourseId)
      .then(r => { if (r.description) setDescription(r.description); })
      .catch(() => {}); // silently ignore — description is optional
  }, [decodedCourseId]);

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await api.saveTeacherDescription(decodedCourseId, description);
      const plan = await api.generateStudyPlan(decodedCourseId, decodedItemId, description);
      setTopics(plan.topics);
      setCourseName(plan.courseName);
      setAssessmentType(plan.assessmentType);
      setSocialProof(plan.socialProof);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartLearning = () => {
    if (!topics) return;
    const studyTopics = topics.filter(t => t.status !== 'KNOWN').map(t => t.topic);
    navigate('/study', {
      state: { courseName, assessmentType, topics, studyTopics },
    });
  };

  return (
    <>
      <div className="card">
        <h2>📝 {courseName}</h2>
        <p style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>
          Type what your teacher said this assignment is about — one paragraph is enough. No uploads needed.
        </p>
        <textarea
          rows={4}
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder='e.g. "This project tests your ability to implement a binary search tree with insert, search, and delete operations in Python."'
          style={{ resize: 'vertical' }}
        />
        <button
          onClick={handleGenerate}
          disabled={loading || !description.trim()}
          style={{ marginTop: 4, opacity: (loading || !description.trim()) ? 0.6 : 1 }}
        >
          {loading ? 'Generating...' : '✨ Generate My Study Plan'}
        </button>
        {error && <p className="status-error" style={{ marginTop: 8 }}>Error: {error}</p>}
      </div>

      {topics && (
        <div className="card">
          <h2>Your Study Plan</h2>
          <p style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>{socialProof}</p>

          <TopicList topics={topics} />

          <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button onClick={handleStartLearning}>
              Start Learning →
            </button>
            <button
              onClick={() => navigate('/courses')}
              style={{ background: '#f1f3f5', color: '#1a1a2e' }}
            >
              ← Back to Courses
            </button>
          </div>
        </div>
      )}
    </>
  );
}

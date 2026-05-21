import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, StudyPlanResponse } from '../api';
import { TopicList } from '../components/TopicList';

export function AssignmentDetail() {
  const { courseUnitId, assessmentItemId } = useParams<{
    courseUnitId: string; assessmentItemId: string;
  }>();
  const navigate = useNavigate();

  const [description, setDescription] = useState('');
  const [savedDescription, setSavedDescription] = useState<string | null>(null);
  const [studyPlan, setStudyPlan] = useState<StudyPlanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decodedCourseId = decodeURIComponent(courseUnitId ?? '');
  const decodedItemId = decodeURIComponent(assessmentItemId ?? '');

  useEffect(() => {
    if (decodedCourseId) {
      api.getTeacherDescription(decodedCourseId).then(r => {
        if (r.description) {
          setSavedDescription(r.description);
          setDescription(r.description);
        }
      });
    }
  }, [decodedCourseId]);

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await api.saveTeacherDescription(decodedCourseId, description);
      const plan = await api.generateStudyPlan({
        courseUnitId: decodedCourseId,
        assessmentItemId: decodedItemId,
        teacherDescription: description,
      });
      setStudyPlan(plan);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartLearning = () => {
    if (!studyPlan) return;
    const topics = studyPlan.topics.filter(t => t.status !== 'KNOWN').map(t => t.topic);
    navigate('/study', {
      state: {
        courseName: studyPlan.courseName,
        assessmentType: studyPlan.assessmentType,
        topics,
        allTopics: studyPlan.topics,
      },
    });
  };

  return (
    <>
      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: 20 }}>Assignment Setup</h2>
        <p style={{ color: '#475569', marginBottom: 16 }}>
          Paste or type what your teacher said this assignment is about.
        </p>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="e.g. This project tests your ability to implement a binary search tree..."
          rows={4}
          style={{
            width: '100%', padding: 12, borderRadius: 10,
            border: '2px solid #cbd5e1', fontSize: 14, resize: 'vertical', boxSizing: 'border-box',
          }}
        />
        {savedDescription && (
          <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
            Previous description loaded — you can edit it
          </p>
        )}
        <button
          onClick={handleGenerate}
          disabled={loading || !description.trim()}
          style={{
            marginTop: 12, background: '#0D9488', color: '#fff',
            border: 'none', borderRadius: 10, padding: '10px 24px',
            fontSize: 15, cursor: 'pointer', fontWeight: 600,
          }}
        >
          {loading ? 'Generating plan...' : 'Generate Study Plan'}
        </button>
        {error && <p style={{ color: '#dc2626', marginTop: 8 }}>Error: {error}</p>}
      </div>

      {studyPlan && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Your Study Plan: {studyPlan.courseName}</h3>
          <p style={{ color: '#475569', fontSize: 13, marginBottom: 16 }}>
            {studyPlan.socialProof}
          </p>
          <TopicList topics={studyPlan.topics} />
          <button
            onClick={handleStartLearning}
            style={{
              marginTop: 20, background: '#134E4A', color: '#fff',
              border: 'none', borderRadius: 10, padding: '12px 28px',
              fontSize: 16, cursor: 'pointer', fontWeight: 700,
            }}
          >
            Start Learning
          </button>
        </div>
      )}
    </>
  );
}

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, StudyPlanResponse } from '../api';
import { TopicList } from '../components/TopicList';
import { Sparkle, ArrowRight, ArrowLeft } from '@phosphor-icons/react';

const LOADING_STAGES = [
  'Reading your teacher\'s description…',
  'Cross-referencing your completed credits…',
  'Asking Claude to extract the topics that matter…',
  'Ranking topics by importance for your assignment…',
];

export function AssignmentDetail() {
  const { courseUnitId, assessmentItemId } = useParams<{
    courseUnitId: string;
    assessmentItemId: string;
  }>();
  const navigate = useNavigate();

  const [description, setDescription] = useState('');
  const [savedDescription, setSavedDescription] = useState<string | null>(null);
  const [studyPlan, setStudyPlan] = useState<StudyPlanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const decodedCourseId = decodeURIComponent(courseUnitId ?? '');
  const decodedItemId = decodeURIComponent(assessmentItemId ?? '');

  useEffect(() => {
    if (decodedCourseId) {
      api.getTeacherDescription(decodedCourseId).then((r) => {
        if (r.description) {
          setSavedDescription(r.description);
          setDescription(r.description);
        }
      });
    }
  }, [decodedCourseId]);

  // Cycle through loading stages while waiting for Claude
  useEffect(() => {
    if (!loading) {
      setLoadingStage(0);
      return;
    }
    const interval = setInterval(() => {
      setLoadingStage((s) => Math.min(s + 1, LOADING_STAGES.length - 1));
    }, 1100);
    return () => clearInterval(interval);
  }, [loading]);

  const handleGenerate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setError(null);
    try {
      // Best-effort save: never let a DDB hiccup block the AI study plan
      api.saveTeacherDescription(decodedCourseId, description).catch((e) => {
        console.warn('saveTeacherDescription failed (non-blocking):', e);
      });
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
    const topics = studyPlan.topics.filter((t) => t.status !== 'KNOWN').map((t) => t.topic);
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
      <button
        className="btn-outline"
        onClick={() => navigate(-1)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          marginBottom: 20,
          fontSize: '0.8125rem',
        }}
      >
        <ArrowLeft size={14} weight="bold" />
        Back
      </button>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Assignment Setup</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: 16 }}>
          Paste or type what your teacher said this assignment is about.
        </p>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. This project tests your ability to implement a binary search tree..."
          rows={4}
          style={{ resize: 'vertical' }}
        />
        {savedDescription && (
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
            Previous description loaded — you can edit it
          </p>
        )}
        <button
          onClick={handleGenerate}
          disabled={loading || !description.trim()}
          className="btn-accent"
          style={{
            marginTop: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 24px',
          }}
        >
          <Sparkle size={18} weight={loading ? 'regular' : 'fill'} />
          {loading ? 'Claude is analyzing…' : 'Generate Study Plan'}
        </button>
        {loading && (
          <div
            style={{
              marginTop: 14,
              padding: '14px 16px',
              borderRadius: 'var(--radius)',
              background: 'linear-gradient(135deg, #f0fdfa 0%, #fef3c7 100%)',
              border: '1px solid var(--accent-border)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              color: 'var(--text-primary)',
              fontSize: '0.8125rem',
            }}
            role="status"
            aria-live="polite"
          >
            <span className="ai-dots" style={{ color: 'var(--accent)' }} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <strong style={{ fontSize: '0.8125rem' }}>{LOADING_STAGES[loadingStage]}</strong>
              <span style={{ fontSize: '0.6875rem', color: 'var(--text-muted)' }}>
                Claude 3 Haiku · Amazon Bedrock
              </span>
            </div>
          </div>
        )}
        {error && (
          <p style={{ color: 'var(--danger)', marginTop: 10, fontSize: '0.8125rem' }}>Error: {error}</p>
        )}
      </div>

      {studyPlan && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Your Study Plan: {studyPlan.courseName}</h3>
          <p
            style={{
              color: 'var(--text-secondary)',
              fontSize: '0.8125rem',
              marginBottom: 20,
              fontStyle: 'italic',
            }}
          >
            {studyPlan.socialProof}
          </p>
          <TopicList topics={studyPlan.topics} />
          <button
            onClick={handleStartLearning}
            className="btn-accent"
            style={{
              marginTop: 24,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 28px',
              fontSize: '0.9375rem',
            }}
          >
            Start Learning
            <ArrowRight size={18} weight="bold" />
          </button>
        </div>
      )}
    </>
  );
}

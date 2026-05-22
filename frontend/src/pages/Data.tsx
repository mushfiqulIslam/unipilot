import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { Eye, EyeSlash, Database } from '@phosphor-icons/react';

interface DataFile {
  key: string;
  size: number;
  lastModified: string;
}

export function DataPage() {
  const [files, setFiles] = useState<DataFile[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ files: DataFile[] }>('/data')
      .then((res) => setFiles(res.files.filter((f) => f.key.toLowerCase().endsWith('.json'))))
      .catch((e) => setError(e.message));
  }, []);

  const viewFile = async (key: string) => {
    if (selected === key) {
      setSelected(null);
      setContent(null);
      return;
    }
    setSelected(key);
    setContent(null);
    try {
      const data = await apiFetch<unknown>(`/data/${encodeURIComponent(key)}`);
      setContent(JSON.stringify(data, null, 2));
    } catch (e) {
      setContent(`Error loading file: ${e}`);
    }
  };

  return (
    <>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0 }}>Dataset Files</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: 4 }}>
          Files available in the data bucket (preloaded from the official HEDS dataset).
        </p>
        {error && <p className="status-error" style={{ marginTop: 8, fontSize: '0.8125rem' }}>{error}</p>}
      </div>

      {files.length === 0 && !error && (
        <div className="card empty-state">
          <Database size={32} color="var(--text-muted)" />
          <h3 style={{ marginTop: 12 }}>No files found</h3>
          <p style={{ fontSize: '0.8125rem' }}>Run: ./scripts/deploy.sh your-team-name</p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {files.map((f) => (
          <div className="card" key={f.key} style={{ marginBottom: 0 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <strong style={{ fontSize: '0.8125rem' }}>{f.key}</strong>
                <span style={{ marginLeft: 12, color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {(f.size / 1024).toFixed(1)} KB
                </span>
              </div>
              <button
                className="btn-outline"
                onClick={() => viewFile(f.key)}
                style={{
                  padding: '5px 14px',
                  fontSize: '0.75rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flexShrink: 0,
                }}
              >
                {selected === f.key ? (
                  <>
                    <EyeSlash size={14} weight="fill" /> Close
                  </>
                ) : (
                  <>
                    <Eye size={14} weight="fill" /> View
                  </>
                )}
              </button>
            </div>
            {selected === f.key && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                {content ? (
                  <pre style={{ maxHeight: 400, overflow: 'auto' }}>{content}</pre>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>Loading...</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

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
      <div className="card">
        <h2>Dataset Files</h2>
        <p>Files available in the data bucket (preloaded from the official HEDS dataset).</p>
        {error && <p className="status-error">{error}</p>}
      </div>

      {files.length === 0 && !error && (
        <div className="card">
          <p>No HEDS files found in the data bucket.</p>
          <pre>Run: ./scripts/deploy.sh your-team-name</pre>
        </div>
      )}

      {files.map((f) => (
        <div className="card" key={f.key}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <strong>{f.key}</strong>
              <span style={{ marginLeft: '1rem', opacity: 0.6 }}>
                {(f.size / 1024).toFixed(1)} KB
              </span>
            </div>
            <button onClick={() => viewFile(f.key)}>
              {selected === f.key ? 'Close' : 'View'}
            </button>
          </div>
          {selected === f.key && (
            <div style={{ marginTop: '1rem', borderTop: '1px solid #eee', paddingTop: '1rem' }}>
              {content ? (
                <pre style={{ maxHeight: '400px', overflow: 'auto', fontSize: '0.85rem' }}>
                  {content}
                </pre>
              ) : (
                <p>Loading...</p>
              )}
            </div>
          )}
        </div>
      ))}
    </>
  );
}

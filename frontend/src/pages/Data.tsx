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
        <p>Files available in the data bucket (upload hackathon data here via S3).</p>
        {error && <p className="status-error">{error}</p>}
      </div>

      {files.length === 0 && !error && (
        <div className="card">
          <p>No files in the data bucket yet. Upload data using:</p>
          <pre>aws s3 cp your-data.json s3://YOUR_DATA_BUCKET/</pre>
        </div>
      )}

      {files.map((f) => (
        <div className="card" key={f.key}>
          <strong>{f.key}</strong>
          <span style={{ marginLeft: '1rem', opacity: 0.6 }}>
            {(f.size / 1024).toFixed(1)} KB
          </span>
          <button style={{ marginLeft: '1rem' }} onClick={() => viewFile(f.key)}>
            View
          </button>
        </div>
      ))}

      {selected && content && (
        <div className="card">
          <h2>{selected}</h2>
          <pre>{content}</pre>
        </div>
      )}
    </>
  );
}

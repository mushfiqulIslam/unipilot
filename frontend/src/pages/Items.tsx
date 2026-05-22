import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

interface Item {
  id: string;
  PK: string;
  SK: string;
  name?: string;
  description?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export function ItemsPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadItems = () => {
    apiFetch<{ items: Item[] }>('/items')
      .then((res) => setItems(res.items))
      .catch((e) => setError(e.message));
  };

  useEffect(loadItems, []);

  const createItem = async () => {
    if (!name.trim()) return;
    try {
      await apiFetch('/items', {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      });
      setName('');
      setDescription('');
      loadItems();
    } catch (e) {
      setError(`Failed to create: ${e}`);
    }
  };

  const deleteItem = async (id: string) => {
    try {
      await apiFetch(`/items/${id}`, { method: 'DELETE' });
      loadItems();
    } catch (e) {
      setError(`Failed to delete: ${e}`);
    }
  };

  return (
    <>
      <div className="card" style={{ borderLeft: '4px solid #3498db' }}>
        <h2>Technical Example: CRUD Operations</h2>
        <p>
          <strong>Note:</strong> This page is a <em>purely technical reference</em> to demonstrate how to perform Create, Read, and Delete operations using the backend API and DynamoDB.
        </p>
        <p style={{ opacity: 0.8, fontSize: '0.9rem' }}>
          Do not use this "Items" model as a template for your actual hackathon project. 
          Be innovative! Think about your own domain models, data structures, and user experiences.
        </p>
        {error && <p className="status-error">{error}</p>}
      </div>

      <div className="card">
        <h3>Reference Implementation: Create</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input
            placeholder="Sample Name Field"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <textarea
            placeholder="Sample Description Field"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />
          <button onClick={createItem} style={{ alignSelf: 'flex-start' }}>
            Test POST Request
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Reference Implementation: List & Delete</h3>
        {items.length === 0 && <p style={{ opacity: 0.5 }}>No sample items found in DynamoDB.</p>}
        {items.map((item) => (
          <div
            key={item.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem 0',
              borderBottom: '1px solid #eee',
            }}
          >
            <div>
              <code style={{ fontSize: '0.8rem', color: '#666' }}>{item.id}</code>
              <div style={{ fontWeight: 'bold' }}>{item.name}</div>
            </div>
            <button
              style={{ background: '#95a5a6', fontSize: '0.8rem', padding: '4px 8px' }}
              onClick={() => deleteItem(item.id)}
            >
              Test DELETE
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TopicList } from './TopicList';

describe('TopicList', () => {
  it('renders all topics', () => {
    const topics = [
      { topic: 'Auth', status: 'NEW' as const, reason: 'No auth module' },
      { topic: 'API', status: 'KNOWN' as const, reason: 'REST endpoints exist' },
    ];
    render(<TopicList topics={topics} />);
    expect(screen.getByText('Auth')).toBeInTheDocument();
    expect(screen.getByText('API')).toBeInTheDocument();
  });

  it('shows correct status badge for NEW (red)', () => {
    render(<TopicList topics={[{ topic: 'Auth', status: 'NEW', reason: 'Missing' }]} />);
    const badge = screen.getByText('New');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveStyle({ background: '#fca5a5' });
  });

  it('shows correct status badge for PARTIAL (yellow)', () => {
    render(<TopicList topics={[{ topic: 'Cache', status: 'PARTIAL', reason: 'WIP' }]} />);
    const badge = screen.getByText('Partial');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveStyle({ background: '#fcd34d' });
  });

  it('shows correct status badge for KNOWN (green)', () => {
    render(<TopicList topics={[{ topic: 'Logging', status: 'KNOWN', reason: 'Done' }]} />);
    const badge = screen.getByText('Known');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveStyle({ background: '#86efac' });
  });

  it('shows reason text for each topic', () => {
    const topics = [
      { topic: 'Auth', status: 'NEW' as const, reason: 'No auth module' },
      { topic: 'API', status: 'KNOWN' as const, reason: 'REST endpoints exist' },
    ];
    render(<TopicList topics={topics} />);
    expect(screen.getByText('No auth module')).toBeInTheDocument();
    expect(screen.getByText('REST endpoints exist')).toBeInTheDocument();
  });

  it('renders empty div with no topics', () => {
    const { container } = render(<TopicList topics={[]} />);
    const outerDiv = container.firstChild as HTMLElement;
    expect(outerDiv).toBeInTheDocument();
    expect(outerDiv.children.length).toBe(0);
  });
});

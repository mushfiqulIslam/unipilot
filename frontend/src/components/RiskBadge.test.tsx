import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RiskBadge } from './RiskBadge';

describe('RiskBadge', () => {
  it('renders "High Risk" for red level', () => {
    render(<RiskBadge level="red" />);
    expect(screen.getByText('High Risk')).toBeInTheDocument();
  });

  it('renders "Moderate" for yellow level', () => {
    render(<RiskBadge level="yellow" />);
    expect(screen.getByText('Moderate')).toBeInTheDocument();
  });

  it('renders "On Track" for green level', () => {
    render(<RiskBadge level="green" />);
    expect(screen.getByText('On Track')).toBeInTheDocument();
  });

  it('has inline styles with correct border radius', () => {
    render(<RiskBadge level="red" />);
    const span = screen.getByText('High Risk');
    expect(span).toHaveStyle({ borderRadius: '999px' });
  });
});

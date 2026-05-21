import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  it('shows correct credits count', () => {
    render(<ProgressBar earned={60} total={180} estimate="May 2027" needed={30} />);
    expect(screen.getByText('60 / 180 credits')).toBeInTheDocument();
  });

  it('shows percentage', () => {
    render(<ProgressBar earned={90} total={180} estimate="May 2027" needed={0} />);
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('shows graduation estimate', () => {
    render(<ProgressBar earned={60} total={180} estimate="May 2027" needed={30} />);
    expect(screen.getByText('May 2027')).toBeInTheDocument();
  });

  it('shows needed credits when > 0', () => {
    render(<ProgressBar earned={60} total={180} estimate="May 2027" needed={25} />);
    expect(screen.getByText(/Need/)).toBeInTheDocument();
    expect(screen.getByText('25 cr')).toBeInTheDocument();
  });

  it('has progressbar role with correct aria attributes', () => {
    render(<ProgressBar earned={60} total={180} estimate="May 2027" needed={30} />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '33');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('renders without needed section when needed is 0', () => {
    render(<ProgressBar earned={60} total={180} estimate="May 2027" needed={0} />);
    expect(screen.queryByText(/Need/)).not.toBeInTheDocument();
  });
});

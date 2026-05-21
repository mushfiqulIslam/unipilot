import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatBox } from './ChatBox';
import type { ChatMessage } from './ChatBox';

const messages: ChatMessage[] = [
  { role: 'user', content: 'Hello' },
  { role: 'assistant', content: 'Hi there!' },
];

describe('ChatBox', () => {
  it('renders all messages with correct alignment', () => {
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={false} />);

    const helloEl = screen.getByText('Hello');
    const hiEl = screen.getByText('Hi there!');

    expect(helloEl).toBeInTheDocument();
    expect(hiEl).toBeInTheDocument();

    expect(helloEl.getAttribute('style')).toContain('align-self: flex-end');
    expect(helloEl).toHaveStyle({ background: '#0D9488', color: 'rgb(255, 255, 255)' });

    expect(hiEl.getAttribute('style')).toContain('align-self: flex-start');
    expect(hiEl).toHaveStyle({ background: '#f0fdf4', color: '#134E4A' });
  });

  it('shows loading indicator when loading=true', () => {
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={true} />);
    expect(screen.getByText('UniPilot is thinking...')).toBeInTheDocument();
  });

  it('does not show loading indicator when loading=false', () => {
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={false} />);
    expect(screen.queryByText('UniPilot is thinking...')).not.toBeInTheDocument();
  });

  it('calls onSend with trimmed input and clears input on send', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatBox messages={messages} onSend={onSend} loading={false} />);

    const input = screen.getByPlaceholderText('Type your message...');
    await user.type(input, '  hello world  ');
    await user.click(screen.getByText('Send'));

    expect(onSend).toHaveBeenCalledWith('hello world');
    expect(input).toHaveValue('');
  });

  it('does NOT call onSend when input is empty', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatBox messages={messages} onSend={onSend} loading={false} />);

    await user.click(screen.getByText('Send'));
    expect(onSend).not.toHaveBeenCalled();
  });

  it('does NOT call onSend when input is whitespace only', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatBox messages={messages} onSend={onSend} loading={false} />);

    const input = screen.getByPlaceholderText('Type your message...');
    await user.type(input, '     ');
    await user.click(screen.getByText('Send'));

    expect(onSend).not.toHaveBeenCalled();
  });

  it('does NOT call onSend when loading is true', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatBox messages={messages} onSend={onSend} loading={true} />);

    const input = screen.getByPlaceholderText('Type your message...');
    await user.type(input, 'hello');
    await user.click(screen.getByText('Send'));

    expect(onSend).not.toHaveBeenCalled();
  });

  it('disables input and button when loading', () => {
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={true} />);

    expect(screen.getByPlaceholderText('Type your message...')).toBeDisabled();
    expect(screen.getByText('Send')).toBeDisabled();
  });

  it('sends on Enter key press', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatBox messages={messages} onSend={onSend} loading={false} />);

    const input = screen.getByPlaceholderText('Type your message...');
    await user.type(input, 'test message');
    await user.keyboard('{Enter}');

    expect(onSend).toHaveBeenCalledWith('test message');
    expect(input).toHaveValue('');
  });

  it('does NOT send on Enter when input is empty', async () => {
    const onSend = vi.fn();
    const user = userEvent.setup();
    render(<ChatBox messages={messages} onSend={onSend} loading={false} />);

    await user.keyboard('{Enter}');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('renders custom placeholder when provided', () => {
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={false} placeholder="Ask something..." />);
    expect(screen.getByPlaceholderText('Ask something...')).toBeInTheDocument();
  });

  it('renders default placeholder when not provided', () => {
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={false} />);
    expect(screen.getByPlaceholderText('Type your message...')).toBeInTheDocument();
  });

  it('button is disabled when input is empty', () => {
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={false} />);
    expect(screen.getByText('Send')).toBeDisabled();
  });

  it('button is enabled when input has content and not loading', async () => {
    const user = userEvent.setup();
    render(<ChatBox messages={messages} onSend={vi.fn()} loading={false} />);

    const input = screen.getByPlaceholderText('Type your message...');
    await user.type(input, 'hello');

    expect(screen.getByText('Send')).not.toBeDisabled();
  });
});

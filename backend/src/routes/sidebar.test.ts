import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sidebarRoute } from './sidebar';

// ── Mock Bedrock ──────────────────────────────────────────────────────────────
const mockChatBedrock = vi.fn();

vi.mock('../lib/bedrock', () => ({
  chatBedrock: (...args: unknown[]) => mockChatBedrock(...args),
}));

// ── Helper ────────────────────────────────────────────────────────────────────
function makeEvent(body?: unknown) {
  return {
    rawPath: '/api/sidebar/chat',
    body: body ? JSON.stringify(body) : null,
    requestContext: { http: { method: 'POST' }, stage: '$default' },
    headers: {},
    rawQueryString: '',
  } as any;
}

const BASE_BODY = {
  courseName: 'Introduction to Programming',
  topics: ['Recursion', 'Binary Trees', 'Big-O Notation'],
  conversationHistory: [],
};

describe('sidebar Route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 when message is missing', async () => {
    const result = await sidebarRoute(makeEvent({ ...BASE_BODY }));
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body!);
    expect(body.error).toContain('message');
  });

  it('returns AI reply for a normal message', async () => {
    mockChatBedrock.mockResolvedValue(
      'When a function is running and calls another function, what happens to the first one?'
    );

    const result = await sidebarRoute(makeEvent({
      ...BASE_BODY,
      message: 'Can you just explain recursion?',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toBeTruthy();
    expect(body.flaggedTopic).toBeNull();
    expect(Array.isArray(body.updatedHistory)).toBe(true);
  });

  it('detects FLAGGED marker and returns flaggedTopic', async () => {
    mockChatBedrock.mockResolvedValue(
      'Let me try a different angle — what do you think a base case does? [FLAGGED:Recursion]'
    );

    const result = await sidebarRoute(makeEvent({
      ...BASE_BODY,
      message: 'I still do not understand recursion at all',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.flaggedTopic).toBe('Recursion');
    // FLAGGED marker should NOT appear in the reply the student sees
    expect(body.reply).not.toContain('[FLAGGED:');
  });

  it('strips FLAGGED marker cleanly from reply', async () => {
    mockChatBedrock.mockResolvedValue(
      'Good question! Think about what stops the function from calling itself forever. [FLAGGED:Binary Trees]'
    );

    const result = await sidebarRoute(makeEvent({
      ...BASE_BODY,
      message: 'What is a base case?',
    }));

    const body = JSON.parse(result.body!);
    expect(body.reply).toBe(
      'Good question! Think about what stops the function from calling itself forever.'
    );
    expect(body.flaggedTopic).toBe('Binary Trees');
  });

  it('returns null flaggedTopic when AI reply has no FLAGGED marker', async () => {
    mockChatBedrock.mockResolvedValue('Great point! What would happen if there was no base case?');

    const result = await sidebarRoute(makeEvent({
      ...BASE_BODY,
      message: 'I think the base case stops the recursion',
    }));

    const body = JSON.parse(result.body!);
    expect(body.flaggedTopic).toBeNull();
  });

  it('appends student message and AI reply to updatedHistory', async () => {
    mockChatBedrock.mockResolvedValue('Interesting — what data does each node store?');

    const existingHistory = [
      { role: 'assistant', content: 'What do you know about binary trees?' },
      { role: 'user', content: 'They have nodes?' },
    ];

    const result = await sidebarRoute(makeEvent({
      ...BASE_BODY,
      message: 'Each node has left and right children',
      conversationHistory: existingHistory,
    }));

    const body = JSON.parse(result.body!);
    // existing (2) + new user message (1) + AI reply (1) = 4
    expect(body.updatedHistory).toHaveLength(4);
    expect(body.updatedHistory[2].role).toBe('user');
    expect(body.updatedHistory[2].content).toBe('Each node has left and right children');
    expect(body.updatedHistory[3].role).toBe('assistant');
  });

  it('uses default values when optional fields are missing', async () => {
    mockChatBedrock.mockResolvedValue('What do you already know about this topic?');

    const result = await sidebarRoute(makeEvent({ message: 'Hello' }));
    expect(result.statusCode).toBe(200);
  });

  it('returns fallback reply when Bedrock throws', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await sidebarRoute(makeEvent({
      ...BASE_BODY,
      message: 'What is Big-O notation?',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toContain('Big-O Notation');
    expect(body.flaggedTopic).toBe('Big-O Notation');
    expect(body.updatedHistory).toHaveLength(2);
  });

  it('flags matched fallback topic when student seems stuck and Bedrock throws', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await sidebarRoute(makeEvent({
      ...BASE_BODY,
      message: 'I do not understand recursion',
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toContain('Recursion');
    expect(body.flaggedTopic).toBe('Recursion');
  });

  it('answers fallback questions about programming concepts outside the study topics', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await sidebarRoute(makeEvent({
      courseName: 'Introduction to Programming',
      topics: ['Assignment Requirements', 'Core Course Concepts'],
      message: 'but explain me array in simpler way',
      conversationHistory: [
        { role: 'assistant', content: 'What would you like to explore first?' },
        { role: 'user', content: 'array' },
      ],
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toContain('Arrays');
    expect(body.reply).toContain('numbered lockers');
    expect(body.reply).not.toContain('Assignment Requirements');
    expect(body.flaggedTopic).toBe('Arrays');
  });

  it('keeps fallback follow-up connected to the detected concept', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await sidebarRoute(makeEvent({
      courseName: 'Introduction to Programming',
      topics: ['Assignment Requirements'],
      message: 'strings and numbers i know',
      conversationHistory: [],
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toContain('Strings');
    expect(body.reply).not.toContain('Assignment Requirements');
    expect(body.flaggedTopic).toBeNull();
  });

  it('explains stack questions in data structures fallback', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await sidebarRoute(makeEvent({
      courseName: 'Data Structures 02',
      topics: ['Stacks and Queues', 'Linked Lists', 'Trees and Graphs'],
      message: 'what is stack actually',
      conversationHistory: [],
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toContain('Stacks');
    expect(body.reply).toContain('pile of plates');
    expect(body.reply).not.toContain('stack actually');
    expect(body.flaggedTopic).toBe('Stacks');
  });

  it('handles misspelled dont know stack fallback', async () => {
    mockChatBedrock.mockRejectedValue(new Error('Bedrock unavailable'));

    const result = await sidebarRoute(makeEvent({
      courseName: 'Data Structures 02',
      topics: ['Stacks and Queues'],
      message: 'i dont now about stack',
      conversationHistory: [],
    }));

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body!);
    expect(body.reply).toContain('Stacks');
    expect(body.flaggedTopic).toBe('Stacks');
  });

  it('passes correct system prompt context to Bedrock', async () => {
    mockChatBedrock.mockResolvedValue('Think about the time complexity of a loop.');

    await sidebarRoute(makeEvent({
      courseName: 'Data Structures',
      topics: ['Big-O Notation'],
      message: 'What is O(n)?',
      conversationHistory: [],
    }));

    // Verify Bedrock was called with system prompt containing course name and topics
    const systemPrompt = mockChatBedrock.mock.calls[0][0] as string;
    expect(systemPrompt).toContain('Data Structures');
    expect(systemPrompt).toContain('Big-O Notation');
  });
});

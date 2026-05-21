import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildSidebarSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const sidebarRoute = async (
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  try {
    const {
      courseName = 'Introduction to Programming',
      topics = [],
      message,
      conversationHistory = [],
    }: {
      courseName: string;
      topics: string[];
      message: string;
      conversationHistory: Message[];
    } = JSON.parse(event.body ?? '{}');

    if (!message) {
      return json(400, { error: 'message is required' });
    }

    const systemPrompt = buildSidebarSystem(courseName, topics);

    const history: Message[] = [...conversationHistory, { role: 'user', content: message }];

    const reply = await chatBedrock(systemPrompt, history);

    // Extract flagged topic if AI detected the student is stuck
    const flagMatch = reply.match(/\[FLAGGED:([^\]]+)\]/);
    const flaggedTopic = flagMatch ? flagMatch[1].trim() : null;

    // Strip the [FLAGGED:...] marker from the reply the student sees
    const cleanReply = reply.replace(/\[FLAGGED:[^\]]+\]/g, '').trim();

    return json(200, {
      reply: cleanReply,
      flaggedTopic,
      updatedHistory: [...history, { role: 'assistant', content: cleanReply }],
    });
  } catch (err) {
    console.error('sidebar error:', err);
    return json(500, { error: 'Sidebar chat failed', detail: String(err) });
  }
};

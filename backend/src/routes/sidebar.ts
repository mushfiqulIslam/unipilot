import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildSidebarSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

function fallbackSidebarReply(
  topics: string[],
  message: string,
): { reply: string; flaggedTopic: string | null } {
  const lowerMessage = message.toLowerCase();
  const matchedTopic =
    topics.find(topic => lowerMessage.includes(topic.toLowerCase())) ??
    topics.find(topic =>
      topic.toLowerCase().split(/\s+/).some(word => word.length > 3 && lowerMessage.includes(word))
    ) ??
    topics[0] ??
    'this topic';
  const seemsStuck = /\b(stuck|confused|don't understand|do not understand|help|explain)\b/i.test(message);

  return {
    reply: `Let's reason through ${matchedTopic}. What do you already know about it, and which part connects most directly to the assignment?`,
    flaggedTopic: seemsStuck && matchedTopic !== 'this topic' ? matchedTopic : null,
  };
}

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

    let reply: string;
    try {
      reply = await chatBedrock(systemPrompt, history);
    } catch (err) {
      console.warn('sidebar AI unavailable, using fallback:', err);
      const fallback = fallbackSidebarReply(topics, message);
      return json(200, {
        reply: fallback.reply,
        flaggedTopic: fallback.flaggedTopic,
        updatedHistory: [...history, { role: 'assistant', content: fallback.reply }],
      });
    }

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

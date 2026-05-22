import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildReadinessSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

function fallbackReadinessReply(
  topics: string[],
  history: Message[],
): {
  reply: string;
  isComplete: boolean;
  evaluation: {
    readinessLevel: 'STRONG' | 'PARTIAL' | 'WEAK';
    topicsToReview: string[];
    message: string;
  } | null;
} {
  const userTurns = history.filter(message => message.role === 'user').length;
  const focusTopic = topics[(userTurns - 1) % Math.max(topics.length, 1)] ?? 'the main topic';

  if (userTurns >= 3) {
    const topicsToReview = topics.slice(0, 2);
    return {
      reply: `Good work. Before starting, briefly review ${topicsToReview.join(' and ') || 'the core topics'} and write down the first step you would take.`,
      isComplete: true,
      evaluation: {
        readinessLevel: 'PARTIAL',
        topicsToReview,
        message: 'Review the listed topics briefly, then start with the part you can explain most clearly.',
      },
    };
  }

  return {
    reply: `Let's check ${focusTopic}. In your own words, what is the first thing you would look for when this appears in the assignment?`,
    isComplete: false,
    evaluation: null,
  };
}

export const readinessRoute = async (
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  try {
    const {
      courseName = 'Introduction to Programming',
      topics = [],
      assessmentType = 'Project Work',
      message,
      conversationHistory = [],
    }: {
      courseName: string;
      topics: string[];
      assessmentType: string;
      message: string;
      conversationHistory: Message[];
    } = JSON.parse(event.body ?? '{}');

    if (!message) {
      return json(400, { error: 'message is required' });
    }

    const systemPrompt = buildReadinessSystem(courseName, topics, assessmentType);

    // Append the student's new message to the history
    const history: Message[] = [...conversationHistory, { role: 'user', content: message }];

    let reply: string;
    try {
      reply = await chatBedrock(systemPrompt, history);
    } catch (err) {
      console.warn('readiness AI unavailable, using fallback:', err);
      const fallback = fallbackReadinessReply(topics, history);
      return json(200, {
        reply: fallback.reply,
        isComplete: fallback.isComplete,
        evaluation: fallback.evaluation,
        updatedHistory: [...history, { role: 'assistant', content: fallback.reply }],
      });
    }

    // Detect if Bedrock signalled evaluation is complete via EVAL: marker
    const evalMatch = reply.match(/EVAL:\s*(\{[\s\S]*?\})\s*$/m);
    let evaluation: {
      readinessLevel: 'STRONG' | 'PARTIAL' | 'WEAK';
      topicsToReview: string[];
      message: string;
    } | null = null;
    let cleanReply = reply;

    if (evalMatch) {
      try {
        evaluation = JSON.parse(evalMatch[1]);
      } catch {
        evaluation = null;
      }
      // Strip the EVAL JSON from the reply the student sees
      cleanReply = reply.replace(/\s*EVAL:\s*\{[\s\S]*$/, '').trim();
    }

    return json(200, {
      reply: cleanReply,
      isComplete: !!evaluation,
      evaluation,
      updatedHistory: [...history, { role: 'assistant', content: cleanReply }],
    });
  } catch (err) {
    console.error('readiness error:', err);
    return json(500, { error: 'Readiness check failed', detail: String(err) });
  }
};

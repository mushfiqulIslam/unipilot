import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildReadinessSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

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

    const reply = await chatBedrock(systemPrompt, history);

    // Detect if Bedrock signalled evaluation is complete via EVAL: marker
    const evalMatch = reply.match(/EVAL:(\{[^}]+\}(?:.*?\})*)/s);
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
      cleanReply = reply.replace(/EVAL:\{[\s\S]*$/, '').trim();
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

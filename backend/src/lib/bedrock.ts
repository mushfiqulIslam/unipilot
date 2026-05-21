import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from '@aws-sdk/client-bedrock-runtime';

const client = new BedrockRuntimeClient({ region: 'us-east-1' });

const MODEL_ID = 'us.anthropic.claude-3-5-haiku-20241022-v1:0';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Single-turn: one system prompt + one user message → string response.
 * Use for: study plan generation (structured JSON output).
 */
export async function askBedrock(systemPrompt: string, userMessage: string): Promise<string> {
  const payload = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 1024,
    temperature: 0.3,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  };

  const command = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify(payload),
  });

  const response = await client.send(command);
  const body = JSON.parse(new TextDecoder().decode(response.body));
  return body.content[0].text as string;
}

/**
 * Multi-turn: system prompt + full conversation history → string response.
 * Use for: readiness check and sidebar chat (ongoing conversations).
 */
export async function chatBedrock(
  systemPrompt: string,
  history: Message[],
): Promise<string> {
  const payload = {
    anthropic_version: 'bedrock-2023-05-31',
    max_tokens: 1024,
    temperature: 0.5,
    system: systemPrompt,
    messages: history,
  };

  const command = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify(payload),
  });

  const response = await client.send(command);
  const body = JSON.parse(new TextDecoder().decode(response.body));
  return body.content[0].text as string;
}

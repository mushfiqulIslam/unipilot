import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildSidebarSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

const CONCEPT_HINTS: Array<{ topic: string; keywords: string[]; hint: string; question: string }> = [
  {
    topic: 'Arrays',
    keywords: ['array', 'arrays', 'list', 'lists'],
    hint: 'Think of an array as numbered slots in a row: each slot holds one value, and the position helps you find it again.',
    question: 'If you had five grades stored in order, how would you point to the first one?',
  },
  {
    topic: 'Strings',
    keywords: ['string', 'strings', 'text'],
    hint: 'A string is text stored as a value, usually made from characters in a fixed order.',
    question: 'What changes when you store one word compared with storing many words in a list?',
  },
  {
    topic: 'Numbers',
    keywords: ['number', 'numbers', 'integer', 'float'],
    hint: 'Numbers are values you can calculate with, while their type controls what kinds of values they can represent.',
    question: 'When would a whole number be enough, and when would you need a decimal value?',
  },
  {
    topic: 'Loops',
    keywords: ['loop', 'loops', 'for loop', 'while loop', 'iterate'],
    hint: 'A loop repeats the same step until it has gone through the values you asked for or a condition changes.',
    question: 'What repeated action would you need if you wanted to check every item in an array?',
  },
  {
    topic: 'Functions',
    keywords: ['function', 'functions', 'method', 'methods'],
    hint: 'A function is a named set of steps that can take input, do work, and return a result.',
    question: 'What input would your function need, and what result should it give back?',
  },
  {
    topic: 'Variables',
    keywords: ['variable', 'variables'],
    hint: 'A variable is a name you attach to a value so your program can reuse or update it later.',
    question: 'What value would you want to name in this assignment so you can use it again?',
  },
  {
    topic: 'Stacks',
    keywords: ['stack', 'stacks', 'push', 'pop', 'lifo'],
    hint: 'A stack is like a pile of plates: you add to the top and remove from the top, so the last item added is the first one removed.',
    question: 'If you push A, then B, then C, which value would pop out first?',
  },
  {
    topic: 'Queues',
    keywords: ['queue', 'queues', 'enqueue', 'dequeue', 'fifo'],
    hint: 'A queue is like a line at a service desk: the first item that enters is the first item handled.',
    question: 'Where would a new item join, and which item would leave first?',
  },
  {
    topic: 'Linked Lists',
    keywords: ['linked list', 'linked lists', 'node', 'nodes'],
    hint: 'A linked list stores values in nodes where each node points to the next one instead of sitting in numbered slots.',
    question: 'What would you need to change if you wanted to insert a new node between two existing nodes?',
  },
  {
    topic: 'Trees',
    keywords: ['tree', 'trees', 'binary tree', 'binary search tree', 'bst'],
    hint: 'A tree starts from a root and branches into child nodes, which helps organize data by relationships or ordering rules.',
    question: 'In a binary search tree, why does comparing with the current node tell you whether to go left or right?',
  },
  {
    topic: 'Graphs',
    keywords: ['graph', 'graphs', 'vertex', 'vertices', 'edge', 'edges'],
    hint: 'A graph represents things as nodes and relationships as edges, so it is useful for networks and paths.',
    question: 'What would the nodes and edges represent in your example?',
  },
  {
    topic: 'Hash Maps',
    keywords: ['hash map', 'hashmap', 'map', 'dictionary', 'key value', 'key-value'],
    hint: 'A hash map stores values by key, so you can look up the value using the key instead of scanning every item.',
    question: 'What would make a good key for the data in your assignment?',
  },
  {
    topic: 'Sorting',
    keywords: ['sort', 'sorting', 'sorted', 'merge sort', 'quick sort'],
    hint: 'Sorting puts values into an order, usually so later searching or comparison becomes easier.',
    question: 'What rule decides the order: number size, alphabetic order, date, or something else?',
  },
  {
    topic: 'Big-O Notation',
    keywords: ['big-o', 'big o', 'complexity', 'time complexity', 'runtime'],
    hint: 'Big-O describes how the work grows as the input gets larger, not exactly how many seconds it takes.',
    question: 'If your input doubles, does the work stay about the same, double, or grow much faster?',
  },
  {
    topic: 'SQL Queries',
    keywords: ['sql', 'query', 'queries', 'select', 'join'],
    hint: 'A SQL query asks a database for specific rows and columns, often filtering or joining tables.',
    question: 'Which table has the data you need first, and what condition would filter it?',
  },
  {
    topic: 'Database Tables',
    keywords: ['database', 'table', 'tables', 'schema', 'primary key'],
    hint: 'A database table stores one kind of thing in rows, with columns describing each property.',
    question: 'What is one entity in your assignment that deserves its own table?',
  },
  {
    topic: 'Web APIs',
    keywords: ['api', 'apis', 'endpoint', 'request', 'response', 'http'],
    hint: 'An API endpoint is a URL your app calls to send or receive structured data.',
    question: 'What data should the client send, and what response should it expect back?',
  },
  {
    topic: 'React Components',
    keywords: ['react', 'component', 'components', 'props', 'state'],
    hint: 'A React component is a reusable piece of UI that renders from props and state.',
    question: 'Which part of the screen changes, and should that value be props or state?',
  },
  {
    topic: 'Software Tests',
    keywords: ['test', 'tests', 'testing', 'unit test', 'integration test'],
    hint: 'A test checks that one behavior still works after code changes.',
    question: 'What input and expected output would prove this feature works?',
  },
];

function topicFromMessage(topics: string[], lowerMessage: string): string | null {
  const matchedStudyTopic =
    topics.find(topic => lowerMessage.includes(topic.toLowerCase())) ??
    topics.find(topic =>
      topic.toLowerCase().split(/\s+/).some(word => word.length > 3 && lowerMessage.includes(word))
    );

  if (matchedStudyTopic) return matchedStudyTopic;

  const matchedConcept = CONCEPT_HINTS.find(({ keywords }) =>
    keywords.some(keyword => lowerMessage.includes(keyword))
  );

  if (matchedConcept) return matchedConcept.topic;

  const explicitTopic = lowerMessage.match(/\b(?:explain|understand|about|what is|what are)\s+([a-z][a-z0-9 -]{2,40})/i)?.[1];
  return explicitTopic
    ? explicitTopic
      .replace(/\b(actually|simply|simple|simpler|way|please|me)\b/g, '')
      .trim()
      .replace(/[?.!,]+$/, '')
    : null;
}

function fallbackSidebarReply(
  topics: string[],
  message: string,
  history: Message[],
): { reply: string; flaggedTopic: string | null } {
  const lowerMessage = message.toLowerCase();
  const matchedTopic = topicFromMessage(topics, lowerMessage) ?? topics[0] ?? 'this topic';
  const concept = CONCEPT_HINTS.find(({ topic }) => topic === matchedTopic);
  const seemsStuck = /\b(stuck|confused|don'?t (?:know|now|understand)|do not (?:know|understand)|help|explain|what is|what are)\b/i.test(message);
  const userTurns = history.filter(entry => entry.role === 'user').length;

  if (concept) {
    const opener = userTurns > 1 ? `Let's shift to ${concept.topic}.` : `Let's start with ${concept.topic}.`;
    return {
      reply: `${opener} ${concept.hint} ${concept.question}`,
      flaggedTopic: seemsStuck ? concept.topic : null,
    };
  }

  if (seemsStuck) {
    return {
      reply: `Let's make ${matchedTopic} smaller. What is one example, input, or rule you already know about it?`,
      flaggedTopic: matchedTopic !== 'this topic' ? matchedTopic : null,
    };
  }

  return {
    reply: `Good. Let's connect that to ${matchedTopic}. Which part of your answer would you use first in the assignment?`,
    flaggedTopic: null,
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
      const fallback = fallbackSidebarReply(topics, message, history);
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

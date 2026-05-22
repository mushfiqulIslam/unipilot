import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { chatBedrock, Message } from '../lib/bedrock';
import { buildSidebarSystem } from '../lib/prompts';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

const CONCEPT_HINTS: Array<{ topic: string; keywords: string[]; teaching: string; question: string }> = [
  {
    topic: 'Arrays',
    keywords: ['array', 'arrays', 'list', 'lists'],
    teaching: 'Think of an array like numbered lockers in a row — each locker holds one item and you find it by its number (index). Arrays are the simplest way to store multiple values in order.',
    question: 'If you had five exam scores stored in an array, how would you access the third one?',
  },
  {
    topic: 'Strings',
    keywords: ['string', 'strings', 'text'],
    teaching: 'A string is just text — a sequence of characters like letters, numbers, and symbols. In most languages, strings are immutable, meaning you create a new one instead of changing the original.',
    question: 'What is the difference between storing one word and storing a list of words?',
  },
  {
    topic: 'Numbers',
    keywords: ['number', 'numbers', 'integer', 'float'],
    teaching: 'Numbers come in two main types: integers (whole numbers like 5, -3, 42) and floats (decimals like 3.14). The type you choose matters because it affects precision and how operations behave.',
    question: 'When would you need a decimal number instead of a whole number?',
  },
  {
    topic: 'Loops',
    keywords: ['loop', 'loops', 'for loop', 'while loop', 'iterate'],
    teaching: 'A loop lets you repeat code without copying it. A for loop runs a fixed number of times, while a while loop keeps going until a condition becomes false. Loops are how you process every item in a collection.',
    question: 'If you needed to calculate the average of 100 numbers, how would a loop help?',
  },
  {
    topic: 'Functions',
    keywords: ['function', 'functions', 'method', 'methods'],
    teaching: 'A function is a reusable block of code — like a recipe. You give it ingredients (parameters), it follows the steps, and returns a result. Functions keep your code organized and prevent repetition.',
    question: 'For your assignment, what is one operation that deserves its own function?',
  },
  {
    topic: 'Variables',
    keywords: ['variable', 'variables'],
    teaching: 'A variable is a labeled box that holds a value. The label is the name, the box holds the data. You can change what is inside the box (for mutable variables), and the name helps you refer to it anywhere in your code.',
    question: 'What values in your assignment would you want to store in variables?',
  },
  {
    topic: 'Stacks',
    keywords: ['stack', 'stacks', 'push', 'pop', 'lifo'],
    teaching: 'A stack works like a pile of plates — you add to the top (push) and remove from the top (pop). The last item added is always the first one removed. This LIFO (Last In First Out) behavior makes stacks perfect for undo buttons, browser back buttons, and expression evaluation.',
    question: 'If you push A, then B, then C onto a stack, which value pops out first?',
  },
  {
    topic: 'Queues',
    keywords: ['queue', 'queues', 'enqueue', 'dequeue', 'fifo'],
    teaching: 'A queue works like a line at a coffee shop — first person in line gets served first. This FIFO (First In First Out) behavior makes queues ideal for print spoolers, task scheduling, and message processing.',
    question: 'Where would a new item join the queue, and which item leaves first?',
  },
  {
    topic: 'Linked Lists',
    keywords: ['linked list', 'linked lists', 'node', 'nodes'],
    teaching: 'Unlike arrays, a linked list does not use numbered positions. Instead, each node stores data and a pointer to the next node. This makes insertion and deletion fast (just change pointers), but finding an item requires walking the chain from the start.',
    question: 'What would you change to insert a new node between two existing nodes?',
  },
  {
    topic: 'Trees',
    keywords: ['tree', 'trees', 'binary tree', 'binary search tree', 'bst'],
    teaching: 'A tree organizes data hierarchically — it starts from a root and branches into child nodes. In a Binary Search Tree, every left child is smaller than its parent and every right child is larger, making search very fast (O(log n) on average).',
    question: 'In a BST, why does comparing with the current node tell you whether to go left or right?',
  },
  {
    topic: 'Graphs',
    keywords: ['graph', 'graphs', 'vertex', 'vertices', 'edge', 'edges'],
    teaching: 'A graph models relationships — nodes (vertices) connected by lines (edges). Graphs can represent social networks, maps, computer networks, and dependencies. Unlike trees, graphs can have cycles and multiple paths between nodes.',
    question: 'What would the nodes and edges represent in your project?',
  },
  {
    topic: 'Hash Maps',
    keywords: ['hash map', 'hashmap', 'map', 'dictionary', 'key value', 'key-value'],
    teaching: 'A hash map stores key-value pairs and gives you near-instant lookup by key. Behind the scenes, a hash function converts the key into an array index. This is why looking up "student ID 12345" is just as fast whether you have 10 records or 10 million.',
    question: 'What would make a good key for the data in your assignment?',
  },
  {
    topic: 'Sorting',
    keywords: ['sort', 'sorting', 'sorted', 'merge sort', 'quick sort'],
    teaching: 'Sorting puts data in order so it is easier to search, compare, and display. Merge sort divides the list in half repeatedly, sorts each half, then merges them back. Quick sort picks a pivot and partitions around it. Both run in O(n log n) time.',
    question: 'What rule decides the sort order for your data — alphabetical, numerical, or by date?',
  },
  {
    topic: 'Big-O Notation',
    keywords: ['big-o', 'big o', 'complexity', 'time complexity', 'runtime'],
    teaching: 'Big-O describes how an algorithm slows down as the input grows. O(1) means instant regardless of size. O(n) means it scales linearly. O(n²) means doubling the input quadruples the work. You use Big-O to predict if your code will still be fast with real data.',
    question: 'If your input doubles in size, does your algorithm stay fast, slow down a bit, or slow down a lot?',
  },
  {
    topic: 'SQL Queries',
    keywords: ['sql', 'query', 'queries', 'select', 'join'],
    teaching: 'SQL lets you ask questions of a database. SELECT picks columns, FROM chooses tables, WHERE filters rows. JOINs combine related tables by matching keys. Think of it as asking the database: "Give me these columns from these tables where this condition is true."',
    question: 'Which table has the data you need first, and what condition would filter it?',
  },
  {
    topic: 'Database Tables',
    keywords: ['database', 'table', 'tables', 'schema', 'primary key'],
    teaching: 'A database table is like a spreadsheet — rows represent individual records, columns represent properties. The primary key uniquely identifies each row. Good table design means each table represents one concept (students, courses, enrollments — not all mixed together).',
    question: 'What is one entity in your assignment that deserves its own table?',
  },
  {
    topic: 'Web APIs',
    keywords: ['api', 'apis', 'endpoint', 'request', 'response', 'http'],
    teaching: 'An API is how your frontend talks to your backend. The frontend sends an HTTP request (GET, POST, PUT, DELETE) to a URL endpoint. The server processes it and returns a response — usually JSON data. REST APIs are stateless: each request is independent.',
    question: 'What data should your client send, and what response should it expect back?',
  },
  {
    topic: 'React Components',
    keywords: ['react', 'component', 'components', 'props', 'state'],
    teaching: 'A React component is a reusable piece of UI — like a LEGO block. Props are data passed down from a parent, and state is data the component manages itself. When props or state change, React re-renders the component automatically.',
    question: 'Which part of your screen changes over time, and should that be props or state?',
  },
  {
    topic: 'Software Tests',
    keywords: ['test', 'tests', 'testing', 'unit test', 'integration test'],
    teaching: 'A test proves your code works — and keeps working after changes. Unit tests check one function in isolation. Integration tests check that pieces work together. Writing tests before code (TDD) helps you think about what the code should do before you build it.',
    question: 'What input and expected output would prove this feature works correctly?',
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
  const matchedTopic = topicFromMessage(topics, lowerMessage);
  const concept = CONCEPT_HINTS.find(({ topic }) => topic === matchedTopic);
  const seemsStuck = /\b(stuck|confused|don'?t (?:know|now|understand)|do not (?:know|understand)|help|explain|what is|what are)\b/i.test(message);
  const userTurns = history.filter(entry => entry.role === 'user').length;

  if (concept) {
    const opener = userTurns > 1 ? `Let's look at ${concept.topic}.` : `Great question! Let's start with ${concept.topic}.`;
    return {
      reply: `${opener} ${concept.teaching} ${concept.question}`,
      flaggedTopic: seemsStuck ? concept.topic : null,
    };
  }

  if (matchedTopic && seemsStuck) {
    return {
      reply: `Let's make ${matchedTopic} smaller. What is one example, input, or rule you already know about it?`,
      flaggedTopic: matchedTopic,
    };
  }

  if (!matchedTopic) {
    const fallbackTopic = topics[0] ?? null;
    return {
      reply: `I'd love to chat about that! What's on your mind or what would you like help with for your studies?`,
      flaggedTopic: null,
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
      assessmentType,
      teacherDescription,
      allTopics,
      message,
      conversationHistory = [],
    }: {
      courseName: string;
      topics: string[];
      assessmentType?: string;
      teacherDescription?: string;
      allTopics?: Array<{ topic: string; status: string; reason: string }>;
      message: string;
      conversationHistory: Message[];
    } = JSON.parse(event.body ?? '{}');

    if (!message) {
      return json(400, { error: 'message is required' });
    }

    const systemPrompt = buildSidebarSystem(courseName, topics, assessmentType, teacherDescription, allTopics);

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

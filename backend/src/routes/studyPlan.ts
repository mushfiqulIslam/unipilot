import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { askBedrock } from '../lib/bedrock';
import { STUDY_PLAN_SYSTEM, buildStudyPlanMessage } from '../lib/prompts';
import {
  getCompletedCredits,
  getAllCourseUnits,
  getAllAssessmentItems,
  assessmentTypeLabel,
  getEnglishName,
} from '../lib/hedsLoader';

type StudyTopic = { topic: string; status: 'NEW' | 'PARTIAL' | 'KNOWN'; reason: string };

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

const FALLBACK_PATTERNS: Array<{ topic: string; pattern: RegExp }> = [
  { topic: 'Binary Search Trees', pattern: /\b(binary search tree|bst)\b/i },
  { topic: 'Binary Trees', pattern: /\bbinary trees?\b/i },
  { topic: 'Tree Traversal', pattern: /\b(traversal|traverse|in-order|preorder|postorder)\b/i },
  { topic: 'Recursion', pattern: /\b(recursion|recursive)\b/i },
  { topic: 'Search Operations', pattern: /\b(search|lookup|find)\b/i },
  { topic: 'Insert Operations', pattern: /\b(insert|add)\b/i },
  { topic: 'Delete Operations', pattern: /\b(delete|remove)\b/i },
  { topic: 'Complexity Analysis', pattern: /\b(complexity|big-?o|runtime|time complexity|tradeoffs?)\b/i },
  { topic: 'SQL Queries', pattern: /\b(sql|query|queries)\b/i },
  { topic: 'Database Design', pattern: /\b(database|schema|table|normalization)\b/i },
  { topic: 'API Integration', pattern: /\b(api|endpoint|request|response)\b/i },
  { topic: 'State Management', pattern: /\b(state|react|component|frontend)\b/i },
  { topic: 'Test Design', pattern: /\b(test|testing|unit test|integration test)\b/i },
  { topic: 'Input Validation', pattern: /\b(validate|validation|edge case|error handling)\b/i },
];

const FILLER_TOPICS = [
  'Assignment Requirements',
  'Core Course Concepts',
  'Implementation Strategy',
  'Edge Case Testing',
  'Result Explanation',
  'Review Checklist',
];

const COURSE_FALLBACK_TOPICS: Array<{ pattern: RegExp; topics: string[] }> = [
  {
    pattern: /\bintroduction to programming|ohjelmoinnin perusteet\b/i,
    topics: ['Variables and Types', 'Control Flow', 'Functions', 'Arrays and Lists', 'Input Validation'],
  },
  {
    pattern: /\bdata structures|tietorakenteet\b/i,
    topics: ['Stacks and Queues', 'Linked Lists', 'Trees and Graphs', 'Hash Maps', 'Complexity Analysis'],
  },
  {
    pattern: /\bdatabases|tietokannat\b/i,
    topics: ['Database Tables', 'SQL Queries', 'Joins and Relationships', 'Data Constraints', 'Query Results'],
  },
  {
    pattern: /\bweb development|verkkokehitys\b/i,
    topics: ['HTML Structure', 'CSS Layout', 'React Components', 'API Integration', 'Form Handling'],
  },
  {
    pattern: /\bsoftware testing|ohjelmistotestaus\b/i,
    topics: ['Test Cases', 'Unit Tests', 'Integration Tests', 'Edge Cases', 'Bug Reporting'],
  },
];

function statusForTopic(topic: string, completedCourseNames: string[]): StudyTopic['status'] {
  const completed = completedCourseNames.join(' ').toLowerCase();
  const words = topic.toLowerCase().split(/\s+/).filter(word => word.length > 3);

  if (completed.includes(topic.toLowerCase())) return 'KNOWN';
  if (words.some(word => completed.includes(word))) return 'PARTIAL';
  return 'NEW';
}

function fallbackStudyTopics(
  courseName: string,
  teacherDescription: string,
  completedCourseNames: string[],
): StudyTopic[] {
  const seen = new Set<string>();
  const topics: string[] = [];
  const courseTopics = COURSE_FALLBACK_TOPICS.find(({ pattern }) => pattern.test(courseName))?.topics ?? [];

  for (const { topic, pattern } of FALLBACK_PATTERNS) {
    if (pattern.test(teacherDescription) && !seen.has(topic)) {
      seen.add(topic);
      topics.push(topic);
    }
  }

  for (const topic of courseTopics) {
    if (topics.length >= 5) break;
    if (!seen.has(topic)) {
      seen.add(topic);
      topics.push(topic);
    }
  }

  for (const topic of FILLER_TOPICS) {
    if (topics.length >= 4) break;
    if (!seen.has(topic)) {
      seen.add(topic);
      topics.push(topic);
    }
  }

  return topics.slice(0, 7).map(topic => {
    const status = statusForTopic(topic, completedCourseNames);
    return {
      topic,
      status,
      reason:
        status === 'KNOWN'
          ? 'This appears to be covered by the student\'s completed courses.'
          : status === 'PARTIAL'
            ? 'This is related to the student\'s completed courses but should be reviewed.'
            : `This is needed for ${courseName} and was not clearly covered by completed courses.`,
    };
  });
}

function parseStudyTopics(rawResponse: string): StudyTopic[] | null {
  const parse = (value: string) => {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed as StudyTopic[] : null;
  };

  try {
    return parse(rawResponse);
  } catch {
    const match = rawResponse.match(/\[[\s\S]*\]/);
    if (!match) return null;

    try {
      return parse(match[0]);
    } catch {
      return null;
    }
  }
}

export const studyPlanRoute = async (
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyResultV2> => {
  try {
    const {
      courseUnitId,
      assessmentItemId,
      teacherDescription,
      studentId = 'hed://09999.opin.fi/OrganizationLearner/OL-001-01',
    } = JSON.parse(event.body ?? '{}');

    if (!courseUnitId || !teacherDescription) {
      return json(400, { error: 'courseUnitId and teacherDescription are required' });
    }

    // Load course info, assessment info, and student's completed credits in parallel
    const [courseUnits, assessmentItems, completedCredits] = await Promise.all([
      getAllCourseUnits(),
      getAllAssessmentItems(),
      getCompletedCredits(studentId),
    ]);

    const course = courseUnits.find(cu => cu.identifier === courseUnitId);
    const assessment = assessmentItems.find(ai => ai.identifier === assessmentItemId);

    const courseName = course ? getEnglishName(course.name.translations) : 'Unknown Course';
    const assessmentType = assessment ? assessmentTypeLabel(assessment.assessmentItemType) : 'Assignment';

    // Build list of course names the student has already completed (used for topic filtering)
    const completedCourseIds = new Set(completedCredits.map(cc => cc.educationIdentifier));
    const completedNames = courseUnits
      .filter(cu => completedCourseIds.has(cu.identifier))
      .map(cu => getEnglishName(cu.name.translations));

    // Call Bedrock to extract and rank topics
    const userMessage = buildStudyPlanMessage(
      courseName,
      assessmentType,
      teacherDescription,
      completedNames,
    );

    let topics: StudyTopic[];
    try {
      const rawResponse = await askBedrock(STUDY_PLAN_SYSTEM, userMessage);
      const parsedTopics = parseStudyTopics(rawResponse);
      if (parsedTopics && parsedTopics.length > 0) {
        topics = parsedTopics;
      } else {
        console.warn('studyPlan AI returned unparseable response, using fallback');
        topics = fallbackStudyTopics(courseName, teacherDescription, completedNames);
      }
    } catch (err) {
      console.warn('studyPlan AI unavailable, using fallback:', err);
      topics = fallbackStudyTopics(courseName, teacherDescription, completedNames);
    }

    return json(200, {
      courseUnitId,
      courseName,
      assessmentType,
      topics,
      socialProof: 'Students from 12 Finnish universities studied similar topics on Opin.fi',
    });
  } catch (err) {
    console.error('studyPlan error:', err);
    return json(500, { error: 'Failed to generate study plan', detail: String(err) });
  }
};

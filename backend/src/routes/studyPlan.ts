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

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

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

    const rawResponse = await askBedrock(STUDY_PLAN_SYSTEM, userMessage);

    // Parse the JSON array from Bedrock — handle cases where it adds markdown
    let topics: Array<{ topic: string; status: string; reason: string }> = [];
    try {
      topics = JSON.parse(rawResponse);
    } catch {
      // Bedrock occasionally wraps JSON in markdown code fences — strip and retry
      const match = rawResponse.match(/\[[\s\S]*\]/);
      if (match) {
        try {
          topics = JSON.parse(match[0]);
        } catch {
          return json(500, { error: 'AI returned unparseable response', raw: rawResponse });
        }
      }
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

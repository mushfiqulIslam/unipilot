import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import {
  getAllCourseUnits, getAllAssessmentItems,
  assessmentTypeLabel, getEnglishName
} from '../lib/hedsLoader';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const coursesRoute = async (
  _event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const [courseUnits, assessmentItems] = await Promise.all([
      getAllCourseUnits(),
      getAllAssessmentItems(),
    ]);

    const itemsByCourse: Record<string, typeof assessmentItems> = {};
    for (const item of assessmentItems) {
      const courseId = item.primaryCourseUnitIdentifier ?? '';
      if (!itemsByCourse[courseId]) itemsByCourse[courseId] = [];
      itemsByCourse[courseId].push(item);
    }

    const courses = courseUnits.map(cu => ({
      courseUnitId: cu.identifier,
      nameEn: getEnglishName(cu.name.translations),
      nameFi: cu.name.translations.find(t => t.language === 'urn:code:kieli:FI')?.text ?? '',
      credits: cu.credits?.value ?? 0,
      assessmentItems: (itemsByCourse[cu.identifier] ?? []).map(item => ({
        id: item.identifier,
        type: assessmentTypeLabel(item.type),
        credits: item.credit?.value ?? 0,
      })),
    }));

    return json(200, { courses });
  } catch (err) {
    console.error('courses error:', err);
    return json(500, { error: 'Failed to load courses' });
  }
};

import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import {
  getAllCourseUnits, getAllAssessmentItems,
  assessmentTypeLabel, getEnglishName
} from '../lib/hedsLoader';
import { json, safeError } from '../lib/response';

export const coursesRoute = async (
  _event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const [courseUnits, assessmentItems] = await Promise.all([
      getAllCourseUnits(),
      getAllAssessmentItems(),
    ]);

    const itemById = new Map(assessmentItems.map(item => [item.identifier, item]));

    const courses = courseUnits.map(cu => {
      const linkedItems: Array<{ id: string; type: string; credits: number }> = [];
      for (const opt of cu.completionOptions ?? []) {
        for (const ctx of opt.assessmentItemContextDefinitions ?? []) {
          const ai = itemById.get(ctx.assessmentItemIdentifier);
          if (ai) {
            linkedItems.push({
              id: ai.identifier,
              type: assessmentTypeLabel(ai.assessmentItemType),
              credits: ai.creditRange?.max ?? 0,
            });
          }
        }
      }

      return {
        courseUnitId: cu.identifier,
        nameEn: getEnglishName(cu.name.translations),
        nameFi: cu.name.translations.find(t => t.language === 'urn:code:kieli:FI')?.text ?? '',
        credits: cu.creditRange?.max ?? 0,
        assessmentItems: linkedItems,
      };
    });

    return json(200, { courses });
  } catch (err) {
    console.error('courses error:', safeError(err));
    return json(500, { error: 'Failed to load courses' });
  }
};

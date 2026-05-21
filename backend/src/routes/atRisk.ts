import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import {
  getCompletedCredits, getStudyRight, getDegreeProgramme
} from '../lib/hedsLoader';
import { calculateRisk } from '../lib/riskScore';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const atRiskRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const body = JSON.parse(event.body ?? '{}');
    const studentId = body.studentId
      ?? 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

    const [completedCredits, studyRight] = await Promise.all([
      getCompletedCredits(studentId),
      getStudyRight(studentId),
    ]);

    if (!studyRight) {
      return json(404, { error: 'No study right found for student' });
    }

    const programmeId = studyRight.programmeLinks[0]?.degreeProgrammeIdentifier;
    const programme = programmeId ? await getDegreeProgramme(programmeId) : null;

    const totalCredits = programme?.credit.value ?? 180;
    const earnedCredits = completedCredits.reduce(
      (sum, cc) => sum + cc.completedStudyCredit.value, 0
    );

    const risk = calculateRisk(
      totalCredits,
      earnedCredits,
      studyRight.studyRightValidityPeriod.start,
      studyRight.studyRightValidityPeriod.endExclusive ?? null,
    );

    return json(200, {
      studentId,
      programmeName: programme
        ? programme.name.translations.find(t => t.language === 'urn:code:kieli:EN')?.text
        : 'Unknown Programme',
      ...risk,
    });
  } catch (err) {
    console.error('atRisk error:', err);
    return json(500, { error: 'Failed to calculate risk score' });
  }
};

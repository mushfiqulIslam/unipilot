import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../clients';
import { getCompletedCredits, getStudyRight, getDegreeProgramme } from '../lib/hedsLoader';
import { calculateRisk } from '../lib/riskScore';

const json = (statusCode: number, body: unknown): APIGatewayProxyResultV2 => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  body: JSON.stringify(body),
});

export const progressRoute = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const studentId = event.rawPath.split('/').pop()
      ?? 'hed://09999.opin.fi/OrganizationLearner/OL-001-01';

    const [completedCredits, studyRight] = await Promise.all([
      getCompletedCredits(studentId),
      getStudyRight(studentId),
    ]);

    const programmeId = studyRight?.programmeLinks[0]?.degreeProgrammeIdentifier;
    const programme = programmeId ? await getDegreeProgramme(programmeId) : null;

    const totalCredits = programme?.credit.value ?? 180;
    const earnedCredits = completedCredits.reduce(
      (sum, cc) => sum + cc.completedStudyCredit.value, 0
    );

    // Load or init streak from DynamoDB
    const streakKey = { PK: `STUDENT#${studentId}`, SK: 'STREAK' };
    const existing = await docClient.send(new GetCommand({ TableName: TABLE_NAME, Key: streakKey }));
    const streakDays: number = existing.Item?.streakDays ?? 0;

    const risk = calculateRisk(
      totalCredits, earnedCredits,
      studyRight?.studyRightValidityPeriod.start ?? new Date().toISOString(),
      studyRight?.studyRightValidityPeriod.endExclusive ?? null,
    );

    return json(200, {
      earnedCredits,
      totalCredits,
      percentage: Math.round((earnedCredits / totalCredits) * 100),
      streakDays,
      riskLevel: risk.riskLevel,
      graduationEstimate: risk.graduationEstimate,
      creditsNeededThisSemester: risk.creditsNeededThisSemester,
      recentCredits: completedCredits
        .sort((a, b) => new Date(b.completionDate).getTime() - new Date(a.completionDate).getTime())
        .slice(0, 5)
        .map(cc => ({
          name: cc.name.translations.find(t => t.language === 'urn:code:kieli:EN')?.text ?? 'Course',
          credits: cc.completedStudyCredit.value,
          grade: cc.evaluation.value,
          date: cc.completionDate,
        })),
    });
  } catch (err) {
    console.error('progress error:', err);
    return json(500, { error: 'Failed to load progress' });
  }
};

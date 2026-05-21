import * as fs from 'fs';
import * as path from 'path';
import { GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { s3Client, DATA_BUCKET } from '../clients';

// When LOCAL_DATA_PATH is set, read from local disk instead of S3.
// Set automatically by local-server.ts — no manual config needed.
const LOCAL_DATA_PATH = process.env.LOCAL_DATA_PATH;

async function readJsonFromS3<T>(key: string): Promise<T> {
  const result = await s3Client.send(
    new GetObjectCommand({ Bucket: DATA_BUCKET, Key: key }),
  );
  const content = await result.Body!.transformToString();
  return JSON.parse(content) as T;
}

async function listKeys(prefix: string): Promise<string[]> {
  const result = await s3Client.send(
    new ListObjectsV2Command({ Bucket: DATA_BUCKET, Prefix: prefix }),
  );
  return (result.Contents ?? []).map(obj => obj.Key!);
}

async function loadAll<T>(prefix: string): Promise<T[]> {
  // ── Local mode: read from disk ─────────────────────────────
  if (LOCAL_DATA_PATH) {
    const files = fs.readdirSync(LOCAL_DATA_PATH)
      .filter(f => f.startsWith(prefix) && f.endsWith('.json'));
    return files.map(f =>
      JSON.parse(fs.readFileSync(path.join(LOCAL_DATA_PATH, f), 'utf-8')) as T
    );
  }
  // ── AWS mode: read from S3 ─────────────────────────────────
  const keys = await listKeys(prefix);
  const filtered = keys.filter(k => k.endsWith('.json'));
  return Promise.all(filtered.map(k => readJsonFromS3<T>(k)));
}

// ─── Typed interfaces ─────────────────────────────────────────────────────────

export interface CompletedCredit {
  identifier: string;
  organizationLearnerIdentifier: string;
  completedStudyCredit: { value: number; unit: string };
  completionDate: string;
  educationIdentifier: string;
  evaluation: { scale: string; value: string };
  name: { translations: Array<{ language: string; text: string }> };
  studyRights: string[];
}

export interface StudyRight {
  identifier: string;
  organizationLearnerIdentifier: string;
  studyRightValidityPeriod: { start: string; endExclusive?: string };
  programmeLinks: Array<{
    degreeProgrammeIdentifier: string;
    status: string;
  }>;
  statusPhases: Array<{
    status: string;
    phaseValidityRange: { start: string; endExclusive?: string };
  }>;
}

export interface DegreeProgramme {
  identifier: string;
  name: { translations: Array<{ language: string; text: string }> };
  credit: { value: number; unit: string };
  specialisations: string[];
}

export interface CourseUnit {
  identifier: string;
  name: { translations: Array<{ language: string; text: string }> };
  credits: { value: number; unit: string };
  completionOptions?: Array<{
    assessmentItemContextDefinitions?: Array<{
      assessmentItemIdentifier: string;
    }>;
  }>;
  responsibleTeachers?: Array<{ personIdentifier: string }>;
}

export interface AssessmentItem {
  identifier: string;
  type: string;
  credit: { value: number };
  primaryCourseUnitIdentifier?: string;
}

// ─── Public loader functions ──────────────────────────────────────────────────

export async function getCompletedCredits(orgLearnerId: string): Promise<CompletedCredit[]> {
  const all = await loadAll<CompletedCredit>('completed_credit_');
  return all.filter(cc => cc.organizationLearnerIdentifier === orgLearnerId);
}

export async function getStudyRight(orgLearnerId: string): Promise<StudyRight | null> {
  const all = await loadAll<StudyRight>('study_right_');
  const active = all.filter(sr => sr.organizationLearnerIdentifier === orgLearnerId);
  return active[0] ?? null;
}

export async function getDegreeProgramme(programmeId: string): Promise<DegreeProgramme | null> {
  const all = await loadAll<DegreeProgramme>('degree_programme_');
  return all.find(dp => dp.identifier === programmeId) ?? null;
}

export async function getAllCourseUnits(): Promise<CourseUnit[]> {
  return loadAll<CourseUnit>('course_unit_');
}

export async function getAllAssessmentItems(): Promise<AssessmentItem[]> {
  return loadAll<AssessmentItem>('assessment_item_');
}

export function assessmentTypeLabel(typeUrn: string): string {
  const map: Record<string, string> = {
    'urn:code:assessment-item-type:1': 'Teaching Participation',
    'urn:code:assessment-item-type:2': 'Exam',
    'urn:code:assessment-item-type:3': 'Project Work',
    'urn:code:assessment-item-type:4': 'Seminar',
    'urn:code:assessment-item-type:5': 'Exercise',
  };
  return map[typeUrn] ?? typeUrn;
}

export function getEnglishName(translations: Array<{ language: string; text: string }>): string {
  return (
    translations.find(t => t.language === 'urn:code:kieli:EN')?.text ??
    translations[0]?.text ??
    'Unknown'
  );
}

import { AssessmentQuestion } from './assessment.model';

export type AssessmentMode = 'reference' | 'inline' | 'manual';
export type OfflineTrainingStatus = 'draft' | 'published' | 'inactive';
export type OfflineAssessmentMode = AssessmentMode;
export type OfflineContentAttachment = OfflineContentItem;
export type ManualMarkCriteria = any;
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type AttendeeAttendanceStatus = AttendanceStatus;
export type OfflineTrainingSession = any;
export type OfflineSessionAttendee = any;
export type OfflineCompletionRule = 'attended_and_passed' | 'passed_only' | 'attended_only' | 'any';

export interface OfflineContentItem {
  contentId?: string;
  attachmentId?: string;
  fileType?: string;
  fileUrl?: string;
  fileSizeBytes?: number;
  isRequiredPreRead?: boolean;
  displayOrder?: number;
  source?: 'repository' | 'new' | string;
  family?: 'learning' | 'resource' | 'supplement' | string;
  subtype?: 'document' | 'video' | 'audio' | 'slides' | 'reading' | 'interactive' | string;
  title: string;
  description?: string;
  urlOrRef?: string;
  fileSizeOrDuration?: string;
  isRequired?: boolean;
}

export interface OfflineAssessmentItem {
  id: string;
  mode: AssessmentMode; // 'reference' (Mode A), 'inline' (Mode B), 'manual' (Mode C)
  // Mode A: Reference
  assessmentId?: string;
  assessmentTitle?: string;
  assessmentVersionId?: string;
  // Mode B: Inline
  inlineQuestions?: AssessmentQuestion[];
  // Mode C: Manual mark entry (Gradebook)
  label?: string; // e.g. "Practical Demonstration Rubric", "Physical Drill Evaluation"
  maxMarks?: number; // e.g. 100
  passMarkPercent?: number; // e.g. 60 (%)
  passingScore?: number;
  weightagePercent?: number;
}

export interface OfflineAttendanceConfig {
  required: boolean;
  requiredForCompletion?: boolean;
  minimumAttendancePercentage?: number;
  minAttendancePercentage?: number;
  sessionsCount?: number;
  mode?: string;
}

export interface OfflineOutputsConfig {
  certificateTemplateId?: string | null;
  certificateTemplateName?: string;
  badgeTemplateId?: string | null;
  badgeTemplateName?: string;
  transcriptEnabled: boolean;
}

export interface OfflineSessionMeta {
  sessionDate?: string; // DD/MM/YYYY
  startTime?: string;
  durationMinutes?: number;
  cohortName?: string;
}

export interface OfflineTrainingPrerequisite {
  id: string;
  courseId?: string;
  code?: string;
  title: string;
}

export interface OfflineTrainingCompetency {
  id: string;
  skillId?: string;
  label: string;
  clusterName?: string;
}

export interface OfflineBatchMember {
  userId: string;
  name: string;
  email: string;
  bracPin?: string;
  designation?: string;
  department?: string;
  avatar?: string;
  source: 'tagged' | 'bulk_upload' | 'walk_in';
  addedAt?: string;
}

export interface OfflineBatch {
  id: string;
  name: string;
  members: OfflineBatchMember[];
}

export type OfflineUploadContentType = 'audio' | 'video' | 'pdf' | 'document' | 'other';

export interface OfflineUploadTypeRule {
  value: OfflineUploadContentType;
  label: string;
  accept: string;
  extensionsLabel: string;
  maxSizeMB: number;
  fieldWarnMB: number;
  icon: string;
}

export const OFFLINE_UPLOAD_TYPE_CONFIG: Record<OfflineUploadContentType, OfflineUploadTypeRule> = {
  audio: {
    value: 'audio',
    label: 'Audio',
    accept: '.mp3,.wav,.m4a,.ogg,.aac,audio/*',
    extensionsLabel: 'MP3, WAV, M4A, OGG, AAC',
    maxSizeMB: 30,
    fieldWarnMB: 10,
    icon: 'headphones'
  },
  video: {
    value: 'video',
    label: 'Video',
    accept: '.mp4,.webm,.mov,.m4v,video/*',
    extensionsLabel: 'MP4, WebM, MOV',
    maxSizeMB: 100,
    fieldWarnMB: 25,
    icon: 'smart_display'
  },
  pdf: {
    value: 'pdf',
    label: 'PDF',
    accept: '.pdf,application/pdf',
    extensionsLabel: 'PDF',
    maxSizeMB: 25,
    fieldWarnMB: 10,
    icon: 'picture_as_pdf'
  },
  document: {
    value: 'document',
    label: 'Document',
    accept: '.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.rtf,.odt',
    extensionsLabel: 'DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT',
    maxSizeMB: 25,
    fieldWarnMB: 10,
    icon: 'description'
  },
  other: {
    value: 'other',
    label: 'Other file',
    accept: '.zip,.csv,.json,.epub,.png,.jpg,.jpeg,.webp,.svg',
    extensionsLabel: 'ZIP, CSV, EPUB, PNG, JPG, SVG',
    maxSizeMB: 25,
    fieldWarnMB: 10,
    icon: 'attach_file'
  }
};

export interface OfflineTrainingContentEntry {
  id: string;
  kind: 'learning' | 'assessment';
  source: 'uploaded' | 'repository' | 'assessment_module';
  title: string;
  // Learning content fields (OT-15)
  contentType?: OfflineUploadContentType;
  fileName?: string;
  fileSizeBytes?: number;
  fileSizeLabel?: string;
  fileDataUrl?: string;
  mediaUrl?: string;
  description?: string;
  downloadable?: boolean;
  uploadStatus?: 'ready' | 'uploading' | 'failed';
  repositoryItemId?: string;
  savedToRepository?: boolean;
  savedRepositoryItemId?: string;
  // Assessment content fields (OT-15 — selected, never authored here)
  assessmentId?: string;
  assessmentType?: string;
  gradingMode?: 'auto' | 'manual';
  gradingLabel?: string; // 'System-based marking' | 'Manual grading'
  questionCount?: number;
}

export interface OfflineVenueRow {
  id: string;
  venueId: string;
  venueName: string;
  roomId?: string;
  roomName?: string;
  roomCapacity?: number;
  startTime?: string; // 24h HH:mm (e.g. '09:00')
  endTime?: string;   // 24h HH:mm (e.g. '12:00')
  instructorId: string;
  instructorName: string;
  instructorEmail?: string;
  instructorAvatar?: string;
  batchIds: string[];
  contentOverride: boolean;
  contentItemIds: string[];
  contentEntries?: OfflineTrainingContentEntry[];
}

export interface OfflineDaySchedule {
  dayNumber: number;
  date: string; // DD/MM/YYYY
  venues: OfflineVenueRow[];
}

/**
 * Parses a 24h "HH:mm" time string into minutes since midnight (0..1439).
 */
export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const parts = timeStr.trim().split(':');
  if (parts.length !== 2) return null;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Formats a 24h "HH:mm" string into "hh:mm AM/PM" (e.g. "09:00" -> "09:00 AM", "13:30" -> "01:30 PM").
 */
export function formatTime12Hour(timeStr?: string | null): string {
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null) return timeStr || '';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Formats a session time range as "09:00 AM – 12:00 PM".
 */
export function formatTimeRange(startTime?: string | null, endTime?: string | null): string {
  if (!startTime || !endTime) return '';
  return `${formatTime12Hour(startTime)} – ${formatTime12Hour(endTime)}`;
}

/**
 * Checks whether two [start, end) time intervals overlap.
 * Boundary-touching intervals (e.g. 09:00–12:00 and 12:00–15:00) do NOT overlap,
 * meaning the instructor is immediately free once their previous session ends.
 */
export function doTimeRangesOverlap(
  startA?: string | null,
  endA?: string | null,
  startB?: string | null,
  endB?: string | null
): boolean {
  const sA = parseTimeToMinutes(startA);
  const eA = parseTimeToMinutes(endA);
  const sB = parseTimeToMinutes(startB);
  const eB = parseTimeToMinutes(endB);
  if (sA === null || eA === null || sB === null || eB === null) return false;
  if (eA <= sA || eB <= sB) return false;
  return sA < eB && sB < eA;
}

export interface OfflinePassingRule {
  attendanceEnabled: boolean;
  quizScoreEnabled: boolean;
  assessmentIds: string[]; // Content Repository item IDs (family === 'Assessment')
  passMarkPercent: number; // 0-100
  combinator: 'AND';
}

export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
export type RecurrenceEndType = 'date' | 'occurrences' | 'never';

export interface OfflinePublishingConfig {
  mode: 'once' | 'recurring';
  frequency: RecurrenceFrequency;
  interval: number;
  endType: RecurrenceEndType;
  endDate?: string; // DD/MM/YYYY
  occurrences?: number;
  carryForwardVenuesInstructors: boolean;
  carryForwardBatches: boolean;
}

export interface InstructorUploadedMaterial {
  id: string;
  title: string;
  fileName: string;
  fileType: 'photo' | 'handout' | 'recording' | 'document';
  fileSize: string;
  uploadedBy: string;
  uploadedAt: string;
  dayDate?: string;
  venueId?: string;
  venueName?: string;
  notes?: string;
}

export interface OfflineSessionAttendanceRecord {
  traineeId: string;
  traineeName: string;
  traineeEmail: string;
  dayDate: string;
  venueId?: string;
  status: AttendanceStatus;
  remarks?: string;
  markedBy: string;
  markedAt: string;
}

export const OFFLINE_CURRICULUM_CATEGORIES: string[] = [
  'Compliance & Security',
  'Enterprise Leadership',
  'Healthcare & Safety',
  'Financial Inclusion & Microfinance',
  'Climate & Humanitarian Action',
  'Digital Transformation',
  'Operations & Field Management',
  'Customer Experience'
];

export function parseDDMMYYYY(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return null;
  const d = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const y = parseInt(parts[2], 10);
  if (isNaN(d) || isNaN(m) || isNaN(y)) return null;
  const dt = new Date(y, m, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m || dt.getDate() !== d) return null;
  return dt;
}

export function formatDDMMYYYY(dt: Date): string {
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const y = dt.getFullYear();
  return `${d}/${m}/${y}`;
}

export function addRecurrenceStep(baseDate: Date, frequency: RecurrenceFrequency, stepCount: number): Date {
  const next = new Date(baseDate.getTime());
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + stepCount);
      break;
    case 'weekly':
      next.setDate(next.getDate() + stepCount * 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + stepCount);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + stepCount * 3);
      break;
    case 'yearly':
      next.setFullYear(next.getFullYear() + stepCount);
      break;
  }
  return next;
}

export function generateRecurrencePreview(
  sessionDates: string[],
  config: OfflinePublishingConfig | undefined,
  maxPreview = 6
): Array<{ index: number; startDate: string; endDate: string; dates: string[] }> {
  if (!sessionDates || sessionDates.length === 0) return [];
  const parsedDates = sessionDates
    .map(parseDDMMYYYY)
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  if (parsedDates.length === 0) return [];

  const firstBase = parsedDates[0];
  const dayOffsets = parsedDates.map(d => Math.round((d.getTime() - firstBase.getTime()) / (1000 * 60 * 60 * 24)));

  if (!config || config.mode === 'once') {
    const dates = parsedDates.map(formatDDMMYYYY);
    return [{ index: 1, startDate: dates[0], endDate: dates[dates.length - 1], dates }];
  }

  const interval = Math.max(1, Number(config.interval) || 1);
  const endDt = config.endType === 'date' && config.endDate ? parseDDMMYYYY(config.endDate) : null;
  const targetCount = config.endType === 'occurrences'
    ? Math.max(1, Math.min(24, Number(config.occurrences) || 1))
    : maxPreview;

  const occurrences: Array<{ index: number; startDate: string; endDate: string; dates: string[] }> = [];
  for (let i = 0; i < Math.min(targetCount, maxPreview); i++) {
    const occStart = addRecurrenceStep(firstBase, config.frequency, i * interval);
    if (endDt && occStart.getTime() > endDt.getTime()) break;
    const dates = dayOffsets.map(offset => {
      const dt = new Date(occStart.getTime());
      dt.setDate(dt.getDate() + offset);
      return formatDDMMYYYY(dt);
    });
    occurrences.push({
      index: i + 1,
      startDate: dates[0],
      endDate: dates[dates.length - 1],
      dates
    });
  }
  return occurrences;
}

export function formatRecurrenceSummary(
  sessionDates: string[],
  config: OfflinePublishingConfig | undefined
): string {
  if (!config || config.mode === 'once') {
    if (!sessionDates || sessionDates.length === 0) return 'Single delivery run (no session dates selected yet)';
    if (sessionDates.length === 1) return `Single delivery run on ${sessionDates[0]}`;
    return `Single delivery run across ${sessionDates.length} dates (${sessionDates[0]} – ${sessionDates[sessionDates.length - 1]})`;
  }

  const interval = Math.max(1, Number(config.interval) || 1);
  const freqMap: Record<RecurrenceFrequency, { single: string; plural: string }> = {
    daily: { single: 'daily', plural: 'days' },
    weekly: { single: 'weekly', plural: 'weeks' },
    monthly: { single: 'monthly', plural: 'months' },
    quarterly: { single: 'quarterly', plural: 'quarters' },
    yearly: { single: 'yearly', plural: 'years' }
  };
  const freqPhrase = interval === 1
    ? `Repeats ${freqMap[config.frequency].single}`
    : `Repeats every ${interval} ${freqMap[config.frequency].plural}`;

  if (config.endType === 'occurrences') {
    const count = Math.max(1, Number(config.occurrences) || 1);
    const preview = generateRecurrencePreview(sessionDates, config, count);
    const lastEnd = preview.length > 0 ? preview[preview.length - 1].endDate : '';
    return lastEnd
      ? `${freqPhrase}, ${count} occurrence${count === 1 ? '' : 's'}, ending ${lastEnd}`
      : `${freqPhrase}, ${count} occurrence${count === 1 ? '' : 's'}`;
  }
  if (config.endType === 'date' && config.endDate) {
    return `${freqPhrase}, ending ${config.endDate}`;
  }
  return `${freqPhrase}, with no end date`;
}

export interface OfflineTraining {
  id: string;
  trainingId?: string;
  code: string;
  title: string;
  description: string;
  categoryTags: string[];
  category?: string;
  coverImage?: string;
  tags?: string[];
  prerequisites?: OfflineTrainingPrerequisite[];
  competencies?: OfflineTrainingCompetency[];
  estimatedDays?: number;
  sessionDates?: string[]; // DD/MM/YYYY sorted
  batches?: OfflineBatch[];
  sharedContentIds?: string[];
  sharedContentEntries?: OfflineTrainingContentEntry[];
  daySchedules?: OfflineDaySchedule[];
  passingRule?: OfflinePassingRule;
  publishing?: OfflinePublishingConfig;
  physicalEntryBadging?: string;
  instructorUploads?: InstructorUploadedMaterial[];
  sessionAttendance?: OfflineSessionAttendanceRecord[];

  deliveryMode?: string;
  targetAudience?: string;
  durationHours?: number;
  durationDays?: number;
  sessionMeta?: OfflineSessionMeta;
  
  // Legacy / primary summary Venue & Room reference (derived from first daySchedules row for grid compatibility)
  venueId: string;
  venueName?: string;
  roomId: string;
  roomName?: string;
  roomCapacityAtTagging: number;
  maxCapacity?: number;

  // Trainer (Instructor Person Pool) & Overrides (Spec §4.4)
  defaultTrainerId: string;
  defaultTrainerName?: string;
  defaultTrainerAvatar?: string;
  defaultTrainerEmail?: string;
  coTrainerIds?: string[];
  coTrainers?: any[];
  primaryTrainerId?: string;
  primaryTrainerName?: string;
  primaryTrainerEmail?: string;

  // Reusable Content Items (Spec §5)
  content: OfflineContentItem[];
  reusableMaterials?: any[];

  // 3 Assessment Modes (Spec §6)
  assessments: OfflineAssessmentItem[];
  assessmentMode?: string;
  referenceAssessmentId?: string;
  referenceAssessmentTitle?: string;
  manualMarksConfig?: any;

  // Attendance (Spec §7)
  attendance: OfflineAttendanceConfig;
  attendanceConfig?: any;

  // Outputs (Spec §8)
  outputs: OfflineOutputsConfig;
  linkedCertificateTemplateId?: string;
  completionRule: OfflineCompletionRule;
  skillIds?: string[];

  // Lifecycle
  status: OfflineTrainingStatus;
  version: number;
  usedInCount?: number; // Count of Course, Phase, or Plan embeddings
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OfflineTrainingEmbedding {
  embeddingId: string;
  offlineTrainingId: string;
  offlineTrainingVersion: number;
  hostType: 'course' | 'phase' | 'plan';
  hostEntityType?: string;
  hostId: string;
  hostEntityId?: string;
  hostTitle: string;
  hostEntityTitle?: string;
  effectiveTrainerId: string;
  effectiveTrainerName: string;
  effectiveTrainerEmail?: string;
  effectiveTrainerAvatar?: string;
  trainerOverridden: boolean; // Flagged true if phaser/course owner changed the trainer
  customTrainerOverride?: boolean;
  customSessionDate?: string;
  customSessionTime?: string;
  embeddedBy: string;
  embeddedAt: string;
}

export interface OfflineManualMarkEntry {
  assessmentRef: string; // e.g. "manual:Practical Demonstration Rubric"
  mark: number;
  maxMark: number;
  remark?: string;
  enteredBy: string;
  enteredAt: string;
}

export interface OfflineTraineeResult {
  traineeId: string;
  resultId?: string;
  traineeName: string;
  traineeEmail: string;
  traineeAvatar?: string;
  embeddingId: string;
  offlineTrainingId: string;
  batchId?: string;
  batchName?: string;
  manualMarks: OfflineManualMarkEntry[];
  manualMarkScore?: number;
  attendancePercentage?: number;
  instructorRemarks?: string;
  finalOverallScore?: number;
  passStatus?: string;
  attendance: {
    status: AttendanceStatus;
    markedBy: string;
    markedAt: string;
    remarks?: string;
  };
  onlineAssessmentPassed?: boolean;
  onlineScore?: number;
  overallScore?: number;
  completed: boolean;
  passed: boolean;
  updatedAt: string;
}

export interface OfflineTrainingPermissions {
  canViewFeature: boolean;
  canCreate?: boolean;
  canCreateOfflineTraining: boolean;
  canEditOfflineTraining: boolean;
  canPublishOfflineTraining: boolean;
  canDeactivateOfflineTraining: boolean;
  canEmbedInLearning: boolean;
  canEmbedOfflineTraining?: boolean;
  canDeleteOfflineTraining?: boolean;
  canOverrideTrainer: boolean;
  canEnterManualMarks: boolean;
  canRecordAttendance: boolean;
  canManageDashboardStudio: boolean;
}

export const DEFAULT_OFFLINE_TRAINING_PERMISSIONS: OfflineTrainingPermissions = {
  canViewFeature: true,
  canCreateOfflineTraining: true,
  canEditOfflineTraining: true,
  canPublishOfflineTraining: true,
  canDeactivateOfflineTraining: true,
  canEmbedInLearning: true,
  canEmbedOfflineTraining: true,
  canDeleteOfflineTraining: true,
  canOverrideTrainer: true,
  canEnterManualMarks: true,
  canRecordAttendance: true,
  canManageDashboardStudio: true
};

export const INITIAL_OFFLINE_TRAININGS: OfflineTraining[] = [
  {
    id: 'off-001',
    trainingId: 'off-001',
    code: 'OFL-BHP-FIRSTAID-2026',
    title: 'BRAC Health Programme: Tactical First-Aid & Community Triage',
    description: 'Multi-district in-person practical workshop equipping BRAC Health Programme field supervisors with triage protocol, CPR certification, AED operation, and emergency field trauma stabilization.',
    category: 'Healthcare & Safety',
    categoryTags: ['Healthcare & Safety', 'Field Operations', 'First-Aid', 'Triage'],
    tags: ['First-Aid', 'Emergency Triage', 'BHP Field', 'CPR'],
    coverImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=900&auto=format&fit=crop&q=80',
    prerequisites: [
      { id: 'pre-1', courseId: 'course-brac-101', code: 'MF-101', title: 'BRAC Microfinance Operations & Client Protection Principles' },
      { id: 'pre-2', title: 'Active BRAC Field Staff or Health Programme ID Badge' }
    ],
    competencies: [
      { id: 'comp-1', skillId: 'skl-002', label: 'Client Protection & Ethical Field Engagement', clusterName: 'Field Operations & Ethics' },
      { id: 'comp-2', skillId: 'skl-005', label: 'Emergency Triage & Field Trauma Stabilization', clusterName: 'Field Operations & Ethics' },
      { id: 'comp-3', label: 'Automated External Defibrillator (AED) Deployment', clusterName: 'Field Operations & Ethics' }
    ],
    estimatedDays: 2,
    sessionDates: ['28/03/2026', '30/03/2026'],
    batches: [
      {
        id: 'batch-1',
        name: 'Batch 1 — Dhaka North Field Officers',
        members: [
          { userId: 'usr-101', name: 'Shakil Ahmed', email: 'shakil.ahmed@brac.net', bracPin: 'BRAC-10421', designation: 'Field Organizer', source: 'tagged' },
          { userId: 'usr-102', name: 'Rashedul Karim', email: 'rashedul.karim@brac.net', bracPin: 'BRAC-10422', designation: 'Health Supervisor', source: 'tagged' },
          { userId: 'usr-103', name: 'Mahmuda Akter', email: 'mahmuda.akter@brac.net', bracPin: 'BRAC-10423', designation: 'Community Health Lead', source: 'bulk_upload' }
        ]
      },
      {
        id: 'batch-2',
        name: 'Batch 2 — Chattogram Coastal Rapid Unit',
        members: [
          { userId: 'usr-104', name: 'Kamrul Hassan', email: 'kamrul.hassan@brac.net', bracPin: 'BRAC-10489', designation: 'Area Coordinator', source: 'tagged' },
          { userId: 'usr-105', name: 'Nadia Sultana', email: 'nadia.sultana@brac.net', bracPin: 'BRAC-10490', designation: 'District Field Officer', source: 'bulk_upload' }
        ]
      }
    ],
    sharedContentIds: ['repo-item-01', 'repo-item-06'],
    sharedContentEntries: [
      {
        id: 'otc-001-1',
        kind: 'learning',
        source: 'repository',
        title: 'BRAC Microfinance Operations & Village Banking Field Handbook',
        contentType: 'pdf',
        fileName: 'BRAC_Field_Handbook.pdf',
        fileSizeBytes: 5033164,
        fileSizeLabel: '4.80 MB',
        mediaUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        downloadable: true,
        uploadStatus: 'ready',
        repositoryItemId: 'repo-item-01'
      },
      {
        id: 'otc-001-2',
        kind: 'learning',
        source: 'uploaded',
        title: 'Field Triage Quick Reference Pocket Card',
        contentType: 'pdf',
        fileName: 'BHP_Field_Triage_Pocket_Card.pdf',
        fileSizeBytes: 1887436,
        fileSizeLabel: '1.80 MB',
        description: 'Laminated printable triage decision chart for field supervisors.',
        downloadable: true,
        uploadStatus: 'ready',
        savedToRepository: false
      },
      {
        id: 'otc-001-3',
        kind: 'assessment',
        source: 'assessment_module',
        title: 'Smart Campaign Client Protection Core Ethics & Standards Exam',
        assessmentId: 'repo-item-03',
        assessmentType: 'Exam',
        gradingMode: 'manual',
        gradingLabel: 'Manual grading',
        questionCount: 15
      }
    ],
    daySchedules: [
      {
        dayNumber: 1,
        date: '28/03/2026',
        venues: [
          {
            id: 'vrow-d1-1',
            venueId: 'venue-001',
            venueName: 'BRAC Learning Center — Dhaka (BLC Mohakhali)',
            roomId: 'room-101',
            roomName: 'Hall A (Grand Auditorium)',
            roomCapacity: 65,
            startTime: '09:00',
            endTime: '12:00',
            instructorId: 'inst-tanvir',
            instructorName: 'Tanvir Hossain',
            instructorEmail: 'tanvir.hossain@brac.net',
            instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
            batchIds: ['batch-1'],
            contentOverride: false,
            contentItemIds: [],
            contentEntries: []
          },
          {
            id: 'vrow-d1-2',
            venueId: 'venue-002',
            venueName: 'BRAC Coastal Training Hub — Chattogram',
            roomId: 'room-202',
            roomName: 'Karnaphuli Skills Lab',
            roomCapacity: 25,
            startTime: '13:00',
            endTime: '16:00',
            instructorId: 'inst-farhana',
            instructorName: 'Farhana Ahmed',
            instructorEmail: 'farhana.ahmed@brac.net',
            instructorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
            batchIds: ['batch-2'],
            contentOverride: true,
            contentItemIds: ['repo-item-06', 'repo-item-02'],
            contentEntries: [
              {
                id: 'otc-001-ctg-1',
                kind: 'learning',
                source: 'uploaded',
                title: 'Chattogram Coastal Emergency Evacuation Brief',
                contentType: 'pdf',
                fileName: 'Chattogram_Coastal_Brief.pdf',
                fileSizeBytes: 2411724,
                fileSizeLabel: '2.30 MB',
                description: 'Coastal flood & cyclone triage adjustments for Chattogram batch.',
                downloadable: true,
                uploadStatus: 'ready',
                savedToRepository: false
              },
              {
                id: 'otc-001-ctg-2',
                kind: 'learning',
                source: 'repository',
                title: 'Coastal Cyclone Evacuation Protocol & Early Warning Reading Manual',
                contentType: 'pdf',
                fileName: 'cyclone-evacuation.pdf',
                fileSizeBytes: 3355443,
                fileSizeLabel: '3.20 MB',
                downloadable: true,
                uploadStatus: 'ready',
                repositoryItemId: 'repo-item-06'
              }
            ]
          }
        ]
      },
      {
        dayNumber: 2,
        date: '30/03/2026',
        venues: [
          {
            id: 'vrow-d2-1',
            venueId: 'venue-001',
            venueName: 'BRAC Learning Center — Dhaka (BLC Mohakhali)',
            roomId: 'room-101',
            roomName: 'Hall A (Grand Auditorium)',
            roomCapacity: 65,
            startTime: '09:00',
            endTime: '12:30',
            instructorId: 'inst-tanvir',
            instructorName: 'Tanvir Hossain',
            instructorEmail: 'tanvir.hossain@brac.net',
            instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
            batchIds: ['batch-1', 'batch-2'],
            contentOverride: false,
            contentItemIds: []
          }
        ]
      }
    ],
    passingRule: {
      attendanceEnabled: true,
      quizScoreEnabled: true,
      assessmentIds: ['repo-item-03'],
      passMarkPercent: 75,
      combinator: 'AND'
    },
    publishing: {
      mode: 'recurring',
      frequency: 'quarterly',
      interval: 1,
      endType: 'occurrences',
      occurrences: 4,
      carryForwardVenuesInstructors: true,
      carryForwardBatches: false
    },
    physicalEntryBadging: 'Trainees must present their valid BRAC Staff ID or printed workshop invitation at Gate 2 Security Desk by 08:30 AM. Temporary visitor badges will be issued at Reception Desk B upon biometric check-in. Please wear closed-toe footwear suitable for practical CPR and triage floor drills.',
    instructorUploads: [
      {
        id: 'upl-001',
        title: 'Day 1 Triage Drill Practical Checklist (Printed Handout)',
        fileName: 'BHP_Day1_Triage_Checklist.pdf',
        fileType: 'handout',
        fileSize: '1.4 MB',
        uploadedBy: 'Tanvir Hossain',
        uploadedAt: '28/03/2026 11:20',
        dayDate: '28/03/2026',
        venueId: 'venue-001',
        venueName: 'BRAC Learning Center — Dhaka (BLC Mohakhali)'
      }
    ],
    durationHours: 8,
    durationDays: 2,
    sessionMeta: {
      sessionDate: '28/03/2026',
      startTime: '09:00 AM',
      durationMinutes: 480,
      cohortName: 'Batch 1 — Dhaka North Field Officers'
    },
    venueId: 'venue-001',
    venueName: 'BRAC Learning Center — Dhaka (BLC Mohakhali)',
    roomId: 'room-101',
    roomName: 'Hall A (Grand Auditorium)',
    roomCapacityAtTagging: 65,
    maxCapacity: 65,
    defaultTrainerId: 'inst-tanvir',
    defaultTrainerName: 'Tanvir Hossain',
    defaultTrainerEmail: 'tanvir.hossain@brac.net',
    defaultTrainerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    primaryTrainerId: 'inst-tanvir',
    primaryTrainerName: 'Tanvir Hossain',
    primaryTrainerEmail: 'tanvir.hossain@brac.net',
    assessmentMode: 'reference_assessment',
    content: [
      {
        contentId: 'repo-item-01',
        source: 'repository',
        family: 'learning',
        subtype: 'document',
        title: 'BRAC Microfinance Operations & Village Banking Field Handbook',
        urlOrRef: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileSizeOrDuration: '4.8 MB',
        isRequired: true
      },
      {
        contentId: 'repo-item-06',
        source: 'repository',
        family: 'learning',
        subtype: 'reading',
        title: 'Coastal Cyclone Evacuation Protocol & Early Warning Reading Manual',
        urlOrRef: 'https://assets.onelms.enterprise/docs/cyclone-evacuation.pdf',
        fileSizeOrDuration: '3.2 MB',
        isRequired: true
      }
    ],
    assessments: [
      {
        id: 'asm-off-01',
        mode: 'reference',
        assessmentId: 'repo-item-03',
        assessmentTitle: 'Smart Campaign Client Protection Core Ethics & Standards Exam',
        assessmentVersionId: 'v1.0',
        passMarkPercent: 75,
        weightagePercent: 100
      }
    ],
    deliveryMode: 'in_person',
    attendance: {
      required: true,
      requiredForCompletion: true,
      minimumAttendancePercentage: 100
    },
    attendanceConfig: {
      minAttendancePercentage: 100,
      mode: 'physical_rollcall'
    },
    outputs: {
      certificateTemplateId: 'cert-001',
      certificateTemplateName: 'Executive Milestone Certificate',
      badgeTemplateId: 'badge-001',
      badgeTemplateName: 'Compliance Master Credential',
      transcriptEnabled: true
    },
    completionRule: 'attended_and_passed',
    skillIds: ['skl-002', 'skl-004'],
    status: 'published',
    version: 2,
    usedInCount: 3,
    createdBy: 'Chief Medical & Safety Officer',
    createdAt: '12/01/2026 10:15:00',
    updatedAt: '15/02/2026 16:30:00'
  },
  {
    id: 'off-002',
    trainingId: 'off-002',
    code: 'OFL-POS-LAB-2026',
    title: 'Tablet POS Biometric Sync & Branch Cash Audit Lab',
    description: 'Hands-on technical laboratory workshop for branch operations leads covering biometric POS tablet recovery, offline ledger reconciliation, and zero-discrepancy cash controls.',
    category: 'Digital Transformation',
    categoryTags: ['Digital Transformation', 'Tablet POS', 'Branch Operations'],
    tags: ['Tablet POS', 'Biometric KYC', 'Audit Lab'],
    coverImage: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900&auto=format&fit=crop&q=80',
    prerequisites: [
      { id: 'pre-201', courseId: 'course-brac-101', code: 'MF-101', title: 'BRAC Microfinance Operations & Client Protection Principles' }
    ],
    competencies: [
      { id: 'comp-201', skillId: 'skl-001', label: 'SQL Querying & Data Extraction', clusterName: 'Data & Analytics Competency' },
      { id: 'comp-202', skillId: 'skl-003', label: 'Offline Biometric POS Reconciliation', clusterName: 'Digital Systems & Mobile POS' }
    ],
    estimatedDays: 1,
    sessionDates: ['05/04/2026'],
    batches: [
      {
        id: 'batch-201',
        name: 'Senior Engineering & POS Cohort',
        members: [
          { userId: 'usr-101', name: 'Shakil Ahmed', email: 'shakil.ahmed@brac.net', bracPin: 'BRAC-10421', designation: 'Field Organizer', source: 'tagged' },
          { userId: 'usr-102', name: 'Rashedul Karim', email: 'rashedul.karim@brac.net', bracPin: 'BRAC-10422', designation: 'Health Supervisor', source: 'tagged' }
        ]
      }
    ],
    sharedContentIds: ['repo-item-02', 'repo-item-05'],
    sharedContentEntries: [
      {
        id: 'otc-002-1',
        kind: 'learning',
        source: 'repository',
        title: 'Biometric Tablet POS KYC Troubleshooting Video Guide',
        contentType: 'video',
        fileName: 'Tablet_POS_KYC_Guide.mp4',
        fileSizeBytes: 14680064,
        fileSizeLabel: '14.00 MB',
        downloadable: true,
        uploadStatus: 'ready',
        repositoryItemId: 'repo-item-02'
      },
      {
        id: 'otc-002-2',
        kind: 'assessment',
        source: 'assessment_module',
        title: 'Field Operations & Tablet POS Mastery Diagnostic Quiz',
        assessmentId: 'repo-item-13',
        assessmentType: 'Quiz',
        gradingMode: 'auto',
        gradingLabel: 'System-based marking',
        questionCount: 12
      }
    ],
    daySchedules: [
      {
        dayNumber: 1,
        date: '05/04/2026',
        venues: [
          {
            id: 'vrow-201',
            venueId: 'venue-002',
            venueName: 'BRAC Coastal Training Hub — Chattogram',
            roomId: 'room-202',
            roomName: 'Karnaphuli Skills Lab',
            roomCapacity: 25,
            startTime: '10:00',
            endTime: '14:00',
            instructorId: 'inst-farhana',
            instructorName: 'Farhana Ahmed',
            instructorEmail: 'farhana.ahmed@brac.net',
            instructorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
            batchIds: ['batch-201'],
            contentOverride: false,
            contentItemIds: []
          }
        ]
      }
    ],
    passingRule: {
      attendanceEnabled: false,
      quizScoreEnabled: true,
      assessmentIds: ['repo-item-13'], // Auto-graded Quiz
      passMarkPercent: 75,
      combinator: 'AND'
    },
    publishing: {
      mode: 'once',
      frequency: 'monthly',
      interval: 1,
      endType: 'occurrences',
      occurrences: 1,
      carryForwardVenuesInstructors: true,
      carryForwardBatches: false
    },
    physicalEntryBadging: 'Bring your assigned BRAC POS Tablet and charging adapter. Lab access cards are handed out at Building 2 IT Reception starting 09:30 AM.',
    instructorUploads: [],
    durationHours: 4,
    durationDays: 1,
    sessionMeta: {
      sessionDate: '05/04/2026',
      startTime: '10:00 AM',
      durationMinutes: 240,
      cohortName: 'Senior Engineering & POS Cohort'
    },
    venueId: 'venue-002',
    venueName: 'BRAC Coastal Training Hub — Chattogram',
    roomId: 'room-202',
    roomName: 'Karnaphuli Skills Lab',
    roomCapacityAtTagging: 25,
    maxCapacity: 25,
    defaultTrainerId: 'inst-farhana',
    defaultTrainerName: 'Farhana Ahmed',
    defaultTrainerEmail: 'farhana.ahmed@brac.net',
    defaultTrainerAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    primaryTrainerId: 'inst-farhana',
    primaryTrainerName: 'Farhana Ahmed',
    primaryTrainerEmail: 'farhana.ahmed@brac.net',
    assessmentMode: 'reference_assessment',
    content: [
      {
        contentId: 'repo-item-02',
        source: 'repository',
        family: 'learning',
        subtype: 'video',
        title: 'Biometric Tablet POS KYC Troubleshooting Video Guide',
        urlOrRef: 'https://www.w3schools.com/html/mov_bbb.mp4',
        fileSizeOrDuration: '14 mins',
        isRequired: true
      }
    ],
    assessments: [
      {
        id: 'asm-off-03',
        mode: 'reference',
        assessmentId: 'repo-item-13',
        assessmentTitle: 'Field Operations & Tablet POS Mastery Diagnostic Quiz',
        passMarkPercent: 75,
        weightagePercent: 100
      }
    ],
    attendance: {
      required: false,
      requiredForCompletion: false,
      minimumAttendancePercentage: 0
    },
    outputs: {
      certificateTemplateId: 'cert-002',
      certificateTemplateName: 'Technical Proficiency Certificate',
      badgeTemplateId: 'badge-002',
      badgeTemplateName: 'Cloud Specialist Badge',
      transcriptEnabled: true
    },
    completionRule: 'passed_only',
    skillIds: ['skl-001', 'skl-003'],
    status: 'published',
    version: 1,
    usedInCount: 2,
    createdBy: 'IT Operations Lead',
    createdAt: '18/01/2026 14:00:00',
    updatedAt: '02/03/2026 11:20:00'
  },
  {
    id: 'off-003',
    trainingId: 'off-003',
    code: 'OFL-LEAD-CLINIC-2026',
    title: 'District Leadership & Community Mediation Clinic',
    description: 'Intensive peer-to-peer roleplay session evaluating stakeholder dialogue, ethical conflict mediation, and regional team leadership.',
    category: 'Enterprise Leadership',
    categoryTags: ['Enterprise Leadership', 'Negotiation', 'Conflict Resolution'],
    tags: ['Leadership', 'Mediation', 'District Managers'],
    coverImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=900&auto=format&fit=crop&q=80',
    prerequisites: [
      { id: 'pre-301', title: 'Minimum 1 year managing a BRAC Branch or District unit' }
    ],
    competencies: [
      { id: 'comp-301', label: 'Stakeholder Negotiation & Consensus Building', clusterName: 'Leadership & Team Management' },
      { id: 'comp-302', label: 'Field Escalation & Grievance Mediation', clusterName: 'Leadership & Team Management' }
    ],
    estimatedDays: 1,
    sessionDates: ['15/04/2026'],
    batches: [
      {
        id: 'batch-301',
        name: 'Enterprise Leadership Fellows',
        members: [
          { userId: 'usr-103', name: 'Mahmuda Akter', email: 'mahmuda.akter@brac.net', bracPin: 'BRAC-10423', designation: 'Community Health Lead', source: 'tagged' }
        ]
      }
    ],
    sharedContentIds: ['repo-item-04'],
    daySchedules: [
      {
        dayNumber: 1,
        date: '15/04/2026',
        venues: [
          {
            id: 'vrow-301',
            venueId: 'venue-001',
            venueName: 'BRAC Learning Center — Dhaka (BLC Mohakhali)',
            roomId: 'room-103',
            roomName: 'Room 202 (Executive Boardroom)',
            roomCapacity: 20,
            startTime: '13:30',
            endTime: '17:30',
            instructorId: 'inst-rafiq',
            instructorName: 'Rafiqul Islam',
            instructorEmail: 'rafiqul.islam@brac.net',
            instructorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
            batchIds: ['batch-301'],
            contentOverride: false,
            contentItemIds: []
          }
        ]
      }
    ],
    passingRule: {
      attendanceEnabled: true,
      quizScoreEnabled: false,
      assessmentIds: [],
      passMarkPercent: 70,
      combinator: 'AND'
    },
    publishing: {
      mode: 'once',
      frequency: 'quarterly',
      interval: 1,
      endType: 'occurrences',
      occurrences: 1,
      carryForwardVenuesInstructors: true,
      carryForwardBatches: false
    },
    physicalEntryBadging: 'Executive Boardroom access is on Floor 4. Check in at the main lobby reception to collect your printed mediation case folder and lanyard.',
    instructorUploads: [],
    durationHours: 4,
    durationDays: 1,
    sessionMeta: {
      sessionDate: '15/04/2026',
      startTime: '01:30 PM',
      durationMinutes: 240,
      cohortName: 'Enterprise Leadership Fellows'
    },
    venueId: 'venue-001',
    venueName: 'BRAC Learning Center — Dhaka (BLC Mohakhali)',
    roomId: 'room-103',
    roomName: 'Room 202 (Executive Boardroom)',
    roomCapacityAtTagging: 20,
    maxCapacity: 20,
    defaultTrainerId: 'inst-rafiq',
    defaultTrainerName: 'Rafiqul Islam',
    defaultTrainerEmail: 'rafiqul.islam@brac.net',
    defaultTrainerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    primaryTrainerId: 'inst-rafiq',
    primaryTrainerName: 'Rafiqul Islam',
    primaryTrainerEmail: 'rafiqul.islam@brac.net',
    assessmentMode: 'none',
    content: [
      {
        contentId: 'repo-item-04',
        source: 'repository',
        family: 'learning',
        subtype: 'audio',
        title: 'Early Childhood Play Facilitation Audio Masterclass',
        urlOrRef: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        fileSizeOrDuration: '22 mins',
        isRequired: false
      }
    ],
    assessments: [],
    deliveryMode: 'in_person',
    attendance: {
      required: true,
      requiredForCompletion: true,
      minimumAttendancePercentage: 100
    },
    attendanceConfig: {
      minAttendancePercentage: 100,
      mode: 'physical_rollcall'
    },
    outputs: {
      certificateTemplateId: 'cert-001',
      certificateTemplateName: 'Executive Milestone Certificate',
      badgeTemplateId: null,
      transcriptEnabled: true
    },
    completionRule: 'attended_only',
    skillIds: ['skl-002'],
    status: 'published',
    version: 1,
    usedInCount: 0,
    createdBy: 'Executive Education Board',
    createdAt: '01/02/2026 15:45:00',
    updatedAt: '01/02/2026 15:45:00'
  }
];

export const INITIAL_OFFLINE_TRAINING_EMBEDDINGS: OfflineTrainingEmbedding[] = [
  {
    embeddingId: 'embed-001',
    offlineTrainingId: 'off-001',
    offlineTrainingVersion: 2,
    hostType: 'phase',
    hostId: 'phase-01',
    hostTitle: 'Foundation Phase: Safety & Operational Protocols',
    effectiveTrainerId: 'inst-tanvir',
    effectiveTrainerName: 'Tanvir Hossain',
    effectiveTrainerEmail: 'tanvir.hossain@brac.net',
    effectiveTrainerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    trainerOverridden: false,
    customSessionDate: '28/03/2026',
    customSessionTime: '09:00 AM',
    embeddedBy: 'Plan Academic Lead',
    embeddedAt: '15/01/2026 11:30:00'
  },
  {
    embeddingId: 'embed-002',
    offlineTrainingId: 'off-001',
    offlineTrainingVersion: 2,
    hostType: 'phase',
    hostId: 'phase-02',
    hostTitle: 'Regional Field Preparedness Phase',
    effectiveTrainerId: 'inst-farhana',
    effectiveTrainerName: 'Farhana Ahmed',
    effectiveTrainerEmail: 'farhana.ahmed@brac.net',
    effectiveTrainerAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    trainerOverridden: true,
    customSessionDate: '30/03/2026',
    customSessionTime: '10:00 AM',
    embeddedBy: 'Regional Phaser Lead',
    embeddedAt: '20/01/2026 14:00:00'
  }
];

export const INITIAL_OFFLINE_TRAINEE_RESULTS: OfflineTraineeResult[] = [
  {
    traineeId: 'usr-101',
    traineeName: 'Shakil Ahmed',
    traineeEmail: 'shakil.ahmed@brac.net',
    traineeAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    embeddingId: 'embed-001',
    offlineTrainingId: 'off-001',
    batchId: 'batch-1',
    batchName: 'Batch 1 — Dhaka North Field Officers',
    manualMarks: [
      {
        assessmentRef: 'repo-item-03',
        mark: 88,
        maxMark: 100,
        remark: 'Excellent chest compression tempo and accurate AED paddle placement.',
        enteredBy: 'Tanvir Hossain',
        enteredAt: '28/03/2026 14:00:00'
      }
    ],
    attendance: {
      status: 'present',
      markedBy: 'Tanvir Hossain',
      markedAt: '28/03/2026 09:05:00'
    },
    onlineAssessmentPassed: true,
    onlineScore: 92,
    overallScore: 88,
    completed: true,
    passed: true,
    updatedAt: '28/03/2026 14:30:00'
  },
  {
    traineeId: 'usr-102',
    traineeName: 'Rashedul Karim',
    traineeEmail: 'rashedul.karim@brac.net',
    traineeAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
    embeddingId: 'embed-001',
    offlineTrainingId: 'off-001',
    batchId: 'batch-1',
    batchName: 'Batch 1 — Dhaka North Field Officers',
    manualMarks: [
      {
        assessmentRef: 'repo-item-03',
        mark: 78,
        maxMark: 100,
        remark: 'Satisfactory bandage wrapping; passed triage scenario.',
        enteredBy: 'Tanvir Hossain',
        enteredAt: '28/03/2026 14:15:00'
      }
    ],
    attendance: {
      status: 'present',
      markedBy: 'Tanvir Hossain',
      markedAt: '28/03/2026 09:10:00'
    },
    onlineAssessmentPassed: true,
    onlineScore: 80,
    overallScore: 78,
    completed: true,
    passed: true,
    updatedAt: '28/03/2026 14:30:00'
  },
  {
    traineeId: 'usr-103',
    traineeName: 'Mahmuda Akter',
    traineeEmail: 'mahmuda.akter@brac.net',
    traineeAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    embeddingId: 'embed-001',
    offlineTrainingId: 'off-001',
    batchId: 'batch-1',
    batchName: 'Batch 1 — Dhaka North Field Officers',
    manualMarks: [
      {
        assessmentRef: 'repo-item-03',
        mark: 95,
        maxMark: 100,
        remark: 'Flawless execution of emergency airway stabilization.',
        enteredBy: 'Tanvir Hossain',
        enteredAt: '28/03/2026 14:20:00'
      }
    ],
    attendance: {
      status: 'present',
      markedBy: 'Tanvir Hossain',
      markedAt: '28/03/2026 09:00:00'
    },
    onlineAssessmentPassed: true,
    onlineScore: 98,
    overallScore: 95,
    completed: true,
    passed: true,
    updatedAt: '28/03/2026 14:30:00'
  },
  {
    traineeId: 'usr-104',
    traineeName: 'Kamrul Hassan',
    traineeEmail: 'kamrul.hassan@brac.net',
    traineeAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    embeddingId: 'embed-001',
    offlineTrainingId: 'off-001',
    batchId: 'batch-2',
    batchName: 'Batch 2 — Chattogram Coastal Rapid Unit',
    manualMarks: [],
    attendance: {
      status: 'absent',
      markedBy: 'Farhana Ahmed',
      markedAt: '28/03/2026 09:30:00',
      remarks: 'Excused medical absence'
    },
    onlineAssessmentPassed: false,
    completed: false,
    passed: false,
    updatedAt: '28/03/2026 14:30:00'
  },
  {
    traineeId: 'usr-101',
    traineeName: 'Shakil Ahmed',
    traineeEmail: 'shakil.ahmed@brac.net',
    traineeAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    embeddingId: 'embed-off-002',
    offlineTrainingId: 'off-002',
    batchId: 'batch-201',
    batchName: 'Senior Engineering & POS Cohort',
    manualMarks: [],
    attendance: {
      status: 'present',
      markedBy: 'System',
      markedAt: '05/04/2026 10:00:00'
    },
    onlineAssessmentPassed: true,
    onlineScore: 85,
    overallScore: 85,
    completed: true,
    passed: true,
    updatedAt: '05/04/2026 14:00:00'
  },
  {
    traineeId: 'usr-102',
    traineeName: 'Rashedul Karim',
    traineeEmail: 'rashedul.karim@brac.net',
    traineeAvatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
    embeddingId: 'embed-off-002',
    offlineTrainingId: 'off-002',
    batchId: 'batch-201',
    batchName: 'Senior Engineering & POS Cohort',
    manualMarks: [],
    attendance: {
      status: 'present',
      markedBy: 'System',
      markedAt: '05/04/2026 10:00:00'
    },
    onlineAssessmentPassed: false,
    onlineScore: 65,
    overallScore: 65,
    completed: false,
    passed: false,
    updatedAt: '05/04/2026 14:00:00'
  }
];

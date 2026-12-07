import { UserRole } from './lms.model';

export type ContentFamily = 'Learning' | 'Assessment';

export type ContentKind =
  | 'audio'
  | 'video'
  | 'reading'
  | 'embedded_link'
  | 'assessment'
  | 'question_bank';

export type AssessmentMarkingMethod = 'system' | 'manual';
export type ManualAssessmentLocation = 'within_system' | 'outside_system';

export type QuestionBankQuestionType =
  | 'Single choice'
  | 'Multiple choice'
  | 'Fill in the blank';

export interface QuestionBankOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface QuestionBankQuestion {
  id: string;
  text: string;
  type: QuestionBankQuestionType;
  options: QuestionBankOption[];
  acceptedAnswers?: string[];
  correctAnswerText?: string;
  marks: number;
  difficulty: V3AssessmentDifficulty;
}

export interface QuestionBankConfig {
  questions: QuestionBankQuestion[];
  sourceMode?: 'single' | 'bulk' | 'mixed';
}

export function isOutsideSystemPaperAssessment(item: RepositoryItem | null | undefined): boolean {
  if (!item || item.family !== 'Assessment') return false;
  const cfg = item.contentConfig as QuestionSetConfig | undefined;
  return cfg?.markingMethod === 'manual' && cfg?.manualLocation === 'outside_system';
}

export interface ContentKindDefinition {
  kind: ContentKind;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  family: ContentFamily;
  defaultType: ContentType;
  allowedTypes: ContentType[];
  accept?: string;
  allowedExtensions?: string[];
  allowedFormatsLabel?: string;
  maxBytes?: number;
  maxSizeLabel?: string;
  largeFileWarningBytes?: number;
  largeFileWarningLabel?: string;
}

export type LearningContentType =
  | 'Video'
  | 'Audio'
  | 'PDF / Document'
  | 'Slides / Presentation'
  | 'Reading'
  | 'Recorded Class'
  | 'Book / E-book'
  | 'External Link';

export type AssessmentContentType =
  | 'Quiz'
  | 'Exam'
  | 'Assignment'
  | 'Pre-Test'
  | 'Post-Test'
  | 'Survey'
  | 'Question Bank / Question Set';

export type ContentType = LearningContentType | AssessmentContentType;

export type V3AssessmentDifficulty = 'Beginner' | 'Advanced' | 'Expert';
export type V3RandomizationMode = 'None' | 'Shuffle' | 'By difficulty';

export interface V3DifficultyRules {
  beginnerDrawCount: number;
  advancedDrawCount: number;
  expertDrawCount: number;
  beginnerPoints: number;
  advancedPoints: number;
  expertPoints: number;
}

/**
 * Assessment types that carry points / a pass mark and are therefore eligible
 * for the Plan's Pre-Test and Post-Test pickers (§5.2).
 * Survey is deliberately excluded because it is unscored.
 */
export const SCORED_ASSESSMENT_TYPES: AssessmentContentType[] = [
  'Quiz',
  'Exam',
  'Assignment',
  'Pre-Test',
  'Post-Test'
];

/** Assessment type used by the Plan's Survey picker (§5.2). */
export const SURVEY_ASSESSMENT_TYPE: AssessmentContentType = 'Survey';

export function isScoredAssessmentType(type: ContentType | string | null | undefined): boolean {
  return !!type && (SCORED_ASSESSMENT_TYPES as string[]).includes(type);
}

export function isSurveyAssessmentType(type: ContentType | string | null | undefined): boolean {
  return type === SURVEY_ASSESSMENT_TYPE;
}

/** Derived grading label shown for assessments across the app (§2.4). */
export type AssessmentGradingLabel = 'Auto' | 'Needs manual grading';

export type SharingMode = 'Private' | 'Organization-wide' | 'Custom Share';

export type ContentStatus = 'Draft' | 'Scheduled' | 'Active' | 'Inactive' | 'Expired';

export interface VideoContentConfig {
  source: 'upload' | 'embed';
  videoUrl?: string;
  fileName?: string;
  fileSize?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  durationMinutes?: number;
  downloadable?: boolean;
}

export interface AudioContentConfig {
  audioUrl?: string;
  fileName?: string;
  fileSize?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  durationMinutes?: number;
  downloadable?: boolean;
}

export interface DocumentContentConfig {
  fileCategory: 'PDF' | 'DOC' | 'DOCX' | 'XLS' | 'XLSX' | 'PPT' | 'PPTX' | 'TXT' | 'EPUB';
  fileName?: string;
  fileSize?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  fileUrl?: string;
  downloadable?: boolean;
}

export interface SlidesContentConfig {
  format: '.ppt' | '.pptx' | '.odp';
  slideCount: number;
  fileName?: string;
  fileSize?: string;
  fileSizeBytes?: number;
  fileUrl?: string;
  downloadable?: boolean;
}

export interface ReadingContentConfig {
  contentHtml?: string;
  wordCount?: number;
  estimatedReadMinutes?: number;
  fileName?: string;
  fileSize?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  fileUrl?: string;
  downloadable?: boolean;
}

export interface RecordedClassContentConfig {
  deliverySource: 'upload' | 'platform_link';
  platform?: 'Zoom' | 'MS Teams' | 'Google Meet' | 'WebRTC' | 'Platform CDN';
  sessionUrl?: string;
  sessionDate: string; // DD/MM/YYYY
  durationMinutes: number;
  instructorName?: string;
  fileName?: string;
  fileSize?: string;
  downloadable?: boolean;
}

export interface BookContentConfig {
  format: 'PDF' | 'EPUB';
  isbn?: string;
  edition?: string;
  pageCount?: number;
  fileName?: string;
  fileSize?: string;
  fileUrl?: string;
  downloadable?: boolean;
}

export interface ExternalLinkContentConfig {
  url: string;
  platformTag?: string;
  openMode: 'new_tab' | 'embed';
  verificationStatus: 'verified' | 'unverified';
}

export interface QuestionSetConfig {
  assessmentId: string;
  assessmentTitle: string;
  assessmentCode?: string;
  questionCount: number;
  scoringMode: 'scored' | 'unscored';
  markingMethod?: AssessmentMarkingMethod;
  manualLocation?: ManualAssessmentLocation;
  allowPrintPaper?: boolean;
  includeAnswerSheetOnPrint?: boolean;
  passMarkPercent?: number;
  totalMarks?: number;
  randomization?: V3RandomizationMode;
  difficultyRules?: V3DifficultyRules;
  traineeInstructions?: string;
  categoryTags?: string[];
  attemptsAllowed?: number;
  timeLimitMinutes?: number;
  questionsSnapshot?: Array<{
    questionId: string;
    text: string;
    type: string;
    points: number;
    difficulty?: V3AssessmentDifficulty;
    options?: Array<{ optionId: string; text: string; correct?: boolean }>;
    acceptedBlankAnswers?: string[];
  }>;
}

export type ContentPayloadConfig =
  | VideoContentConfig
  | AudioContentConfig
  | DocumentContentConfig
  | SlidesContentConfig
  | ReadingContentConfig
  | RecordedClassContentConfig
  | BookContentConfig
  | ExternalLinkContentConfig
  | QuestionSetConfig
  | QuestionBankConfig;

export interface RepositoryItemReference {
  id: string;
  name: string;
  type: 'Plan' | 'Phase' | 'Course';
  lmsName?: string;
}

export interface RepositoryItem {
  id: string;
  title: string; // Max 199 characters (English)
  titleBangla?: string; // Max 199 characters (Bangla)
  contentKind?: ContentKind;
  family: ContentFamily;
  type: ContentType;
  authorIds: string[];
  authorNames: string[];
  publishDate: string; // DD/MM/YYYY
  expiryDate: string | null; // DD/MM/YYYY or null if no expiry
  hasNoExpiry: boolean;
  description?: string;
  thumbnailUrl?: string;
  altText?: string; // Deprecated per CR-02 (kept optional only for legacy compatibility)
  owningLmsId: string;
  owningLmsName: string;
  owningOrganizationId: string;
  sharingMode: SharingMode;
  sharedWithLmsIds?: string[]; // Specific LMS ids for Custom Share
  status: ContentStatus;
  createdAt: string; // DD/MM/YYYY
  updatedAt: string; // DD/MM/YYYY
  createdBy: string;
  contentConfig: ContentPayloadConfig;
  referencedInPlansCount: number;
  referencedInCoursesCount: number;
  referencedEntities?: RepositoryItemReference[];
}

export const CONTENT_KIND_DEFINITIONS: ContentKindDefinition[] = [
  {
    kind: 'audio',
    label: 'Audio',
    shortLabel: 'Audio',
    icon: 'graphic_eq',
    description: 'Upload audio lecture, podcast, or field briefing',
    family: 'Learning',
    defaultType: 'Audio',
    allowedTypes: ['Audio'],
    accept: '.mp3,.wav,.aac,.m4a,.ogg',
    allowedExtensions: ['mp3', 'wav', 'aac', 'm4a', 'ogg'],
    allowedFormatsLabel: 'MP3, WAV, AAC, M4A, OGG',
    maxBytes: 100 * 1024 * 1024,
    maxSizeLabel: '100 MB',
    largeFileWarningBytes: 25 * 1024 * 1024,
    largeFileWarningLabel: '25 MB'
  },
  {
    kind: 'video',
    label: 'Video',
    shortLabel: 'Video',
    icon: 'smart_display',
    description: 'Upload video lesson or recorded session file',
    family: 'Learning',
    defaultType: 'Video',
    allowedTypes: ['Video', 'Recorded Class'],
    accept: '.mp4,.webm,.mov,.m4v',
    allowedExtensions: ['mp4', 'webm', 'mov', 'm4v'],
    allowedFormatsLabel: 'MP4, WebM, MOV',
    maxBytes: 250 * 1024 * 1024,
    maxSizeLabel: '250 MB',
    largeFileWarningBytes: 100 * 1024 * 1024,
    largeFileWarningLabel: '100 MB'
  },
  {
    kind: 'reading',
    label: 'Reading content',
    shortLabel: 'Reading',
    icon: 'article',
    description: 'Upload PDF, document, slide deck, or e-book',
    family: 'Learning',
    defaultType: 'PDF / Document',
    allowedTypes: ['PDF / Document', 'Reading', 'Slides / Presentation', 'Book / E-book'],
    accept: '.pdf,.doc,.docx,.ppt,.pptx,.odp,.txt,.epub',
    allowedExtensions: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'odp', 'txt', 'epub'],
    allowedFormatsLabel: 'PDF, DOC, DOCX, PPT, PPTX, ODP, TXT, EPUB',
    maxBytes: 50 * 1024 * 1024,
    maxSizeLabel: '50 MB',
    largeFileWarningBytes: 20 * 1024 * 1024,
    largeFileWarningLabel: '20 MB'
  },
  {
    kind: 'embedded_link',
    label: 'Embedded link',
    shortLabel: 'Embedded link',
    icon: 'link',
    description: 'Attach a validated external web URL or embedded resource',
    family: 'Learning',
    defaultType: 'External Link',
    allowedTypes: ['External Link']
  },
  {
    kind: 'assessment',
    label: 'Assessment',
    shortLabel: 'Assessment',
    icon: 'quiz',
    description: 'System-marked or manually marked assessment (in-system or printable paper)',
    family: 'Assessment',
    defaultType: 'Quiz',
    allowedTypes: ['Quiz', 'Exam', 'Assignment', 'Pre-Test', 'Post-Test', 'Survey']
  },
  {
    kind: 'question_bank',
    label: 'Question Bank',
    shortLabel: 'Question Bank',
    icon: 'library_books',
    description: 'Author reusable questions via single entry or bulk CSV upload',
    family: 'Assessment',
    defaultType: 'Question Bank / Question Set',
    allowedTypes: ['Question Bank / Question Set']
  }
];

export function getContentKindDefinition(kind: ContentKind): ContentKindDefinition {
  return CONTENT_KIND_DEFINITIONS.find(d => d.kind === kind) || CONTENT_KIND_DEFINITIONS[2];
}

export function getContentKindForItem(item: Pick<RepositoryItem, 'contentKind' | 'family' | 'type'>): ContentKind {
  if (item.contentKind) return item.contentKind;
  if (item.type === 'Question Bank / Question Set') return 'question_bank';
  if (item.family === 'Assessment') return 'assessment';
  if (item.type === 'Audio') return 'audio';
  if (item.type === 'Video' || item.type === 'Recorded Class') return 'video';
  if (item.type === 'External Link') return 'embedded_link';
  return 'reading';
}

export function isValidContentKind(value: string | null | undefined): value is ContentKind {
  return !!value && CONTENT_KIND_DEFINITIONS.some(d => d.kind === value);
}

export const AUTHORITATIVE_LEARNING_CONTENT_TYPES: { type: LearningContentType; icon: string; description: string; formats: string }[] = [
  {
    type: 'Video',
    icon: 'smart_display',
    description: 'Upload video file (MP4, WebM) or embed streaming URL from YouTube or Vimeo',
    formats: 'MP4, WebM, YouTube URL'
  },
  {
    type: 'Audio',
    icon: 'volume_up',
    description: 'Upload audio masterclass, field podcast, or voice lecture',
    formats: 'MP3, WAV, AAC, M4A'
  },
  {
    type: 'PDF / Document',
    icon: 'description',
    description: 'Manuals, research reports, guides, spreadsheets across 7 standard office formats',
    formats: 'PDF, DOC, DOCX, XLS, XLSX, PPT, TXT'
  },
  {
    type: 'Slides / Presentation',
    icon: 'slideshow',
    description: 'Pitch decks, visual lesson slides, and structured lecture presentations',
    formats: '.ppt, .pptx, .odp'
  },
  {
    type: 'Reading',
    icon: 'article',
    description: 'Author interactive articles and rich-text manuals directly in the studio editor',
    formats: 'In-app Rich Text & Embedded Media'
  },
  {
    type: 'Recorded Class',
    icon: 'videocam',
    description: 'Recorded live virtual sessions, webinars, and classroom recordings with session metadata',
    formats: 'Session Video or Platform Link (Zoom, Teams, Meet)'
  },
  {
    type: 'Book / E-book',
    icon: 'menu_book',
    description: 'Complete e-books, training textbooks, and digital reference publications',
    formats: 'PDF, EPUB'
  },
  {
    type: 'External Link',
    icon: 'open_in_new',
    description: 'Curated references to externally hosted resources, tools, and regulatory guidelines',
    formats: 'Secured HTTPS URL with metadata'
  }
];

export const AUTHORITATIVE_ASSESSMENT_CONTENT_TYPES: { type: AssessmentContentType; icon: string; description: string; formats: string }[] = [
  {
    type: 'Quiz',
    icon: 'quiz',
    description: 'Knowledge check or topic quiz (MCQ, Fill in blank, True/False)',
    formats: 'Auto / Manual Scored'
  },
  {
    type: 'Exam',
    icon: 'assignment_turned_in',
    description: 'Formal exam with passing mark, time limit & attempt rules',
    formats: 'Auto / Manual Scored'
  },
  {
    type: 'Assignment',
    icon: 'assignment',
    description: 'Practical assignment submission or open-ended essay',
    formats: 'Needs manual grading'
  },
  {
    type: 'Pre-Test',
    icon: 'fact_check',
    description: 'Baseline diagnostic pre-test for curriculum plans',
    formats: 'Scored Assessment'
  },
  {
    type: 'Post-Test',
    icon: 'verified',
    description: 'Final evaluation post-test for curriculum plans',
    formats: 'Scored Assessment'
  },
  {
    type: 'Survey',
    icon: 'ballot',
    description: 'Unscored feedback survey or learner experience form',
    formats: 'Unscored Questions'
  }
];

export const ALL_CONTENT_TYPES: ContentType[] = [
  'Video',
  'Audio',
  'PDF / Document',
  'Slides / Presentation',
  'Reading',
  'Recorded Class',
  'Book / E-book',
  'External Link',
  'Quiz',
  'Exam',
  'Assignment',
  'Pre-Test',
  'Post-Test',
  'Survey',
  'Question Bank / Question Set'
];

/**
 * Parses DD/MM/YYYY into a standard Date object
 */
export function parseDateString(dateStr: string | null | undefined): Date | null {
  if (!dateStr || dateStr === 'No Expiry') return null;
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
  return new Date(year, month, day);
}

/**
 * Formats a Date object to DD/MM/YYYY
 */
export function formatDateToDDMMYYYY(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Determines whether a repository item is available to learners
 * Only Active items are available to learners everywhere.
 */
export function isLearnerAvailable(status: ContentStatus): boolean {
  return status === 'Active';
}

/**
 * Helper to compute status transition based on publish date, expiry date, and current status.
 */
export function evaluateAutomaticStatus(
  currentStatus: ContentStatus,
  publishDate: string,
  expiryDate: string | null,
  hasNoExpiry: boolean,
  now = new Date()
): ContentStatus {
  if (currentStatus === 'Draft') return 'Draft';
  if (currentStatus === 'Inactive') return 'Inactive';

  // Compare dates (normalized to midnight)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const pub = parseDateString(publishDate);
  const exp = hasNoExpiry ? null : parseDateString(expiryDate);

  if (exp && today.getTime() > exp.getTime()) {
    return 'Expired';
  }

  if (pub && pub.getTime() > today.getTime()) {
    return 'Scheduled';
  }

  return 'Active';
}

/**
 * §3.3 Actions by status and ownership
 * Non-owner LMS can ONLY perform 'View'.
 * Owner actions are strictly gated by status.
 */
export type RepositoryActionType =
  | 'view'
  | 'continueEditing'
  | 'editSharing'
  | 'updateExpiry'
  | 'activate'
  | 'deactivate';

export function isRepositoryActionAllowed(
  action: RepositoryActionType,
  status: ContentStatus,
  isOwner: boolean
): boolean {
  if (action === 'view') return true;
  if (!isOwner) return false;

  switch (status) {
    case 'Draft':
      return action === 'continueEditing';
    case 'Scheduled':
      return action === 'editSharing' || action === 'updateExpiry';
    case 'Active':
      return action === 'editSharing' || action === 'updateExpiry' || action === 'deactivate';
    case 'Inactive':
      return action === 'activate' || action === 'editSharing';
    case 'Expired':
      return false;
    default:
      return false;
  }
}

/**
 * Checks whether an item is accessible in a consumer LMS workspace (Discovery)
 * §2.5 / §7 sharing gates:
 * 1. Owner LMS always sees own items (Draft through Expired).
 * 2. Shared-in items require:
 *    - Same organization
 *    - Not Draft
 *    - Org master sharing switch enabled (repositorySharingEnabled !== false)
 *    - Owner LMS sharing enabled and Contribute !== false
 *    - Consumer LMS sharing enabled and Discover !== false
 *    - Item-level sharing: Organization-wide OR (Custom Share and consumer LMS in sharedWithLmsIds)
 */
export interface SharingGateContext {
  consumerLmsId: string;
  consumerOrgId: string;
  isOrgSharingEnabled: (orgId: string) => boolean;
  getLmsSharingState: (lmsId: string) => { enabled: boolean; contribute: boolean; discover: boolean };
}

export function isItemDiscoverableByLms(
  item: RepositoryItem,
  context: SharingGateContext
): boolean {
  // Owner LMS always sees its own items
  if (item.owningLmsId === context.consumerLmsId) {
    return true;
  }

  // Cross-LMS sharing: must be same organization and not Draft
  if (item.owningOrganizationId !== context.consumerOrgId || item.status === 'Draft') {
    return false;
  }

  // Master Org switch
  if (!context.isOrgSharingEnabled(item.owningOrganizationId)) {
    return false;
  }

  // Owner LMS contribute gate
  const ownerState = context.getLmsSharingState(item.owningLmsId);
  if (!ownerState.enabled || !ownerState.contribute) {
    return false;
  }

  // Consumer LMS discover gate
  const consumerState = context.getLmsSharingState(context.consumerLmsId);
  if (!consumerState.enabled || !consumerState.discover) {
    return false;
  }

  // Item-level sharing mode
  if (item.sharingMode === 'Organization-wide') {
    return true;
  }
  if (item.sharingMode === 'Custom Share') {
    return !!item.sharedWithLmsIds && item.sharedWithLmsIds.includes(context.consumerLmsId);
  }

  return false;
}

/**
 * Checks whether an existing reference (Course / Plan) is active and usable by learners (§4)
 * A referenced item stays usable as long as status === 'Active'.
 * Narrowing sharing only stops new attachment/discovery, but existing references keep working.
 */
export function isExistingReferenceActive(item: RepositoryItem | null | undefined): boolean {
  return !!item && item.status === 'Active';
}

/**
 * Initial mock repository seed data
 */
export const INITIAL_REPOSITORY_ITEMS: RepositoryItem[] = [
  {
    id: 'repo-item-01',
    title: 'BRAC Microfinance Operations & Village Banking Field Handbook',
    titleBangla: 'ব্র্যাক ক্ষুদ্রঋণ পরিচালনা ও পল্লী সংগঠন ফিল্ড নির্দেশিকা',
    family: 'Learning',
    type: 'PDF / Document',
    authorIds: ['usr-brac-auth-1'],
    authorNames: ['Tanvir Hossain', 'Farhana Ahmed'],
    publishDate: '15/01/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Standard operating handbook detailing Village Organization formation, credit appraisal, passbook balancing, and zero-coercion collection standards.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=400&q=80',
    altText: 'Village Banking Handbook Cover Illustration',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '10/01/2026',
    updatedAt: '15/01/2026',
    createdBy: 'Tanvir Hossain',
    contentConfig: {
      fileCategory: 'PDF',
      fileName: 'BRAC_Village_Banking_Field_Handbook_2026.pdf',
      fileSize: '4.8 MB',
      fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
    },
    referencedInPlansCount: 2,
    referencedInCoursesCount: 3,
    referencedEntities: [
      { id: 'plan-brac-01', name: '2026 Microfinance Branch Transformation Plan', type: 'Plan' },
      { id: 'course-brac-101', name: 'BRAC Microfinance Operations & Client Protection Principles', type: 'Course' }
    ]
  },
  {
    id: 'repo-item-02',
    title: 'Biometric Tablet POS KYC Troubleshooting Video Guide',
    titleBangla: 'বায়োমেট্রিক ট্যাবলেট পিওএস কেওয়াইসি সমাধান ভিডিও গাইড',
    family: 'Learning',
    type: 'Video',
    authorIds: ['usr-brac-auth-1'],
    authorNames: ['Tanvir Hossain'],
    publishDate: '20/01/2026',
    expiryDate: '31/12/2026',
    hasNoExpiry: false,
    description: 'High-definition video walkthrough demonstrating offline buffer syncing, fingerprint reader calibration, and supervisor override during connectivity drops.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=400&q=80',
    altText: 'Tablet POS demonstration screenshot',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Custom Share',
    sharedWithLmsIds: ['LMS-1972-02', 'LMS-1972-03'],
    status: 'Active',
    createdAt: '18/01/2026',
    updatedAt: '20/01/2026',
    createdBy: 'Tanvir Hossain',
    contentConfig: {
      source: 'upload',
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
      fileName: 'Biometric_Tablet_POS_KYC_Troubleshooting.mp4',
      fileSize: '48.5 MB',
      durationMinutes: 14
    },
    referencedInPlansCount: 1,
    referencedInCoursesCount: 1,
    referencedEntities: [
      { id: 'plan-brac-01', name: '2026 Microfinance Branch Transformation Plan', type: 'Plan' }
    ]
  },
  {
    id: 'repo-item-03',
    title: 'Smart Campaign Client Protection Core Ethics & Standards Exam',
    titleBangla: 'স্মার্ট ক্যাম্পেইন গ্রাহক সুরক্ষা নীতি ও মান মূল্যায়ন প্রশ্নব্যাংক',
    family: 'Assessment',
    type: 'Exam',
    authorIds: ['usr-brac-auth-2'],
    authorNames: ['Farhana Ahmed'],
    publishDate: '01/02/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Certified 12-question randomized assessment bank assessing consumer rights, non-harassment collections, and grievance reporting.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '28/01/2026',
    updatedAt: '01/02/2026',
    createdBy: 'Farhana Ahmed',
    contentConfig: {
      assessmentId: 'asm-brac-01',
      assessmentTitle: 'Microfinance Field Ethics, Client Protection & POS Operations Final Exam',
      assessmentCode: 'EXAM-SEC-2026',
      questionCount: 12,
      scoringMode: 'scored',
      passMarkPercent: 80,
      totalMarks: 50
    },
    referencedInPlansCount: 2,
    referencedInCoursesCount: 2,
    referencedEntities: [
      { id: 'plan-brac-01', name: '2026 Microfinance Branch Transformation Plan', type: 'Plan' },
      { id: 'course-brac-101', name: 'BRAC Microfinance Operations & Client Protection Principles', type: 'Course' }
    ]
  },
  {
    id: 'repo-item-04',
    title: 'Early Childhood Play Facilitation Audio Masterclass',
    titleBangla: 'প্রাক-প্রাথমিক খেলাধুলাভিত্তিক শিখন অডিও মাস্টারক্লাস',
    family: 'Learning',
    type: 'Audio',
    authorIds: ['usr-brac-auth-3'],
    authorNames: ['Nusrat Jahan'],
    publishDate: '10/02/2026',
    expiryDate: '15/12/2026',
    hasNoExpiry: false,
    description: 'Audio podcast series covering emotional attunement, neuro-divergent toddler encouragement, and storytelling techniques in community play labs.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=400&q=80',
    altText: 'Early Childhood Learning Audio Banner',
    owningLmsId: 'LMS-1972-03',
    owningLmsName: 'Play Labs Early Childhood Portal',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '05/02/2026',
    updatedAt: '10/02/2026',
    createdBy: 'Nusrat Jahan',
    contentConfig: {
      audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
      fileName: 'Early_Play_Facilitation_Masterclass_Ep1.mp3',
      fileSize: '18.4 MB',
      durationMinutes: 22
    },
    referencedInPlansCount: 1,
    referencedInCoursesCount: 1,
    referencedEntities: [
      { id: 'plan-brac-02', name: 'Community Child Educators Training', type: 'Plan' }
    ]
  },
  {
    id: 'repo-item-05',
    title: 'Multidimensional Poverty Scorecard & Household Audit Framework',
    titleBangla: 'বহুমাত্রিক দারিদ্র্য স্কোরকার্ড ও পারিবারিক যাচাই রূপরেখা',
    family: 'Learning',
    type: 'Slides / Presentation',
    authorIds: ['usr-brac-auth-4'],
    authorNames: ['Dr. Imran Matin'],
    publishDate: '01/03/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: '45-slide structured visual lecture detailing asset grants, health nutrition stipends, and coaching visits for the ultra-poor graduation methodology.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=400&q=80',
    altText: 'Poverty Graduation Slide Deck Cover',
    owningLmsId: 'LMS-1972-02',
    owningLmsName: 'Ultra-Poor Graduation Portal',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '25/02/2026',
    updatedAt: '01/03/2026',
    createdBy: 'Dr. Imran Matin',
    contentConfig: {
      format: '.pptx',
      slideCount: 45,
      fileName: 'UPG_Household_Poverty_Scorecard_2026.pptx',
      fileSize: '12.6 MB',
      fileUrl: '#'
    },
    referencedInPlansCount: 1,
    referencedInCoursesCount: 1,
    referencedEntities: [
      { id: 'plan-brac-01', name: '2026 Microfinance Branch Transformation Plan', type: 'Plan' }
    ]
  },
  {
    id: 'repo-item-06',
    title: 'Coastal Cyclone Evacuation Protocol & Early Warning Reading Manual',
    titleBangla: 'উপকূলীয় ঘূর্ণিঝড় আশ্রয় ও আগাম সতর্কবার্তা পাঠ নির্দেশিকা',
    family: 'Learning',
    type: 'Reading',
    authorIds: ['usr-brac-auth-5'],
    authorNames: ['Shakil Anwar'],
    publishDate: '15/03/2026',
    expiryDate: '15/03/2027',
    hasNoExpiry: false,
    description: 'Essential interactive guide with emergency response matrices, radio signal flags, and vulnerable family shelter prioritization.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=400&q=80',
    altText: 'Cyclone shelter preparedness article',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Private',
    status: 'Active',
    createdAt: '10/03/2026',
    updatedAt: '15/03/2026',
    createdBy: 'Shakil Anwar',
    contentConfig: {
      contentHtml: `
        <h3>Coastal Cyclone Evacuation & Early Warning Protocol (2026)</h3>
        <p>This protocol provides branch managers, Village Organization leaders, and community mobilizers with mandatory standard actions when Signal 4 or higher is hoisted by meteorological departments.</p>
        <h4>Core Directives:</h4>
        <ul>
          <li><strong>Pre-warning Stage (Signal 4):</strong> Secure cash in waterproof vaults, activate emergency cellular backup phones.</li>
          <li><strong>Alert Stage (Signal 6-7):</strong> Pause loan collections, mobilize pregnant women and elderly residents towards designated cyclone centers.</li>
          <li><strong>Evacuation Stage (Signal 8-10):</strong> Total evacuation to reinforced shelters with emergency dry food rations.</li>
        </ul>
      `,
      wordCount: 1250,
      estimatedReadMinutes: 8
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  },
  {
    id: 'repo-item-07',
    title: 'Digital Wallets & QR Payment Integration Live Session Recording',
    titleBangla: 'ডিজিটাল ওয়ালেট ও কিউআর পেমেন্ট একীভূতকরণ লাইভ রেকর্ডিং',
    family: 'Learning',
    type: 'Recorded Class',
    authorIds: ['usr-brac-auth-1'],
    authorNames: ['Tanvir Hossain'],
    publishDate: '28/03/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Recording of the 90-minute live demonstration on bKash/Nagad automated repayment ledger posting and merchant QR integration.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=400&q=80',
    altText: 'Digital Payment Class Recording',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Custom Share',
    sharedWithLmsIds: ['LMS-1972-02'],
    status: 'Active',
    createdAt: '22/03/2026',
    updatedAt: '28/03/2026',
    createdBy: 'Tanvir Hossain',
    contentConfig: {
      deliverySource: 'platform_link',
      platform: 'Zoom',
      sessionUrl: 'https://zoom.us/rec/play/sample-session-brac',
      sessionDate: '28/03/2026',
      durationMinutes: 85,
      instructorName: 'Tanvir Hossain'
    },
    referencedInPlansCount: 1,
    referencedInCoursesCount: 1,
    referencedEntities: [
      { id: 'plan-brac-01', name: '2026 Microfinance Branch Transformation Plan', type: 'Plan' }
    ]
  },
  {
    id: 'repo-item-08',
    title: 'Field Microfinance Accounting & Statutory Compliance E-Book',
    titleBangla: 'ফিল্ড ক্ষুদ্রঋণ হিসাববিজ্ঞান ও বিধিবদ্ধ কমপ্লায়েন্স ই-বুক',
    family: 'Learning',
    type: 'Book / E-book',
    authorIds: ['usr-brac-auth-2'],
    authorNames: ['Farhana Ahmed'],
    publishDate: '01/04/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Comprehensive 240-page digital reference textbook outlining accounting standards, general ledger reconciliations, and external audit readiness.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=400&q=80',
    altText: 'Field Accounting Textbook Cover',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '25/03/2026',
    updatedAt: '01/04/2026',
    createdBy: 'Farhana Ahmed',
    contentConfig: {
      format: 'EPUB',
      isbn: '978-984-34-5892-1',
      edition: '4th Edition (2026)',
      pageCount: 240,
      fileName: 'Field_Microfinance_Accounting_Manual.epub',
      fileSize: '8.2 MB',
      fileUrl: '#'
    },
    referencedInPlansCount: 1,
    referencedInCoursesCount: 1,
    referencedEntities: [
      { id: 'course-brac-101', name: 'BRAC Microfinance Operations & Client Protection Principles', type: 'Course' }
    ]
  },
  {
    id: 'repo-item-09',
    title: 'Bangladesh Bank Regulatory FinTech Sandbox Portal Reference',
    titleBangla: 'বাংলাদেশ ব্যাংক রেগুলেটরি ফিনটেক স্যান্ডবক্স নির্দেশিকা লিঙ্ক',
    family: 'Learning',
    type: 'External Link',
    authorIds: ['usr-brac-auth-1'],
    authorNames: ['Tanvir Hossain'],
    publishDate: '10/04/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Official regulator portal link providing updated electronic KYC circulars, micro-merchant licensing parameters, and regulatory APIs.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '08/04/2026',
    updatedAt: '10/04/2026',
    createdBy: 'Tanvir Hossain',
    contentConfig: {
      url: 'https://www.bb.org.bd/en/index.php/financialactivity/fintech',
      platformTag: 'Central Bank Official Portal',
      openMode: 'new_tab',
      verificationStatus: 'verified'
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 1,
    referencedEntities: [
      { id: 'course-brac-101', name: 'BRAC Microfinance Operations & Client Protection Principles', type: 'Course' }
    ]
  },
  {
    id: 'repo-item-10',
    title: 'Q3 Agricultural Climate Weather Index Insurance Module',
    titleBangla: 'কিউ৩ কৃষি আবহাওয়া সূচক বীমা মডিউল',
    family: 'Learning',
    type: 'PDF / Document',
    authorIds: ['usr-brac-auth-5'],
    authorNames: ['Shakil Anwar'],
    publishDate: '15/11/2026', // Future date -> Scheduled status!
    expiryDate: '15/11/2027',
    hasNoExpiry: false,
    description: 'Satellite rainfall measurement indices and automated micro-payout thresholds for monsoon flash-flood vulnerable farmers.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=400&q=80',
    altText: 'Weather Index Insurance document thumbnail',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Scheduled',
    createdAt: '02/10/2026',
    updatedAt: '02/10/2026',
    createdBy: 'Shakil Anwar',
    contentConfig: {
      fileCategory: 'PDF',
      fileName: 'Weather_Index_Insurance_Framework_2026.pdf',
      fileSize: '3.5 MB',
      fileUrl: '#'
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  },
  {
    id: 'repo-item-11',
    title: 'Legacy Paper Passbook Reconciliation Guidelines (Archived 2024)',
    titleBangla: 'কাগজের পাসবুক সমন্বয় নির্দেশিকা (সংরক্ষিত)',
    family: 'Learning',
    type: 'PDF / Document',
    authorIds: ['usr-brac-auth-2'],
    authorNames: ['Farhana Ahmed'],
    publishDate: '01/01/2024',
    expiryDate: '01/01/2026', // Expired date!
    hasNoExpiry: false,
    description: 'Archived operating procedure for manual ledger posting prior to tablet digitization.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Private',
    status: 'Expired',
    createdAt: '15/12/2023',
    updatedAt: '01/01/2024',
    createdBy: 'Farhana Ahmed',
    contentConfig: {
      fileCategory: 'PDF',
      fileName: 'Paper_Passbook_Legacy_Audit_2024.pdf',
      fileSize: '2.1 MB',
      fileUrl: '#'
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  },
  {
    id: 'repo-item-12',
    title: 'Youth Freelancing & Digital Outsourcing Skills Blueprint [DRAFT]',
    titleBangla: 'যুব ফ্রিল্যান্সিং ও ডিজিটাল আউটসোর্সিং দক্ষতা ব্লুপ্রিন্ট',
    family: 'Learning',
    type: 'Reading',
    authorIds: ['usr-brac-auth-3'],
    authorNames: ['Nusrat Jahan'],
    publishDate: '20/10/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'In-progress curriculum draft covering graphic design, virtual assistance, and cross-border payment compliance for rural youth.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Private',
    status: 'Draft',
    createdAt: '03/10/2026',
    updatedAt: '03/10/2026',
    createdBy: 'Nusrat Jahan',
    contentConfig: {
      contentHtml: '<p>Draft in progress. Youth curriculum outline under faculty review...</p>',
      wordCount: 220,
      estimatedReadMinutes: 2
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  },
  {
    id: 'repo-item-13',
    title: 'Field Operations & Tablet POS Mastery Diagnostic Quiz',
    titleBangla: 'ফিল্ড অপারেশনস ও ট্যাবলেট পিওএস দক্ষতা কুইজ',
    family: 'Assessment',
    type: 'Quiz',
    authorIds: ['usr-brac-auth-1'],
    authorNames: ['Tanvir Hossain'],
    publishDate: '01/02/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Auto-graded 10-question diagnostic quiz evaluating tablet POS cash reconciliation and biometric verification.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '25/01/2026',
    updatedAt: '01/02/2026',
    createdBy: 'Tanvir Hossain',
    contentConfig: {
      assessmentId: 'asm-brac-02',
      assessmentTitle: 'Field Operations & Tablet POS Quiz',
      questionCount: 10,
      scoringMode: 'scored',
      passMarkPercent: 75,
      totalMarks: 20
    },
    referencedInPlansCount: 1,
    referencedInCoursesCount: 1,
    referencedEntities: []
  },
  {
    id: 'repo-item-14',
    title: 'Trainee Onboarding & Learner Experience Survey',
    titleBangla: 'শিক্ষার্থী অভিজ্ঞতা ও মডিউল প্রতিক্রিয়া জরিপ',
    family: 'Assessment',
    type: 'Survey',
    authorIds: ['usr-brac-auth-2'],
    authorNames: ['Farhana Ahmed'],
    publishDate: '01/02/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Unscored feedback survey evaluating course pacing, facilitator clarity, and training venue facilities.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '28/01/2026',
    updatedAt: '01/02/2026',
    createdBy: 'Farhana Ahmed',
    contentConfig: {
      assessmentId: 'asm-brac-04',
      assessmentTitle: 'Trainee Onboarding Survey',
      questionCount: 5,
      scoringMode: 'unscored'
    },
    referencedInPlansCount: 1,
    referencedInCoursesCount: 1,
    referencedEntities: []
  },
  {
    id: 'repo-item-15',
    title: 'BRAC Field Officer Baseline Numeracy & Compliance Pre-Test',
    titleBangla: 'ব্র্যাক ফিল্ড অফিসার বেসলাইন সংখ্যাজ্ঞান ও কমপ্লায়েন্স প্রি-টেস্ট',
    family: 'Assessment',
    type: 'Pre-Test',
    authorIds: ['usr-brac-auth-5'],
    authorNames: ['Shakil Anwar'],
    publishDate: '01/02/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Auto-graded baseline diagnostic pre-test measuring numerical literacy and field compliance before curriculum onboarding.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '29/01/2026',
    updatedAt: '01/02/2026',
    createdBy: 'Shakil Anwar',
    contentConfig: {
      assessmentId: 'asm-brac-05',
      assessmentTitle: 'Core Numerical Literacy & Field Compliance Diagnostic Baseline',
      assessmentCode: 'INDEP-DIAG-2026',
      questionCount: 2,
      scoringMode: 'scored',
      passMarkPercent: 70,
      totalMarks: 25
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  },
  {
    id: 'repo-item-16',
    title: 'BRAC Field Officer Final Compliance & Client Protection Post-Test',
    titleBangla: 'ব্র্যাক ফিল্ড অফিসার চূড়ান্ত কমপ্লায়েন্স ও গ্রাহক সুরক্ষা পোস্ট-টেস্ট',
    family: 'Assessment',
    type: 'Post-Test',
    authorIds: ['usr-brac-auth-2'],
    authorNames: ['Farhana Ahmed'],
    publishDate: '01/02/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Auto-graded summative post-test verifying field compliance and client protection standards after training.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '30/01/2026',
    updatedAt: '01/02/2026',
    createdBy: 'Farhana Ahmed',
    contentConfig: {
      assessmentId: 'asm-brac-02',
      assessmentTitle: 'Field Operations & Tablet POS Quiz',
      assessmentCode: 'QUIZ-GRAD-02',
      questionCount: 10,
      scoringMode: 'scored',
      passMarkPercent: 75,
      totalMarks: 20
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  },
  {
    id: 'repo-item-17',
    title: 'Branch Audit & Cash Handling Classroom Written Exam (Paper)',
    titleBangla: 'শাখা নিরীক্ষা ও নগদ ব্যবস্থাপনা লিখিত পরীক্ষা (পেপার)',
    contentKind: 'assessment',
    family: 'Assessment',
    type: 'Exam',
    authorIds: ['usr-brac-auth-1'],
    authorNames: ['Tanvir Hossain'],
    publishDate: '12/02/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Manual-marked paper examination administered in physical branch classrooms. Printable question paper with optional answer key; marks are recorded afterward via manual entry or bulk mark-sheet upload.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '10/02/2026',
    updatedAt: '12/02/2026',
    createdBy: 'Tanvir Hossain',
    contentConfig: {
      assessmentId: 'asm-paper-01',
      assessmentTitle: 'Branch Audit & Cash Handling Classroom Written Exam',
      assessmentCode: 'PAPER-AUD-2026',
      questionCount: 4,
      scoringMode: 'scored',
      markingMethod: 'manual',
      manualLocation: 'outside_system',
      allowPrintPaper: true,
      includeAnswerSheetOnPrint: true,
      passMarkPercent: 70,
      attemptsAllowed: 1,
      totalMarks: 20,
      randomization: 'None',
      timeLimitMinutes: 45,
      traineeInstructions: 'Write your full name and Staff ID clearly at the top of this sheet. Answer all four questions in blue or black ink.',
      questionsSnapshot: [
        {
          questionId: 'pq-1',
          text: 'Which dual-custody safeguard is mandatory before closing the branch vault at end of day?',
          type: 'singleSelect',
          points: 4,
          difficulty: 'Beginner',
          options: [
            { optionId: 'o1', text: 'Branch Manager and Accountant independently verify the cash tally and co-sign the vault register', correct: true },
            { optionId: 'o2', text: 'Only the junior cashier locks the safe and texts the closing balance', correct: false },
            { optionId: 'o3', text: 'Cash reconciliation is postponed until Monday morning', correct: false }
          ]
        },
        {
          questionId: 'pq-2',
          text: 'Select ALL actions required immediately when an unexplained cash variance exceeds BDT 1,000:',
          type: 'multiSelect',
          points: 6,
          difficulty: 'Advanced',
          options: [
            { optionId: 'o1', text: 'Log the variance in the same-day Area Manager escalation register', correct: true },
            { optionId: 'o2', text: 'Recount vault cash under dual custody and preserve voucher evidence', correct: true },
            { optionId: 'o3', text: 'Delay reporting until the quarterly internal audit visit', correct: false }
          ]
        },
        {
          questionId: 'pq-3',
          text: 'The mandatory two-person safeguard used when opening or closing the branch vault is called ________.',
          type: 'fillBlank',
          points: 5,
          difficulty: 'Beginner',
          acceptedBlankAnswers: ['dual custody', 'dual-custody', 'two-person verification']
        },
        {
          questionId: 'pq-4',
          text: 'Which principle prohibits coercive tactics during overdue microfinance loan follow-up visits?',
          type: 'singleSelect',
          points: 5,
          difficulty: 'Expert',
          options: [
            { optionId: 'o1', text: 'Zero-coercion client protection and dignified repayment follow-up', correct: true },
            { optionId: 'o2', text: 'Unannounced late-night asset seizure', correct: false },
            { optionId: 'o3', text: 'Public posting of overdue borrower names', correct: false }
          ]
        }
      ]
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  },
  {
    id: 'repo-item-18',
    title: 'Microfinance Client Protection & Compliance Master Question Bank',
    titleBangla: 'ক্ষুদ্রঋণ গ্রাহক সুরক্ষা ও কমপ্লায়েন্স মাস্টার প্রশ্নব্যাংক',
    contentKind: 'question_bank',
    family: 'Assessment',
    type: 'Question Bank / Question Set',
    authorIds: ['usr-brac-auth-2'],
    authorNames: ['Farhana Ahmed'],
    publishDate: '18/02/2026',
    expiryDate: null,
    hasNoExpiry: true,
    description: 'Reusable question bank covering Smart Campaign client protection standards, KYC verification, and ethical repayment practices for branch officer assessments.',
    owningLmsId: 'LMS-1972-01',
    owningLmsName: 'Microfinance Academy',
    owningOrganizationId: 'tenant-brac',
    sharingMode: 'Organization-wide',
    status: 'Active',
    createdAt: '16/02/2026',
    updatedAt: '18/02/2026',
    createdBy: 'Farhana Ahmed',
    contentConfig: {
      sourceMode: 'mixed',
      questions: [
        {
          id: 'qb-1',
          text: 'Which document must always be verified before activating a new borrower profile on the tablet POS?',
          type: 'Single choice',
          marks: 2,
          difficulty: 'Beginner',
          options: [
            { id: 'a', text: 'Original National ID (NID) matched with live biometric capture', isCorrect: true },
            { id: 'b', text: 'Verbal confirmation from a neighbor only', isCorrect: false },
            { id: 'c', text: 'An unsigned photocopy without date of birth', isCorrect: false }
          ]
        },
        {
          id: 'qb-2',
          text: 'Select ALL elements that must be disclosed transparently before a borrower signs a loan agreement:',
          type: 'Multiple choice',
          marks: 3,
          difficulty: 'Beginner',
          options: [
            { id: 'a', text: 'Effective interest rate and total service charges', isCorrect: true },
            { id: 'b', text: 'Complete installment repayment schedule', isCorrect: true },
            { id: 'c', text: 'Branch manager personal mobile balance', isCorrect: false },
            { id: 'd', text: 'Early settlement terms and grievance helpline', isCorrect: true }
          ]
        },
        {
          id: 'qb-3',
          text: 'What is the maximum permitted action if a client raises a grievance regarding respectful treatment?',
          type: 'Single choice',
          marks: 2,
          difficulty: 'Beginner',
          options: [
            { id: 'a', text: 'Log the complaint immediately in the independent grievance channel without retaliation', isCorrect: true },
            { id: 'b', text: 'Ask the client to withdraw the complaint verbally', isCorrect: false },
            { id: 'c', text: 'Suspend the client’s savings account until review ends', isCorrect: false }
          ]
        },
        {
          id: 'qb-4',
          text: 'Which safeguards are mandatory during offline Village Organization cash collection sync? (Select all that apply)',
          type: 'Multiple choice',
          marks: 3,
          difficulty: 'Advanced',
          options: [
            { id: 'a', text: 'Store entries in the encrypted offline tablet buffer', isCorrect: true },
            { id: 'b', text: 'Sync immediately once mobile signal returns with supervisor verification', isCorrect: true },
            { id: 'c', text: 'Share staff login credentials with another officer', isCorrect: false }
          ]
        },
        {
          id: 'qb-5',
          text: 'Retaining a borrower’s original National ID card as informal loan collateral is strictly ________ under client protection policy.',
          type: 'Fill in the blank',
          marks: 2,
          difficulty: 'Beginner',
          options: [],
          acceptedAnswers: ['prohibited', 'forbidden', 'not allowed', 'banned']
        },
        {
          id: 'qb-6',
          text: 'Before approving a microfinance loan, the branch team must assess household ________ to prevent over-indebtedness.',
          type: 'Fill in the blank',
          marks: 3,
          difficulty: 'Expert',
          options: [],
          acceptedAnswers: ['repayment capacity', 'cash flow', 'income capacity']
        }
      ]
    },
    referencedInPlansCount: 0,
    referencedInCoursesCount: 0,
    referencedEntities: []
  }
];

import { UserRole } from './lms.model';

export type LayerCount = 1 | 2 | 3;
export type ContentFamily = 'learning' | 'assessment';
export type LearningSubtype = 'video' | 'audio' | 'document' | 'slides' | 'reading' | 'interactive' | 'pdf' | 'other';
export type CourseUploadContentType = 'audio' | 'video' | 'pdf' | 'document' | 'other';
export type CourseContentSource = 'uploaded' | 'repository';
export type AssessmentSubtype = 'quiz' | 'assignment' | 'questionnaire';
export type GradingMode = 'auto' | 'manual';
export type AuthorKind = 'authorOnly' | 'instructor' | 'both';
export type CourseStatus = 'draft' | 'published' | 'inactive';
export type VersionState = 'draft' | 'published-current' | 'published-superseded';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type SectionProgressionMode = 'sequential' | 'free' | '';
export type CourseAccessType = 'open_to_all' | 'closed_batch' | '';

export interface UploadTypeRule {
  value: CourseUploadContentType;
  label: string;
  accept: string;
  extensionsLabel: string;
  maxSizeMB: number;
  mobileWarnMB: number;
  icon: string;
}

export const COURSE_UPLOAD_TYPE_CONFIG: Record<CourseUploadContentType, UploadTypeRule> = {
  audio: {
    value: 'audio',
    label: 'Audio',
    accept: '.mp3,.wav,.m4a,.ogg,.aac,audio/*',
    extensionsLabel: 'MP3, WAV, M4A, OGG, AAC',
    maxSizeMB: 30,
    mobileWarnMB: 10,
    icon: 'headphones'
  },
  video: {
    value: 'video',
    label: 'Video',
    accept: '.mp4,.webm,.mov,.m4v,video/*',
    extensionsLabel: 'MP4, WebM, MOV',
    maxSizeMB: 100,
    mobileWarnMB: 25,
    icon: 'smart_display'
  },
  pdf: {
    value: 'pdf',
    label: 'PDF',
    accept: '.pdf,application/pdf',
    extensionsLabel: 'PDF',
    maxSizeMB: 25,
    mobileWarnMB: 10,
    icon: 'picture_as_pdf'
  },
  document: {
    value: 'document',
    label: 'Document',
    accept: '.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.rtf,.odt',
    extensionsLabel: 'DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT',
    maxSizeMB: 25,
    mobileWarnMB: 10,
    icon: 'description'
  },
  other: {
    value: 'other',
    label: 'Other file',
    accept: '.zip,.csv,.json,.epub,.png,.jpg,.jpeg,.webp,.svg',
    extensionsLabel: 'ZIP, CSV, EPUB, PNG, JPG, SVG',
    maxSizeMB: 25,
    mobileWarnMB: 10,
    icon: 'attach_file'
  }
};

export function formatFileSizeLabel(bytes: number | null | undefined): string {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe >= 1024 * 1024) {
    return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(safe / 1024))} KB`;
}

export interface CourseGradingPolicy {
  sectionProgression: SectionProgressionMode;
}

export interface CoursePassingRule {
  completeAllContent: boolean;
  passAssessment: boolean;
  combinator: 'AND';
}

export interface CourseBatchMember {
  userId: string;
  name: string;
  email: string;
  bracPin?: string;
  avatar?: string;
  source: 'manual_tag' | 'bulk_upload';
}

export interface CourseBatch {
  id: string;
  name: string;
  members: CourseBatchMember[];
  createdAt: string;
}

export interface CourseUserTagging {
  accessType: CourseAccessType;
  taggedUserIds: string[];
  batchIds: string[];
}

export interface CourseAuthorEntry {
  rowId: string;
  personId: string;
  name: string;
  email: string;
  avatar: string;
  specialization?: string;
}

/**
 * C-04: Formats total minutes consistently across cards, tables, and trainee views.
 * Examples: 150 -> "2h 30m", 45 -> "45m", 180 -> "3h", 0 -> "0m".
 */
export function formatCourseDuration(totalMinutes: number | null | undefined): string {
  const safe = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (safe === 0) return '0m';
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/**
 * Parses DD/MM/YYYY (or YYYY-MM-DD fallback) into a local midnight Date.
 */
export function parseCourseDate(dateStr?: string | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const dmy = trimmed.split('/');
  if (dmy.length === 3) {
    const d = parseInt(dmy[0], 10);
    const m = parseInt(dmy[1], 10) - 1;
    const y = parseInt(dmy[2], 10);
    if (!isNaN(d) && !isNaN(m) && !isNaN(y) && y >= 1900 && y <= 2100) {
      const dt = new Date(y, m, d);
      if (dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d) {
        return dt;
      }
    }
  }
  const iso = trimmed.split('-');
  if (iso.length === 3) {
    const y = parseInt(iso[0], 10);
    const m = parseInt(iso[1], 10) - 1;
    const d = parseInt(iso[2], 10);
    if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
      const dt = new Date(y, m, d);
      if (dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d) {
        return dt;
      }
    }
  }
  return null;
}

export function isCourseDateInPast(dateStr?: string | null): boolean {
  const dt = parseCourseDate(dateStr);
  if (!dt) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return dt.getTime() < today;
}

export function isCourseDateInFuture(dateStr?: string | null): boolean {
  const dt = parseCourseDate(dateStr);
  if (!dt) return false;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return dt.getTime() > today;
}

export function isCourseScheduled(course: CourseEntity): boolean {
  return course.status === 'published' && isCourseDateInFuture(course.publishFrom);
}


export interface InstructorRef {
  id: string;
  name: string;
  email: string;
  avatar: string;
  title: string;
  department: string;
  specialization: string[];
  rating?: number;
}

export interface CreatorRef {
  id: string;
  name: string;
  email: string;
  avatar: string;
  title: string;
  department: string;
  role: string;
}

export interface ContentAuthor {
  personId: string;
  name: string;
  email: string;
  avatar: string;
  kind: AuthorKind; // authorOnly | instructor | both (BRD §4.4.2)
  source: 'instructor_mgmt' | 'creator_mgmt' | 'author_pool';
}

export interface LearningPayload {
  subtype: LearningSubtype;
  uploadContentType?: CourseUploadContentType;
  mediaUrl?: string;
  durationMinutes: number;
  summary?: string;
  description?: string;
  contentHtml?: string;
  attachmentName?: string;
  attachmentSize?: string;
  fileName?: string;
  fileSizeBytes?: number;
  fileSizeLabel?: string;
  fileDataUrl?: string;
  downloadable?: boolean;
  uploadStatus?: 'ready' | 'uploading' | 'failed';
  uploadProgress?: number;
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation?: string;
  points: number;
}

export interface AssessmentPayload {
  subtype: AssessmentSubtype; // quiz | assignment | questionnaire
  gradingMode: GradingMode;   // auto | manual (feeds Rule Engine #3 mandatory instructor rule)
  passingScorePercent?: number;
  durationMinutes: number;
  instructions?: string;
  rubricCriteria?: string[];
  questions?: AssessmentQuestion[];
}

export interface CourseContentItem {
  contentId: string;
  title: string;
  family: ContentFamily; // learning | assessment
  contentSource?: CourseContentSource; // 'uploaded' (C-18) | 'repository'
  repositoryItemId?: string; // Stable reference to Content Repository item (§5.1)
  savedToRepository?: boolean; // Deliberate "Save to repository" action (C-18 Recommendation C)
  savedRepositoryItemId?: string;
  versionLocked?: boolean;
  learning?: LearningPayload | null;
  assessment?: AssessmentPayload | null;
  authors: ContentAuthor[]; // Authors tagged at content level (BRD §4.4.2)
  instructorTags?: InstructorRef[]; // Tagged directly on content level (content-wise)
  order: number;
}

export interface CourseStructureNode {
  nodeId: string;
  layer: number; // 1, 2, or 3
  title: string;
  description?: string;
  order: number;
  instructorTags: InstructorRef[]; // Tagged on structural layers (Rule Engine #2 exclusivity)
  children?: CourseStructureNode[]; // Layer 2 or Layer 3 child nodes
  content?: CourseContentItem[];    // Leaf content (ONLY under lowest selected layer)
}

export interface CourseStructureConfig {
  layerCount: LayerCount; // 1 | 2 | 3
  layerLabels: string[];   // e.g. ["Chapter", "Topic", "Lesson"]
}

export interface CourseReviewsConfig {
  contentReviewsEnabled: boolean;
  instructorReviewsEnabled: boolean;
  scale?: string; // finalized at SRS (e.g. "5-star-likert", "csat-10")
  allowComments?: boolean;
}

export interface CourseAuthorVersionRecord {
  id: string;
  versionLabel: string; // e.g. "v1.0", "v1.1", "v2.0"
  versionNumber: number;
  authorId: string;
  authorName: string;
  authorEmail: string;
  authorAvatar?: string;
  authorRole: 'Primary Course Author' | 'Curriculum Architect' | 'Co-Author' | 'Instructional Designer' | 'Assessment Specialist';
  timestamp: string; // e.g. "15/01/2026 10:00"
  changeSummary: string; // e.g. "Initial curriculum drafting and lesson videos published."
  affectedUnitsCount: number;
  authoredUnits?: { contentId: string; title: string; family: 'learning' | 'assessment'; subtype?: string }[];
}

export interface CourseInstructorDeliveryRecord {
  id: string;
  layerNodeId?: string;
  layerTitle: string; // e.g. "Chapter 1: Foundational Principles & Scope"
  layerDepth?: number; // 1, 2, or 3
  instructorId: string;
  instructorName: string;
  instructorEmail: string;
  instructorAvatar?: string;
  instructorTitle?: string;
  cohortOrTerm: string; // e.g. "Cohort 2026-Q1", "Spring 2026 Session", "Active Term"
  assignedDate: string;
  releasedDate?: string;
  assignedBy?: string;
  status: 'Active' | 'Completed' | 'Reassigned' | 'Historical';
  learnerCount: number;
  averageRating?: number;
  notes?: string;
}

export interface CourseVersionInfo {
  versionNumber: number;
  label: string; // e.g. "v1.0", "v2.0"
  state: VersionState; // draft | published-current | published-superseded
  publishedAt?: string;
  publishedBy?: string;
  changeSummary?: string;
  lockedInPhasesCount: number;
  lockedPhaseNames?: string[];
}

export interface CourseVersionSnapshot {
  versionNumber: number;
  label: string;
  publishedAt: string;
  publishedBy: string;
  changeSummary: string;
  structure: CourseStructureNode[];
  structureConfig: CourseStructureConfig;
  lockedInPhases: { phaseId: string; phaseName: string; planName: string; lockedAt: string }[];
}

export interface CourseValidationErrorItem {
  step: number;
  stepLabel: string;
  message: string;
}

export interface CourseValidationResult {
  hasMinStructure: boolean;            // Rule Engine #1: >=1 layer + >=1 content item
  instructorExclusivityOk: boolean;    // Legacy compatibility flag (always true under course-level tagging)
  highestTaggedLayer: number | null;   // Legacy compatibility
  manualGradingCovered: boolean;       // C-10: manually-graded assessment requires >=1 course-level instructor
  uncoveredManualAssessments: { contentId: string; title: string; nodeTitle: string }[];
  missingMandatoryFields: string[];    // Missing blocking fields
  blockingErrors: string[];            // §6 Blocking errors preventing save/publish
  blockingErrorItems: CourseValidationErrorItem[]; // C-22: Step-mapped blocking errors with jump links
  advisoryWarnings: string[];          // §6 Non-blocking advisory warnings
  publishable: boolean;
  warnings: string[];                  // Combined blocking reasons for legacy consumers
}

export interface CoursePermissions {
  canViewFeature: boolean;
  canCreateCourse: boolean;
  canEditCourse: boolean;
  canPublishCourse: boolean;
  canVersionCourse: boolean;
  canDeactivateCourse: boolean;
  canTagInstructors: boolean;
  canTagAuthors: boolean;
  canConfigureReviews: boolean;
  canConfigureLayerLabels: boolean;
  canManageDashboardStudio: boolean;
}

export interface CourseEntity {
  courseId: string;
  code: string;
  title: string;
  description: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  ownerAvatar: string;
  category: string;
  tags: string[];
  difficulty: DifficultyLevel;
  durationMinutes: number;
  coverImage: string;
  
  lmsId: string;
  lmsName: string;
  tenantId: string;
  
  structureConfig: CourseStructureConfig;
  structure: CourseStructureNode[]; // Tree with nodes and leaf content
  
  reviewsConfig: CourseReviewsConfig;

  // Step 3: Grading Policy, Course Passing Rule & Course-Level Instructors (C-09, C-10, C-11)
  gradingPolicy?: CourseGradingPolicy;
  passingRule?: CoursePassingRule;
  courseInstructors?: InstructorRef[];

  // Step 4: Course-Level Authors, User Tagging, Batches & Publish Dates (C-12, C-13, C-14, C-15)
  courseAuthors?: CourseAuthorEntry[];
  userTagging?: CourseUserTagging;
  courseBatches?: CourseBatch[];
  publishFrom?: string;  // DD/MM/YYYY (required before publish)
  publishUntil?: string; // DD/MM/YYYY (optional — open-ended if blank)

  // Competency, Credential & Physical Delivery Tagging (Step 4)
  skills?: string[];
  badgeTemplateId?: string;
  badgeTemplateName?: string;
  certificateTemplateId?: string;
  certificateTemplateName?: string;
  deliveryMode?: 'online' | 'in_person' | 'blended' | 'hybrid';
  venueId?: string;
  venueName?: string;
  venueCategory?: 'brac_internal' | 'external';
  venueCity?: string;
  roomId?: string;
  roomName?: string;
  
  // Embedded Offline Training & Classroom Session Specs (Single Form within Course/Class)
  offlineSession?: {
    enabled: boolean;
    sessionTitle?: string;
    sessionCode?: string;
    startDate?: string;
    endDate?: string;
    startTime?: string;
    endTime?: string;
    totalHours?: number;
    instructorId?: string;
    instructorName?: string;
    maxSeats?: number;
    minAttendancePercent?: number;
    evaluationMode?: 'auto' | 'trainer_rubric' | 'observation' | 'graded_exam';
    materialsProvided?: string[];
    specialInstructions?: string;
  };
  
  version: CourseVersionInfo;
  versionHistory: CourseVersionSnapshot[];
  authorHistory?: CourseAuthorVersionRecord[];
  instructorHistory?: CourseInstructorDeliveryRecord[];
  
  status: CourseStatus; // draft | published | inactive
  
  usedInPlansCount: number;
  usedInPhasesCount: number;
  
  createdFromTemplateId?: string;
  createdFromTemplateName?: string;
  
  createdBy: string;
  createdById: string;
  createdAt: string; // DD/MM/YYYY
  updatedAt: string; // DD/MM/YYYY
}

// Preset structure configurations
export interface LayerLabelPreset {
  name: string;
  presetKey?: string;
  count: LayerCount;
  labels: string[];
  icon: string;
  description: string;
  badge?: string;
}

export const LAYER_LABEL_PRESETS: LayerLabelPreset[] = [
  { 
    name: 'Standard 3-Tier (Chapter / Topic / Lesson)', 
    presetKey: 'standard-3',
    count: 3, 
    labels: ['Chapter', 'Topic', 'Lesson'],
    icon: 'auto_stories',
    description: 'Traditional 3-tier structure for comprehensive education & courses',
    badge: '3 Tiers'
  },
  { 
    name: 'Academic 3-Tier (Module / Section / Unit)', 
    presetKey: 'academic-3',
    count: 3, 
    labels: ['Module', 'Section', 'Unit'],
    icon: 'school',
    description: 'Formal academic hierarchy for semester-based curricula & syllabus units',
    badge: '3 Tiers'
  },
  { 
    name: 'Corporate 3-Tier (Stage / Milestone / Activity)', 
    presetKey: 'corporate-3',
    count: 3, 
    labels: ['Stage', 'Milestone', 'Activity'],
    icon: 'business_center',
    description: 'Progress-driven tracking for employee training and compliance journeys',
    badge: '3 Tiers'
  },
  { 
    name: 'Streamlined 2-Tier (Module / Lesson)', 
    presetKey: 'streamlined-2',
    count: 2, 
    labels: ['Module', 'Lesson'],
    icon: 'view_agenda',
    description: 'Standard 2-tier structure ideal for short to medium modular courses',
    badge: '2 Tiers'
  },
  { 
    name: 'Sprint 2-Tier (Track / Session)', 
    presetKey: 'sprint-2',
    count: 2, 
    labels: ['Track', 'Session'],
    icon: 'bolt',
    description: 'Fast-paced bootcamp tracks, workshop series, or technical sprints',
    badge: '2 Tiers'
  },
  { 
    name: 'Simple 1-Tier (Module with Content)', 
    presetKey: 'simple-1',
    count: 1, 
    labels: ['Module'],
    icon: 'inventory_2',
    description: 'Single-tier container holding direct lessons, videos, and quizzes',
    badge: '1 Tier'
  },
  { 
    name: 'Workshop 1-Tier (Session with Content)', 
    presetKey: 'workshop-1',
    count: 1, 
    labels: ['Session'],
    icon: 'groups',
    description: 'Single-session or live lab workshop with direct learning activities',
    badge: '1 Tier'
  }
];

// Mock repository for Instructor Management (Interface/Mock for §7 and §8)
export const MOCK_INSTRUCTORS_REPO: InstructorRef[] = [
  {
    id: 'inst-tanvir',
    name: 'Tanvir Hossain',
    email: 'tanvir.hossain@brac.net',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    title: 'Lead Microfinance Master Instructor',
    department: 'Microfinance & Financial Inclusion',
    specialization: ['Responsible Lending', 'Credit Risk', 'Client Protection'],
    rating: 4.95
  },
  {
    id: 'inst-farhana',
    name: 'Farhana Ahmed',
    email: 'farhana.ahmed@brac.net',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
    title: 'Principal Compliance & Operations Specialist',
    department: 'Learning & People Division',
    specialization: ['Regulatory Frameworks', 'Anti-Money Laundering', 'Operational Audit'],
    rating: 4.98
  },
  {
    id: 'inst-nusrat',
    name: 'Nusrat Jahan',
    email: 'nusrat.jahan@brac.net',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    title: 'Ultra-Poor Graduation Program Lead',
    department: 'Ultra-Poor Graduation',
    specialization: ['Livelihood Coaching', 'Asset Transfer', 'Household Mentorship'],
    rating: 4.92
  },
  {
    id: 'inst-shakil',
    name: 'Shakil Anwar',
    email: 'shakil.anwar@brac.net',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    title: 'Climate Resilience & Disaster Hub Director',
    department: 'Climate Change & Disaster Management',
    specialization: ['Early Warning Systems', 'Emergency Logistics', 'Needs Assessment'],
    rating: 4.88
  },
  {
    id: 'inst-sadia',
    name: 'Sadia Rahman',
    email: 'sadia.rahman@brac.net',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    title: 'Digital Pedagogy & Assessment Lead',
    department: 'Education & Youth Skills (BEP)',
    specialization: ['Curriculum Design', 'Instructional Assessment', 'Interactive Media'],
    rating: 4.91
  }
];

// Mock repository for Creator Management (Interface/Mock for §8)
export const MOCK_CREATORS_REPO: CreatorRef[] = [
  {
    id: 'creator-1',
    name: 'Mahbubur Rahman',
    email: 'mahbubur.r@brac.net',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
    title: 'Senior Instructional Media Designer',
    department: 'Digital Learning Lab',
    role: 'Course Author & Interactive Media Producer'
  },
  {
    id: 'creator-2',
    name: 'Ayesha Siddiqua',
    email: 'ayesha.s@brac.net',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    title: 'Field Research & Case Study Author',
    department: 'Research & Evaluation Division',
    role: 'Pedagogical Content Creator'
  },
  {
    id: 'creator-3',
    name: 'Kamrul Hasan',
    email: 'kamrul.h@brac.net',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80',
    title: 'Technical Curriculum Architect',
    department: 'IT & Digital Transformation',
    role: 'Interactive Simulator & Assessment Author'
  }
];

// =========================================================================
// RULE ENGINES & VALIDATION (BRD §4.4)
// =========================================================================

/**
 * Validates a Course Entity according to §6 of the Course Module Change Specification:
 * Blocking before publish:
 * - Course title empty
 * - Course description empty, or over 500 characters (C-06)
 * - No content in the course (>=1 layer + >=1 content item)
 * - Section progression not selected (C-09)
 * - Course passing rule not selected (C-11)
 * - Passing rule includes "Pass the assessment" with no assessment in the course (C-11)
 * - Access type not selected (C-12, C-17)
 * - Access type is Closed batch with no users or batches selected (C-12)
 * - Publish from date missing (C-14)
 * - Manually-graded assessment with no instructor tagged on the course (C-10)
 *
 * Non-blocking warnings:
 * - No image uploaded (placeholder will be used)
 * - No skills mapped
 * - Publish from date is in the past
 */
export function validateCourseEntity(course: CourseEntity): CourseValidationResult {
  const missingMandatoryFields: string[] = [];
  const blockingErrors: string[] = [];
  const blockingErrorItems: CourseValidationErrorItem[] = [];
  const advisoryWarnings: string[] = [];

  const pushError = (step: number, stepLabel: string, message: string) => {
    blockingErrors.push(message);
    blockingErrorItems.push({ step, stepLabel, message });
  };

  // STEP 1: Basic Information (Course Details + Structure Setup per C-19)
  if (!course.title?.trim()) {
    missingMandatoryFields.push('Course Title');
    pushError(1, 'Basic Information', 'Course title is required.');
  }

  const trimmedDesc = course.description?.trim() || '';
  if (!trimmedDesc) {
    missingMandatoryFields.push('Course Description');
    pushError(1, 'Basic Information', 'Course description is required (max 500 characters).');
  } else if (trimmedDesc.length > 500) {
    pushError(1, 'Basic Information', `Course description exceeds 500 characters (${trimmedDesc.length} / 500).`);
  }

  if (!course.category?.trim()) {
    missingMandatoryFields.push('Category');
    pushError(1, 'Basic Information', 'Course category is required.');
  }

  // C-19: Structure Setup validation inside Step 1
  const layerCount = course.structureConfig?.layerCount;
  if (layerCount !== 1 && layerCount !== 2 && layerCount !== 3) {
    missingMandatoryFields.push('Structure Depth');
    pushError(1, 'Basic Information', 'Choose a structure depth (1, 2, or 3 layers) in Course Structure.');
  } else {
    const labels = course.structureConfig?.layerLabels || [];
    for (let i = 0; i < layerCount; i++) {
      if (!labels[i]?.trim()) {
        missingMandatoryFields.push(`Layer ${i + 1} Label`);
        pushError(1, 'Basic Information', `Layer ${i + 1} name is required in Course Structure.`);
      }
    }
  }

  // STEP 2: Build (Content, Instructors, Section Progression & Passing Rule per C-20)
  let totalLayerNodes = 0;
  let totalContentItems = 0;
  let totalAssessments = 0;
  const legacyTaggedInstructors: InstructorRef[] = [];
  const manualAssessments: { contentId: string; title: string; nodeTitle: string }[] = [];

  function inspectNodes(nodes: CourseStructureNode[]) {
    for (const node of nodes) {
      totalLayerNodes++;
      const nodeInsts = (node.instructorTags || []).filter(i => i.id && i.id !== '__none__');
      legacyTaggedInstructors.push(...nodeInsts);

      if (node.children && node.children.length > 0) {
        inspectNodes(node.children);
      }

      if (node.content && node.content.length > 0) {
        for (const item of node.content) {
          totalContentItems++;

          // C-18: Validate uploaded learning content items
          if (item.family === 'learning' && item.contentSource === 'uploaded') {
            const label = item.title?.trim() || 'Untitled uploaded content';
            if (!item.title?.trim()) {
              pushError(2, 'Build', `Uploaded learning content in "${node.title}" is missing a title.`);
            }
            const hasFile = !!(
              item.learning?.fileName?.trim() ||
              item.learning?.fileDataUrl?.trim() ||
              item.learning?.mediaUrl?.trim()
            );
            if (!hasFile) {
              pushError(2, 'Build', `Uploaded content "${label}" in "${node.title}" has no file attached.`);
            }
            if (item.learning?.uploadStatus === 'uploading') {
              pushError(2, 'Build', `Upload for "${label}" is still in progress — wait for completion before saving.`);
            } else if (item.learning?.uploadStatus === 'failed') {
              pushError(2, 'Build', `Upload for "${label}" failed — replace the file or remove the item before saving.`);
            }
            const sizeBytes = item.learning?.fileSizeBytes || 0;
            const uType: CourseUploadContentType = item.learning?.uploadContentType || 'other';
            const warnThresholdMB = COURSE_UPLOAD_TYPE_CONFIG[uType]?.mobileWarnMB ?? 10;
            if (sizeBytes > warnThresholdMB * 1024 * 1024) {
              advisoryWarnings.push(
                `Uploaded file "${item.learning?.fileName || label}" (${formatFileSizeLabel(sizeBytes)}) is large and may be slow for trainees on mobile data.`
              );
            }
          }

          if (item.family === 'assessment') {
            totalAssessments++;
            const isManualGraded =
              item.assessment?.gradingMode === 'manual' ||
              item.assessment?.subtype === 'assignment' ||
              item.assessment?.subtype === 'questionnaire' ||
              !item.assessment?.gradingMode;

            if (isManualGraded) {
              manualAssessments.push({
                contentId: item.contentId,
                title: item.title,
                nodeTitle: node.title
              });
            }
          }
        }
      }
    }
  }

  if (course.structure && course.structure.length > 0) {
    inspectNodes(course.structure);
  }

  const hasMinStructure = totalLayerNodes >= 1 && totalContentItems >= 1;
  if (!hasMinStructure) {
    pushError(2, 'Build', 'A course requires at least one section and at least one content item.');
  }

  // Section progression required
  const progression = course.gradingPolicy?.sectionProgression;
  if (progression !== 'sequential' && progression !== 'free') {
    missingMandatoryFields.push('Section Progression');
    pushError(2, 'Build', 'Select a Section Progression rule in Step 2 (Build).');
  }

  // Course passing rule required & assessment consistency
  const rule = course.passingRule;
  const hasAnyRule = !!(rule && (rule.completeAllContent || rule.passAssessment));
  if (!hasAnyRule) {
    missingMandatoryFields.push('Course Passing Rule');
    pushError(2, 'Build', 'Select at least one Course Passing Rule in Step 2 (Build).');
  } else if (rule?.passAssessment && totalAssessments === 0) {
    pushError(2, 'Build', 'Passing rule includes "Pass the assessment", but the course contains no assessment.');
  }

  // Course-level instructor required if any manually-graded assessment exists
  const courseLevelInstructors =
    course.courseInstructors !== undefined
      ? course.courseInstructors.filter(i => i.id && i.id !== '__none__')
      : legacyTaggedInstructors;

  const uncoveredManualAssessments =
    manualAssessments.length > 0 && courseLevelInstructors.length === 0 ? manualAssessments : [];
  const manualGradingCovered = uncoveredManualAssessments.length === 0;
  if (!manualGradingCovered) {
    pushError(
      2,
      'Build',
      `${uncoveredManualAssessments.length} manually-graded assessment(s) require at least one instructor tagged on the course in Step 2 (Build).`
    );
  }

  // STEP 3: Tagging, Users & Publishing (Feedback section hidden per C-21 — never validated)
  const accessType = course.userTagging?.accessType;
  if (accessType !== 'open_to_all' && accessType !== 'closed_batch') {
    missingMandatoryFields.push('Access Type (User Tagging)');
    pushError(3, 'Tagging, Users & Publishing', 'Select an Access Type (Open to all or Closed batch) in Step 3.');
  } else if (accessType === 'closed_batch') {
    const userCount = course.userTagging?.taggedUserIds?.length || 0;
    const batchCount = course.userTagging?.batchIds?.length || 0;
    if (userCount === 0 && batchCount === 0) {
      pushError(3, 'Tagging, Users & Publishing', 'Closed batch access requires at least one tagged user or batch in Step 3.');
    }
  }

  // Publish from date required; optional publish until must not precede publish from
  const publishFromDate = parseCourseDate(course.publishFrom);
  if (!course.publishFrom?.trim() || !publishFromDate) {
    missingMandatoryFields.push('Publish From Date');
    pushError(3, 'Tagging, Users & Publishing', 'Publish from date (DD/MM/YYYY) is required in Step 3.');
  } else {
    if (isCourseDateInPast(course.publishFrom)) {
      advisoryWarnings.push('Publish from date is in the past — the course will go live immediately upon saving.');
    }
    if (course.publishUntil?.trim()) {
      const publishUntilDate = parseCourseDate(course.publishUntil);
      if (!publishUntilDate) {
        pushError(3, 'Tagging, Users & Publishing', 'Publish until date must use DD/MM/YYYY format.');
      } else if (publishUntilDate.getTime() < publishFromDate.getTime()) {
        pushError(3, 'Tagging, Users & Publishing', 'Publish until date cannot be earlier than Publish from date.');
      }
    }
  }

  // Non-blocking warnings
  if (!course.coverImage?.trim()) {
    advisoryWarnings.push('No cover image uploaded.');
  }
  if (!course.skills || course.skills.length === 0) {
    advisoryWarnings.push('No competency skills mapped to this course.');
  }

  const publishable = blockingErrors.length === 0;

  return {
    hasMinStructure,
    instructorExclusivityOk: true,
    highestTaggedLayer: null,
    manualGradingCovered,
    uncoveredManualAssessments,
    missingMandatoryFields,
    blockingErrors,
    blockingErrorItems,
    advisoryWarnings,
    publishable,
    warnings: blockingErrors
  };
}

/**
 * Counts total content items, learning vs assessment, and manual grading count in a course
 */
export function summarizeCourseMetrics(course: CourseEntity) {
  let totalNodes = 0;
  let totalContent = 0;
  let learningCount = 0;
  let assessmentCount = 0;
  let manualGradingCount = 0;
  let autoGradingCount = 0;
  let totalAuthorsCount = 0;
  const taggedInstructorsMap = new Map<string, InstructorRef>();
  const authorsMap = new Map<string, ContentAuthor>();

  // Course-level instructors (C-10)
  for (const inst of course.courseInstructors || []) {
    if (inst.id && inst.id !== '__none__') {
      taggedInstructorsMap.set(inst.id, inst);
    }
  }

  // Course-level authors (C-15)
  for (const auth of course.courseAuthors || []) {
    if (auth.personId) {
      totalAuthorsCount++;
      authorsMap.set(auth.personId, {
        personId: auth.personId,
        name: auth.name,
        email: auth.email,
        avatar: auth.avatar,
        kind: 'authorOnly',
        source: 'author_pool'
      });
    }
  }

  function traverse(nodes: CourseStructureNode[]) {
    for (const node of nodes) {
      totalNodes++;
      if (!course.courseInstructors) {
        for (const inst of node.instructorTags || []) {
          if (inst.id && inst.id !== '__none__') {
            taggedInstructorsMap.set(inst.id, inst);
          }
        }
      }
      if (node.children) traverse(node.children);
      if (node.content) {
        for (const item of node.content) {
          totalContent++;
          if (item.family === 'learning') learningCount++;
          if (item.family === 'assessment') {
            assessmentCount++;
            if (item.assessment?.gradingMode === 'manual') {
              manualGradingCount++;
            } else {
              autoGradingCount++;
            }
          }
          if (!course.courseInstructors && item.instructorTags) {
            for (const inst of item.instructorTags) {
              if (inst.id && inst.id !== '__none__') {
                taggedInstructorsMap.set(inst.id, inst);
              }
            }
          }
          if (!course.courseAuthors) {
            for (const auth of item.authors || []) {
              totalAuthorsCount++;
              authorsMap.set(auth.personId, auth);
            }
          }
        }
      }
    }
  }

  if (course.structure) traverse(course.structure);

  return {
    totalNodes,
    totalContent,
    learningCount,
    assessmentCount,
    manualGradingCount,
    autoGradingCount,
    uniqueInstructors: Array.from(taggedInstructorsMap.values()),
    uniqueAuthors: Array.from(authorsMap.values()),
    totalAuthorsCount
  };
}

import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { LocalPersistenceRepository } from './local-persistence.repository';
import {
  Tenant,
  TenantBranding,
  User,
  Course,
  CourseEnrollment,
  Certificate,
  LiveWebinar,
  AuditLog,
  UserRole,
  DepartmentMetric,
  AdminLayoutPreferences,
  NavigationLayoutMode,
  DashboardWidget,
  DashboardWidgetType,
  CustomTenantDashboard,
  ToastAlert,
  ToastType
} from '../models/lms.model';
import {
  OrganizationDraft,
  OrganizationBasicInfo,
  OrganizationResourceAllocation,
  PlatformCapacity
} from '../models/organization.model';
import {
  LmsInstance,
  LmsDraft,
  LmsStatus,
  LmsType,
  LmsBasicInfo,
  LmsResourceAllocation,
  LmsAdminInfo,
  OrganizationCapacitySnapshot
} from '../models/lms-instance.model';
import {
  OrgDashboardWidget,
  OrgDashboardWidgetType,
  OrgDashboardLayout,
  DEFAULT_ORG_DASHBOARD_LAYOUT,
  DEFAULT_ORG_DASHBOARD_WIDGETS,
  ORG_DASHBOARD_PRESETS,
  ORG_WIDGET_CATALOG
} from '../models/organization-dashboard.model';
import {
  LmsDashboardWidget,
  LmsDashboardWidgetType,
  LmsDashboardLayout,
  DEFAULT_LMS_DASHBOARD_LAYOUT,
  DEFAULT_LMS_DASHBOARD_WIDGETS,
  LMS_DASHBOARD_PRESETS,
  LMS_WIDGET_CATALOG
} from '../models/lms-dashboard.model';
import {
  Plan,
  Phase,
  PlanOwner,
  PlanStatus,
  DurationType,
  EnrollmentType,
  INITIAL_PLANS,
  validatePlanAndPhases,
  formatDateDDMMYYYY
} from '../models/plan.model';
import {
  CourseTemplate,
  CourseTemplateModule,
  CourseTemplateSlot,
  CourseTemplateStructure,
  CourseTemplateStatus,
  CourseTemplateScope,
  CourseSlotType,
  CourseTemplatePermissions,
  CourseTemplateSummaryStats,
  CourseTemplateVisibility,
  INITIAL_COURSE_TEMPLATES,
  DEFAULT_REQUIRED_COMPONENTS,
  deepCopyTemplateStructure
} from '../models/course-template.model';
import {
  CertificateTemplate,
  CertificateTemplateStatus,
  CertificateSharingLevel,
  CertificateTemplatePermissions,
  CertificateDashboardLayout,
  CertificateDashboardWidget,
  CertificateActivityEvent,
  INITIAL_CERTIFICATE_TEMPLATES,
  DEFAULT_CERTIFICATE_DASHBOARD_LAYOUT,
  INITIAL_CERTIFICATE_ACTIVITIES,
  CANVAS_SIZE_MAP,
  CertificateMapping,
  CertificateTargetType,
  INITIAL_CERTIFICATE_MAPPINGS
} from '../models/certificate-template.model';
import {
  BadgeTemplate,
  BadgePermissions,
  BadgeMapping,
  BadgeTargetType,
  EarnedBadge,
  INITIAL_BADGE_TEMPLATES,
  INITIAL_BADGE_MAPPINGS,
  INITIAL_EARNED_BADGES
} from '../models/badge-template.model';
import {
  Assessment,
  AssessmentAttempt,
  AssessmentPermissions,
  AssessmentDashboardLayout,
  INITIAL_ASSESSMENTS,
  INITIAL_ASSESSMENT_ATTEMPTS,
  DEFAULT_ASSESSMENT_DASHBOARD_LAYOUT,
  calculateAssessmentAttemptScore
} from '../models/assessment.model';
import {
  CourseEntity,
  CourseStructureNode,
  CourseContentItem,
  CourseStructureConfig,
  CourseReviewsConfig,
  CourseVersionInfo,
  CourseVersionSnapshot,
  CourseValidationResult,
  CoursePermissions,
  InstructorRef,
  CreatorRef,
  ContentAuthor,
  LayerCount,
  ContentFamily,
  LearningSubtype,
  AssessmentSubtype,
  GradingMode,
  AuthorKind,
  CourseStatus,
  DifficultyLevel,
  MOCK_INSTRUCTORS_REPO,
  MOCK_CREATORS_REPO,
  LAYER_LABEL_PRESETS,
  validateCourseEntity,
  summarizeCourseMetrics
} from '../models/course.model';
import { INITIAL_COURSES_ENTITIES } from '../models/course-initial.data';
import {
  RatingSubmission,
  RatingSummary,
  RatingLevel,
  RatingDimension,
  RatingScale,
  FeedbackForm,
  FeedbackFormVersion,
  FeedbackQuestion,
  FeedbackResponse,
  DiscussionForum,
  ForumTopic,
  ForumPost,
  ForumAttachment,
  ContentRepoAsset,
  INITIAL_RATINGS,
  INITIAL_FEEDBACK_FORMS,
  INITIAL_FEEDBACK_RESPONSES,
  INITIAL_DISCUSSION_FORUMS,
  INITIAL_CONTENT_REPO_ASSETS,
  Questionnaire,
  QuestionnaireVersion,
  TestType,
  TestResponse,
  INITIAL_QUESTIONNAIRES,
  INITIAL_TEST_RESPONSES,
  DEFAULT_PRIVACY_POLICY,
  PrivacyPolicyConfig
} from '../models/engagement.model';
import {
  TranscriptRecord,
  TranscriptLevel,
  TranscriptStatus,
  TranscriptReleaseState,
  TranscriptExportJob,
  TranscriptConfig,
  TranscriptTemplate,
  TranscriptPlaceholderTokenDef,
  TRANSCRIPT_PLACEHOLDER_TOKENS,
  INITIAL_TRANSCRIPTS,
  INITIAL_TRANSCRIPT_TEMPLATES
} from '../models/transcript.model';
import {
  Skill,
  SkillCluster,
  SkillMapping,
  LearnerSkillProgress,
  SkillChangeLog,
  SkillCategory,
  SkillStatus,
  SkillTargetType,
  INITIAL_SKILLS,
  INITIAL_SKILL_CLUSTERS,
  INITIAL_SKILL_MAPPINGS,
  INITIAL_LEARNER_SKILL_PROGRESS,
  INITIAL_SKILL_CHANGE_LOGS
} from '../models/skill-mapping.model';
import {
  Signatory,
  SignatoryTemplateLink,
  SignatoryChangeLog,
  SignatoryStatus,
  INITIAL_SIGNATORIES,
  INITIAL_SIGNATORY_LINKS,
  INITIAL_SIGNATORY_CHANGE_LOGS
} from '../models/signatory.model';
import {
  AuthorProfile,
  AuthorshipRecord,
  AuthorCreateForm,
  DeactivationBlockResolution,
  INITIAL_AUTHORS_REPO,
  INITIAL_AUTHORSHIP_RECORDS
} from '../models/author.model';
import {
  InstructorProfile,
  InstructorAssignmentRecord,
  InstructorCreateForm,
  InstructorDeactivationResolution,
  INITIAL_INSTRUCTORS_REPO,
  INITIAL_INSTRUCTOR_ASSIGNMENTS
} from '../models/instructor.model';
import {
  LoginBrandingConfig,
  DEFAULT_LOGIN_BRANDING
} from '../models/login-branding.model';
import {
  LandingPageConfig,
  LandingSection,
  LandingSectionType,
  createDefaultLandingPage
} from '../models/landing-page.model';
import {
  Venue,
  Room,
  VenueStatus,
  RoomStatus,
  VenuePermissions,
  DEFAULT_VENUE_PERMISSIONS,
  INITIAL_VENUES,
  calculateVenueTotalCapacity,
  getActiveRoomsCount
} from '../models/venue.model';
import {
  OfflineTraining,
  OfflineTrainingEmbedding,
  OfflineTraineeResult,
  OfflineTrainingStatus,
  AssessmentMode,
  AttendanceStatus,
  OfflineTrainingPermissions,
  OfflineBatchMember,
  InstructorUploadedMaterial,
  OfflineSessionAttendanceRecord,
  DEFAULT_OFFLINE_TRAINING_PERMISSIONS,
  INITIAL_OFFLINE_TRAININGS,
  INITIAL_OFFLINE_TRAINING_EMBEDDINGS,
  INITIAL_OFFLINE_TRAINEE_RESULTS
} from '../models/offline-training.model';
import {
  RepositoryItem,
  SharingMode,
  ContentStatus,
  AssessmentGradingLabel,
  INITIAL_REPOSITORY_ITEMS,
  evaluateAutomaticStatus,
  formatDateToDDMMYYYY,
  parseDateString,
  SharingGateContext,
  isItemDiscoverableByLms,
  isRepositoryActionAllowed
} from '../models/content-repository.model';

const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'tenant-brac',
    numericId: '1972',
    name: 'BRAC',
    slug: 'brac',
    domain: 'learn.brac.net',
    websiteUrl: 'https://www.brac.net',
    plan: 'Enterprise',
    status: 'Active',
    timezone: 'Asia/Dhaka',
    description: 'World-leading development organisation empowering millions across social enterprises, microfinance, health, climate resilience, and education.',
    address: {
      line1: 'BRAC Centre, 75 Mohakhali',
      line2: 'Level 18, Learning & People Division',
      division: 'Dhaka',
      district: 'Dhaka',
      postalCode: '1212'
    },
    adminInfo: {
      adminName: 'Farhana Ahmed',
      contactNumber: '01713000000',
      contactEmail: 'learning.admin@brac.net'
    },
    resourceAllocation: {
      databaseSizeGb: 800,
      fileStorageGb: 2000,
      usageAlertThresholdPct: 85,
      dataSharingMode: 'Yes – Shared'
    },
    adminEmail: 'learning.admin@brac.net',
    createdAt: '2023-01-01',
    renewalDate: '2028-01-01',
    branding: {
      primaryColor: '#EC008C', // 100% Pantone Magenta (BRAC Standard)
      accentColor: '#C40072',  // Deep Magenta Complement
      tagline: 'Creating Opportunities For People To Realise Potential',
      bannerUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://freelogopng.com/images/all_img/1679820004brac-icon.png',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'Google Workspace'
    },
    departments: ['Microfinance & Financial Inclusion', 'Education & Youth Skills (BEP)', 'Health, Nutrition & Population', 'Climate Change & Disaster Management', 'Ultra-Poor Graduation', 'Gender, Justice & Diversity', 'Human Resources & Leadership'],
    stats: {
      seatLimit: 20000,
      seatsUsed: 14850,
      totalCourses: 56,
      totalLearners: 14850,
      completionRate: 94.8,
      complianceRate: 98.7,
      storageUsedGb: 680.5,
      storageLimitGb: 2000
    },
    features: {
      scormSupport: true,
      aiTutor: true,
      liveWebinars: true,
      customCertificates: true,
      whiteLabel: true,
      customDomain: true
    }
  },
  {
    id: 'tenant-lumina',
    numericId: '5528',
    name: 'Lumina Spatial Labs',
    slug: 'lumina-glass',
    domain: 'academy.lumina-glass.io',
    websiteUrl: 'https://lumina-glass.io',
    plan: 'Enterprise',
    status: 'Active',
    timezone: 'Asia/Dhaka',
    description: 'Spatial computing, neural intelligence, and next-gen glassmorphic human-computer interaction laboratory.',
    address: {
      line1: 'Quantum Tower, Level 24, Silicon Enclave',
      line2: 'Spatial UI & Neural Dynamics Division',
      division: 'Dhaka',
      district: 'Dhaka',
      postalCode: '1229'
    },
    adminInfo: {
      adminName: 'Aria Vance',
      contactNumber: '01799887766',
      contactEmail: 'aria.admin@lumina-glass.io'
    },
    resourceAllocation: {
      databaseSizeGb: 500,
      fileStorageGb: 1500,
      usageAlertThresholdPct: 80,
      dataSharingMode: 'Yes – Shared'
    },
    adminEmail: 'aria.admin@lumina-glass.io',
    createdAt: '2024-02-01',
    renewalDate: '2028-02-01',
    branding: {
      primaryColor: '#06b6d4', // Vibrant Cyan Neon
      accentColor: '#8b5cf6',  // Electric Violet
      tagline: 'Next-Gen Glassmorphic Spatial Learning & AI Simulation Canvas',
      bannerUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'glassmorphism',
      ssoProvider: 'Okta'
    },
    departments: ['Spatial UI & Generative Vision', 'Neural LLM Architecture', 'Quantum AI Systems', 'Robotics Simulation', 'Cybernetic Security'],
    stats: {
      seatLimit: 10000,
      seatsUsed: 7850,
      totalCourses: 34,
      totalLearners: 7850,
      completionRate: 92.4,
      complianceRate: 97.6,
      storageUsedGb: 340.2,
      storageLimitGb: 1500
    },
    features: {
      scormSupport: true,
      aiTutor: true,
      liveWebinars: true,
      customCertificates: true,
      whiteLabel: true,
      customDomain: true
    }
  },
  {
    id: 'tenant-acme',
    numericId: '4821',
    name: 'Acme Global Enterprise',
    slug: 'acme-corp',
    domain: 'academy.acme.com',
    websiteUrl: 'https://academy.acme.com',
    plan: 'Enterprise',
    status: 'Active',
    timezone: 'Asia/Dhaka',
    description: 'Global enterprise learning workspace covering engineering, cloud compliance, and leadership training.',
    address: {
      line1: 'Plot 14, Road 7, Block C, Banani Commercial Area',
      line2: 'Suite 1204, Tower Alpha',
      division: 'Dhaka',
      district: 'Dhaka',
      postalCode: '1213'
    },
    adminInfo: {
      adminName: 'Clara Oswald',
      contactNumber: '01712345678',
      contactEmail: 'clara.admin@acme.com'
    },
    resourceAllocation: {
      databaseSizeGb: 250,
      fileStorageGb: 500,
      usageAlertThresholdPct: 80,
      dataSharingMode: 'Yes – Shared'
    },
    adminEmail: 'clara.admin@acme.com',
    createdAt: '2024-01-15',
    renewalDate: '2027-01-15',
    branding: {
      primaryColor: '#4f46e5', // Indigo
      accentColor: '#06b6d4',  // Cyan
      tagline: 'Empowering Next-Generation Workforce Skills',
      bannerUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      ssoProvider: 'Okta'
    },
    departments: ['Engineering', 'Cloud & Security', 'Sales & Growth', 'Product Management', 'People & HR'],
    stats: {
      seatLimit: 1200,
      seatsUsed: 945,
      totalCourses: 18,
      totalLearners: 945,
      completionRate: 84.6,
      complianceRate: 96.2,
      storageUsedGb: 142.5,
      storageLimitGb: 500
    },
    features: {
      scormSupport: true,
      aiTutor: true,
      liveWebinars: true,
      customCertificates: true,
      whiteLabel: true,
      customDomain: true
    }
  },
  {
    id: 'tenant-stanford',
    numericId: '7384',
    name: 'Stanford Tech Institute',
    slug: 'stanford-tech',
    domain: 'learn.stanfordtech.edu',
    websiteUrl: 'https://learn.stanfordtech.edu',
    plan: 'Enterprise',
    status: 'Active',
    timezone: 'America/Los_Angeles',
    description: 'Pioneering research institute offering cutting-edge robotics and computer science curriculum.',
    address: {
      line1: '450 Serra Mall, Computing Quad',
      line2: 'Gates Building Room 302',
      division: 'Chattogram',
      district: 'Chattogram',
      postalCode: '4000'
    },
    adminInfo: {
      adminName: 'Marcus Vance',
      contactNumber: '01812345678',
      contactEmail: 'provost@stanfordtech.edu'
    },
    resourceAllocation: {
      databaseSizeGb: 400,
      fileStorageGb: 1000,
      usageAlertThresholdPct: 85,
      dataSharingMode: 'No – Segregated'
    },
    adminEmail: 'provost@stanfordtech.edu',
    createdAt: '2023-08-01',
    renewalDate: '2027-08-01',
    branding: {
      primaryColor: '#b91c1c', // Deep Crimson
      accentColor: '#d97706',  // Amber
      tagline: 'Pioneering Excellence in Research & Computing',
      bannerUrl: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      ssoProvider: 'SAML 2.0'
    },
    departments: ['Computer Science', 'AI Research Lab', 'Robotics & Hardware', 'Bioinformatics', 'Data Analytics'],
    stats: {
      seatLimit: 5000,
      seatsUsed: 4280,
      totalCourses: 42,
      totalLearners: 4280,
      completionRate: 91.4,
      complianceRate: 98.8,
      storageUsedGb: 412.0,
      storageLimitGb: 1000
    },
    features: {
      scormSupport: true,
      aiTutor: true,
      liveWebinars: true,
      customCertificates: true,
      whiteLabel: true,
      customDomain: true
    }
  },
  {
    id: 'tenant-apexhealth',
    numericId: '8512',
    name: 'Apex Health System',
    slug: 'apex-health',
    domain: 'training.apexhealth.org',
    websiteUrl: 'https://training.apexhealth.org',
    plan: 'Enterprise',
    status: 'Active',
    timezone: 'Asia/Dhaka',
    description: 'Hospital network training portal managing clinical mandatory certifications and patient privacy.',
    address: {
      line1: 'Medical College Road, Sector 4',
      line2: 'Clinical Education Center',
      division: 'Rajshahi',
      district: 'Rajshahi',
      postalCode: '6000'
    },
    adminInfo: {
      adminName: 'Dr. Sarah Jenkins',
      contactNumber: '01912345678',
      contactEmail: 'chief.medical.officer@apexhealth.org'
    },
    resourceAllocation: {
      databaseSizeGb: 300,
      fileStorageGb: 750,
      usageAlertThresholdPct: 90,
      dataSharingMode: 'Custom',
      customBatches: [
        { id: 'b1', name: 'Clinical & ICU Batch', lmsInstanceIds: ['LMS-ICU-1', 'LMS-CLINIC-2'] }
      ]
    },
    adminEmail: 'chief.medical.officer@apexhealth.org',
    createdAt: '2024-03-10',
    renewalDate: '2027-03-10',
    branding: {
      primaryColor: '#059669', // Emerald
      accentColor: '#0284c7',  // Sky Blue
      tagline: 'Clinical Clinical Training, HIPAA & Patient Safety Hub',
      bannerUrl: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      ssoProvider: 'Azure AD'
    },
    departments: ['Emergency Medicine', 'Surgical Staff', 'Nursing & ICU', 'Pharmacy', 'Clinical Compliance'],
    stats: {
      seatLimit: 2500,
      seatsUsed: 2120,
      totalCourses: 26,
      totalLearners: 2120,
      completionRate: 88.9,
      complianceRate: 99.4,
      storageUsedGb: 285.4,
      storageLimitGb: 750
    },
    features: {
      scormSupport: true,
      aiTutor: true,
      liveWebinars: true,
      customCertificates: true,
      whiteLabel: true,
      customDomain: true
    }
  },
  {
    id: 'tenant-finedge',
    numericId: '6241',
    name: 'FinEdge Compliance Academy',
    slug: 'finedge-bank',
    domain: 'learn.finedgecapital.com',
    websiteUrl: 'https://learn.finedgecapital.com',
    plan: 'Pro',
    status: 'Active',
    timezone: 'Europe/London',
    description: 'Financial compliance and AML governance certification platform.',
    address: {
      line1: 'Commercial Area, Agrabad',
      line2: 'Finance Tower Level 8',
      division: 'Chattogram',
      district: 'Chattogram',
      postalCode: '4100'
    },
    adminInfo: {
      adminName: 'Victoria Sterling',
      contactNumber: '01612345678',
      contactEmail: 'compliance.head@finedgecapital.com'
    },
    resourceAllocation: {
      databaseSizeGb: 150,
      fileStorageGb: 250,
      usageAlertThresholdPct: 75,
      dataSharingMode: 'No – Segregated'
    },
    adminEmail: 'compliance.head@finedgecapital.com',
    createdAt: '2024-06-01',
    renewalDate: '2026-06-01',
    branding: {
      primaryColor: '#2563eb', // Royal Blue
      accentColor: '#ca8a04',  // Gold
      tagline: 'Global Regulatory, AML & Financial Risk Certification',
      bannerUrl: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: false,
      ssoProvider: 'Azure AD'
    },
    departments: ['Investment Banking', 'AML Compliance', 'Risk Management', 'Wealth Advisors', 'Retail Banking'],
    stats: {
      seatLimit: 600,
      seatsUsed: 490,
      totalCourses: 14,
      totalLearners: 490,
      completionRate: 79.2,
      complianceRate: 94.0,
      storageUsedGb: 88.0,
      storageLimitGb: 250
    },
    features: {
      scormSupport: true,
      aiTutor: false,
      liveWebinars: true,
      customCertificates: true,
      whiteLabel: false,
      customDomain: true
    }
  },
  {
    id: 'tenant-innovate',
    numericId: '9035',
    name: 'Innovate AI Labs',
    slug: 'innovate-ai',
    domain: 'academy.innovate-ai.io',
    websiteUrl: 'https://academy.innovate-ai.io',
    plan: 'Pro',
    status: 'In-Progress',
    timezone: 'Asia/Dhaka',
    description: 'Next-gen generative AI research, prompting frameworks, and automated agents.',
    address: {
      line1: 'KDA Avenue, Sonadanga',
      line2: 'Tech Innovation Hub',
      division: 'Khulna',
      district: 'Khulna',
      postalCode: '9100'
    },
    adminInfo: {
      adminName: 'Rahim Chowdhury',
      contactNumber: '01512345678',
      contactEmail: 'founder@innovate-ai.io'
    },
    resourceAllocation: {
      databaseSizeGb: 100,
      fileStorageGb: 200,
      usageAlertThresholdPct: 80,
      dataSharingMode: 'Yes – Shared'
    },
    adminEmail: 'founder@innovate-ai.io',
    createdAt: '2024-11-20',
    renewalDate: '2026-11-20',
    branding: {
      primaryColor: '#7c3aed', // Purple
      accentColor: '#db2777',  // Pink
      tagline: 'Advanced Neural Architectures & GenAI Systems',
      bannerUrl: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      ssoProvider: 'Google Workspace'
    },
    departments: ['Deep Learning', 'Prompt Engineering', 'MLOps Infrastructure', 'Autonomous Agents'],
    stats: {
      seatLimit: 250,
      seatsUsed: 185,
      totalCourses: 9,
      totalLearners: 185,
      completionRate: 86.5,
      complianceRate: 91.2,
      storageUsedGb: 64.2,
      storageLimitGb: 200
    },
    features: {
      scormSupport: false,
      aiTutor: true,
      liveWebinars: true,
      customCertificates: true,
      whiteLabel: false,
      customDomain: true
    }
  }
];

const INITIAL_COURSES: Course[] = [
  {
    id: 'course-brac-101',
    tenantId: 'tenant-brac',
    title: 'BRAC Microfinance Operations & Client Protection Principles (2026)',
    subtitle: 'Mandatory operational compliance, responsible lending, grievance redressal & field ethics',
    description: 'Master BRAC’s gold-standard microfinance methodologies: group lending discipline, transparent pricing, client financial capability development, safeguarding against over-indebtedness, and digitized collection workflows.',
    coverImage: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=800&q=80',
    category: 'Microfinance & Compliance',
    level: 'Intermediate',
    durationMinutes: 120,
    isMandatory: true,
    complianceDeadlineDays: 14,
    instructorName: 'Tanvir Hossain',
    instructorTitle: 'Head of Microfinance Capacity Building, BRAC',
    instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    rating: 4.96,
    reviewCount: 1480,
    enrolledCount: 12450,
    certificateEnabled: true,
    status: 'Published',
    tags: ['BRAC Microfinance', 'Client Protection', 'Compliance', 'Smart Campaign'],
    createdAt: '2025-01-05',
    targetDepartments: ['Microfinance & Financial Inclusion', 'Education & Youth Skills (BEP)', 'Health, Nutrition & Population', 'Climate Change & Disaster Management', 'Ultra-Poor Graduation', 'Gender, Justice & Diversity', 'Human Resources & Leadership'],
    modules: [
      {
        id: 'brac-mod-1',
        title: 'Core Principles of Responsible Financial Inclusion',
        durationMinutes: 45,
        lessons: [
          {
            id: 'brac-les-1-1',
            title: '1.1 The BRAC Village Organization (VO) Ecosystem',
            type: 'video',
            durationMinutes: 18,
            summary: 'Understanding the grassroots structure of Village Organizations, social cohesion, and member-centric micro-enterprise financing.',
            videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
            resources: [
              { title: 'BRAC_Microfinance_Field_Manual_2026.pdf', size: '3.8 MB', url: '#', type: 'PDF' },
              { title: 'Client_Protection_Checklist.pdf', size: '1.2 MB', url: '#', type: 'PDF' }
            ]
          },
          {
            id: 'brac-les-1-2',
            title: '1.2 Preventing Over-Indebtedness & Ethical Recovery Protocols',
            type: 'article',
            durationMinutes: 27,
            summary: 'Strict code of conduct prohibiting coercive collection, safeguarding client dignity, and leveraging credit bureau assessments.',
            contentHtml: `
              <h3 class="text-xl font-bold mb-3 text-tenant-700 dark:text-tenant-200">The 7 Universal Client Protection Standards</h3>
              <p class="mb-4 text-text-secondary leading-relaxed">BRAC is globally endorsed for client protection. Every field officer and branch manager is bound by strict ethical covenants preventing aggressive recovery, ensuring full pricing transparency, and maintaining confidential client records.</p>
              
              <div class="p-4 rounded-xl bg-tenant-50 dark:bg-tenant-200/10 border border-tenant-200 dark:border-tenant-200/20 mb-4">
                <h4 class="font-semibold text-tenant-600 dark:text-tenant-200 mb-1 flex items-center gap-2">
                  <span class="material-symbols-outlined text-sm">verified_user</span> Standard of Conduct
                </h4>
                <p class="text-sm text-text-secondary">Field workers must never accept gifts, must record all collections digitally at the Village Organization meeting in the client's presence, and provide immediate SMS receipts.</p>
              </div>
            `,
            resources: [
              { title: 'Ethical_Field_Practices.pdf', size: '890 KB', url: '#', type: 'PDF' }
            ]
          }
        ]
      },
      {
        id: 'brac-mod-2',
        title: 'Compliance Assessment & Certification Quiz',
        durationMinutes: 75,
        lessons: [
          {
            id: 'brac-les-2-1',
            title: '2.1 Microfinance Client Protection & Ethics Exam',
            type: 'quiz',
            durationMinutes: 25,
            summary: 'Mandatory 4-question assessment. Score at least 80% to earn the certified BRAC Client Protection credential.',
            passingScorePercent: 80,
            quizQuestions: [
              {
                id: 'bq1',
                question: 'What is the primary objective of BRAC’s Village Organization (VO) model?',
                options: [
                  'Maximizing short-term institutional revenue',
                  'Fostering peer solidarity, financial capability, and social empowerment',
                  'Replacing commercial bank lending entirely',
                  'Eliminating all local government health interventions'
                ],
                correctAnswerIndex: 1,
                explanation: 'VO meetings serve as community empowerment hubs uniting financial services with social awareness and collective problem-solving.',
                points: 25
              },
              {
                id: 'bq2',
                question: 'Under BRAC Client Protection standards, what action is strictly prohibited during collection?',
                options: [
                  'Issuing an electronic receipt via mobile POS',
                  'Any form of coercive, abusive, or intimidating recovery practices',
                  'Providing financial literacy counseling',
                  'Verifying national identity numbers'
                ],
                correctAnswerIndex: 1,
                explanation: 'Coercive collection or harassment violates BRAC fundamental ethos and leads to immediate termination and disciplinary action.',
                points: 25
              },
              {
                id: 'bq3',
                question: 'How does BRAC safeguard microfinance clients from debt distress?',
                options: [
                  'By lending without repayment schedules',
                  'Conducting thorough repayment capacity analysis and household cash-flow auditing',
                  'Charging hidden processing surcharges',
                  'Requiring physical gold collateral'
                ],
                correctAnswerIndex: 1,
                explanation: 'Strict debt-to-income and cash-flow evaluations prevent over-indebtedness across all household members.',
                points: 25
              },
              {
                id: 'bq4',
                question: 'What is the standard response if a client reports an operational grievance at the branch?',
                options: [
                  'Dismiss the inquiry if loan repayment is on time',
                  'Log into the official Grievance Redressal Mechanism (GRM) ticket system within 24 hours',
                  'Instruct the client to contact external media',
                  'Confiscate the passbook indefinitely'
                ],
                correctAnswerIndex: 1,
                explanation: 'All feedback is tracked in BRAC’s central GRM system with a 72-hour mandatory resolution window.',
                points: 25
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'course-brac-102',
    tenantId: 'tenant-brac',
    title: 'Ultra-Poor Graduation (UPG) & Sustainable Livelihoods Masterclass',
    subtitle: 'Proven holistic intervention to graduate extreme-poor households into self-reliance',
    description: 'Study the globally acclaimed BRAC Graduation Approach—combining productive asset transfers, consumption support, financial inclusion, intensive coaching, and healthcare access.',
    coverImage: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80',
    category: 'Ultra-Poor Graduation',
    level: 'Advanced',
    durationMinutes: 150,
    isMandatory: false,
    complianceDeadlineDays: 30,
    instructorName: 'Dr. Imran Matin',
    instructorTitle: 'Executive Director, BRAC Institute of Governance and Development (BIGD)',
    instructorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    rating: 4.98,
    reviewCount: 890,
    enrolledCount: 6300,
    certificateEnabled: true,
    status: 'Published',
    tags: ['UPG', 'Graduation Approach', 'Poverty Alleviation', 'Global Evidence'],
    createdAt: '2025-01-12',
    targetDepartments: ['Ultra-Poor Graduation', 'Microfinance & Financial Inclusion', 'Education & Youth Skills (BEP)'],
    modules: []
  },
  {
    id: 'course-brac-103',
    tenantId: 'tenant-brac',
    title: 'Play-Based Early Childhood Pedagogy (Play Labs)',
    subtitle: 'Empowering children through joyful, child-centered experiential learning',
    description: 'Equip educators and community tutors with playful learning methodologies, culturally contextual curriculum design, and social-emotional development metrics.',
    coverImage: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80',
    category: 'Education & Youth Skills',
    level: 'Beginner',
    durationMinutes: 90,
    isMandatory: false,
    instructorName: 'Nusrat Jahan',
    instructorTitle: 'Early Childhood Education Lead',
    instructorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
    rating: 4.92,
    reviewCount: 520,
    enrolledCount: 4100,
    certificateEnabled: true,
    status: 'Published',
    tags: ['Play Labs', 'Early Learning', 'Pedagogy', 'Inclusive Education'],
    createdAt: '2025-01-20',
    targetDepartments: ['Education & Youth Skills (BEP)'],
    modules: []
  },
  {
    id: 'course-lumina-101',
    tenantId: 'tenant-lumina',
    title: 'Spatial UI & Glassmorphism Design Engineering (2026)',
    subtitle: 'Building luminescent spatial canvases, frosted acrylic shaders & backdrop-filter architectures',
    description: 'Master the principles of next-generation glassmorphic human-computer interfaces: optical refraction physics, specular reflections, multi-layer ambient blur composition, WCAG AA accessibility contrast in translucent containers, and dynamic CSS variable shaders.',
    coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    category: 'Engineering',
    level: 'Advanced',
    durationMinutes: 135,
    isMandatory: true,
    complianceDeadlineDays: 14,
    instructorName: 'Aria Vance',
    instructorTitle: 'Principal Spatial Systems Architect, Lumina Labs',
    instructorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    rating: 4.99,
    reviewCount: 420,
    enrolledCount: 3150,
    certificateEnabled: true,
    status: 'Published',
    tags: ['Glassmorphism', 'Spatial UI', 'CSS Shaders', 'Neural Design'],
    createdAt: '2025-01-25',
    targetDepartments: ['Spatial UI & Generative Vision', 'Neural LLM Architecture', 'Quantum AI Systems'],
    modules: [
      {
        id: 'lum-mod-1',
        title: 'Glassmorphism Optical Principles & Shader Architecture',
        durationMinutes: 45,
        lessons: [
          {
            id: 'lum-les-1-1',
            title: '1.1 Optical Refraction, Depth Stacking & Frosted Acrylic Shaders',
            type: 'video',
            durationMinutes: 20,
            summary: 'Explore multi-layer backdrop-filter saturation and ambient gradient lighting.',
            videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4'
          },
          {
            id: 'lum-les-1-2',
            title: '1.2 Accessible Contrast & Text Luminance on Glass Surfaces',
            type: 'article',
            durationMinutes: 25,
            summary: 'Ensuring WCAG AA 4.5:1 contrast compliance with dynamic specular highlights.',
            contentHtml: '<h3 class="text-xl font-bold mb-3 text-cyan-600 dark:text-cyan-300">Glassmorphism Standards</h3><p class="text-text-secondary">True glassmorphism balances translucent elegance with flawless legibility...</p>'
          }
        ]
      }
    ]
  },
  {
    id: 'course-lumina-102',
    tenantId: 'tenant-lumina',
    title: 'Autonomous Multi-Agent AI & Neural Systems Architecture',
    subtitle: 'Orchestrating agent swarms, memory vectors, tool calling & real-time telemetry',
    description: 'Design robust autonomous agent workflows leveraging Gemini 2.5 Pro, function calling, persistent vector embeddings, and real-time streaming interfaces.',
    coverImage: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=800&q=80',
    category: 'AI & Data',
    level: 'Advanced',
    durationMinutes: 180,
    isMandatory: false,
    instructorName: 'Dr. Orion Sterling',
    instructorTitle: 'Chief AI Scientist, Lumina Spatial Labs',
    instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    rating: 4.96,
    reviewCount: 380,
    enrolledCount: 2840,
    certificateEnabled: true,
    status: 'Published',
    tags: ['Multi-Agent AI', 'Gemini', 'LLMOps', 'Vector Memory'],
    createdAt: '2025-02-01',
    targetDepartments: ['Neural LLM Architecture', 'Quantum AI Systems', 'Robotics Simulation'],
    modules: []
  },
  {
    id: 'course-sec-101',
    tenantId: 'tenant-acme',
    title: 'Cybersecurity & Zero Trust Architecture (2026)',
    subtitle: 'Mandatory enterprise security protocol, phishing defense & access token protection',
    description: 'Learn modern security principles including Zero Trust defense-in-depth, credential governance, multi-factor hardware keys, social engineering mitigation, and cloud infrastructure access management.',
    coverImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80',
    category: 'Compliance & Security',
    level: 'Intermediate',
    durationMinutes: 90,
    isMandatory: true,
    complianceDeadlineDays: 14,
    instructorName: 'Marcus Vance, CISSP',
    instructorTitle: 'Principal Security Architect',
    instructorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    rating: 4.9,
    reviewCount: 312,
    enrolledCount: 840,
    certificateEnabled: true,
    status: 'Published',
    tags: ['Security', 'Zero Trust', 'Compliance', 'SOC-2'],
    createdAt: '2025-01-10',
    targetDepartments: ['Engineering', 'Cloud & Security', 'Sales & Growth', 'Product Management', 'People & HR'],
    modules: [
      {
        id: 'mod-1',
        title: 'Core Zero Trust Architecture & Defense in Depth',
        durationMinutes: 30,
        lessons: [
          {
            id: 'les-1-1',
            title: '1.1 The Death of the Perimeter & Micro-segmentation',
            type: 'video',
            durationMinutes: 12,
            summary: 'Understanding why perimeter-based security fails in distributed cloud environments and how identity becomes the primary firewall perimeter.',
            videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
            resources: [
              { title: 'Zero_Trust_Implementation_Framework.pdf', size: '2.4 MB', url: '#', type: 'PDF' },
              { title: 'Enterprise_Credential_Matrix.xlsx', size: '640 KB', url: '#', type: 'Spreadsheet' }
            ]
          },
          {
            id: 'les-1-2',
            title: '1.2 Phishing, Session Hijacking & Hardware MFA',
            type: 'article',
            durationMinutes: 18,
            summary: 'Deep-dive into modern spear-phishing attack vectors, browser session cookie stealing, and why FIDO2/WebAuthn hardware security keys provide phishing-resistant authentication.',
            contentHtml: `
              <h3 class="text-xl font-bold mb-3 text-tenant-700 dark:text-tenant-200">The Modern Phishing Landscape</h3>
              <p class="mb-4 text-text-secondary leading-relaxed">Traditional SMS and TOTP authenticator app codes are increasingly vulnerable to Adversary-in-the-Middle (AitM) reverse proxy kits such as Evilginx. Attackers proxy legitimate login pages, intercepting both passwords and session session tokens in real time.</p>
              
              <div class="p-4 rounded-xl bg-tenant-50 dark:bg-tenant-200/10 border border-tenant-200 dark:border-tenant-200/20 mb-4">
                <h4 class="font-semibold text-tenant-600 dark:text-tenant-200 mb-1 flex items-center gap-2">
                  <span class="material-symbols-outlined text-sm">shield</span> Key Takeaway: FIDO2 / WebAuthn
                </h4>
                <p class="text-sm text-text-secondary">Hardware keys cryptographically bind the authentication signature to the exact origin domain (e.g. <code>academy.acme.com</code>), making phishing mathematically impossible even if the user clicks a deceptive link.</p>
              </div>

              <h3 class="text-xl font-bold mb-3 mt-6 text-tenant-700 dark:text-tenant-200">Emergency Protocol: Compromised Session</h3>
              <ul class="list-disc pl-6 space-y-2 text-text-secondary mb-4">
                <li>Immediately revoke all active OAuth & SSO sessions via the security dashboard.</li>
                <li>Trigger an emergency password rotation and register a new security key.</li>
                <li>Report the incident to <code>security-ops@acme.com</code> with complete browser header dumps.</li>
              </ul>
            `,
            resources: [
              { title: 'Phishing_Incident_Response_Playbook.pdf', size: '1.1 MB', url: '#', type: 'PDF' }
            ]
          }
        ]
      },
      {
        id: 'mod-2',
        title: 'Interactive Assessment & Certification Quiz',
        durationMinutes: 60,
        lessons: [
          {
            id: 'les-2-1',
            title: '2.1 Security & Zero Trust Knowledge Assessment',
            type: 'quiz',
            durationMinutes: 20,
            summary: 'Mandatory 4-question assessment. You must score at least 75% to achieve certification and maintain organizational compliance.',
            passingScorePercent: 75,
            quizQuestions: [
              {
                id: 'q1',
                question: 'What is the fundamental tenet of a Zero Trust Architecture (ZTA)?',
                options: [
                  'Trust all internal network traffic once behind the corporate VPN',
                  'Never trust, always verify every request regardless of origin',
                  'Only encrypt external communications while leaving internal APIs unauthenticated',
                  'Rely strictly on 8-character alphanumeric passwords changed monthly'
                ],
                correctAnswerIndex: 1,
                explanation: 'Zero Trust assumes the network is hostile and mandates strict identity verification, least privilege, and continuous telemetry on every single transaction.',
                points: 25
              },
              {
                id: 'q2',
                question: 'Why are FIDO2/WebAuthn hardware tokens resistant to reverse-proxy phishing attacks (e.g. AitM)?',
                options: [
                  'They produce a 12-digit PIN that changes every 10 seconds',
                  'They cryptographically bind challenge responses to the verified browser origin URL',
                  'They block all incoming traffic at the operating system firewall level',
                  'They require manual approval from a security administrator for every login'
                ],
                correctAnswerIndex: 1,
                explanation: 'WebAuthn protocol binds the cryptographic assertion to the browser-verified origin, preventing deceptive phishing proxies from reusing credentials.',
                points: 25
              },
              {
                id: 'q3',
                question: 'If you receive an urgent Slack message from an executive asking for a gift card purchase or confidential API token, what should you do?',
                options: [
                  'Fulfill the request immediately to avoid delaying company operations',
                  'Post the API credentials in a private Slack channel with auto-delete enabled',
                  'Verify through a secondary out-of-band communication channel and notify SecOps',
                  'Reply with dummy credentials to see if they are a real executive'
                ],
                correctAnswerIndex: 2,
                explanation: 'Executive impersonation via business email/chat compromise requires out-of-band verification and prompt incident escalation.',
                points: 25
              },
              {
                id: 'q4',
                question: 'What is the recommended protocol when an engineer detects an accidental API secret commit to a Git repository?',
                options: [
                  'Delete the commit with git push --force and tell no one',
                  'Immediately rotate/revoke the compromised secret in the cloud provider, then audit logs',
                  'Wait until the end of the sprint to rotate credentials in production',
                  'Change the file name in the repository so scanners cannot find it'
                ],
                correctAnswerIndex: 1,
                explanation: 'Secrets exposed in version control must be treated as instantly compromised. Immediate revocation and log audit are non-negotiable.',
                points: 25
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'course-cloud-202',
    tenantId: 'tenant-acme',
    title: 'Cloud Native Microservices & Kubernetes in Production',
    subtitle: 'Container orchestration, Service Mesh, CI/CD pipelines and resilience patterns',
    description: 'Master Kubernetes orchestration, Istio service mesh, distributed tracing with OpenTelemetry, Helm chart package management, and zero-downtime blue/green deployment strategies.',
    coverImage: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=800&q=80',
    category: 'Engineering',
    level: 'Advanced',
    durationMinutes: 240,
    isMandatory: false,
    instructorName: 'Dr. Elena Rostova',
    instructorTitle: 'VP of Cloud Infrastructure',
    instructorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    rating: 4.85,
    reviewCount: 184,
    enrolledCount: 420,
    certificateEnabled: true,
    status: 'Published',
    tags: ['Kubernetes', 'Cloud', 'DevOps', 'Go'],
    createdAt: '2025-02-01',
    targetDepartments: ['Engineering', 'Cloud & Security'],
    modules: [
      {
        id: 'mod-c1',
        title: 'Container Orchestration & Pod Lifecycle',
        durationMinutes: 60,
        lessons: [
          {
            id: 'les-c1-1',
            title: '1.1 Pod Scheduling, Affinity & Topology Spread',
            type: 'video',
            durationMinutes: 25,
            summary: 'Detailed inspection of the kube-scheduler, node affinity rules, and balancing workloads across multi-region availability zones.',
            videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4'
          },
          {
            id: 'les-c1-2',
            title: '1.2 Helm 3 & GitOps Workflow with ArgoCD',
            type: 'article',
            durationMinutes: 35,
            summary: 'Declarative Kubernetes continuous deployment utilizing ArgoCD, repository webhooks, and automated drift reconciliation.',
            contentHtml: `
              <h3 class="text-xl font-bold mb-3 text-tenant-700 dark:text-tenant-200">The GitOps Operating Model</h3>
              <p class="mb-4 text-text-secondary leading-relaxed">GitOps treats Git as the single source of truth for declarative infrastructure and applications. ArgoCD runs in-cluster and continuously compares desired state against live cluster status.</p>
              <div class="p-4 bg-base-300 rounded-xl font-mono text-sm mb-4">
                apiVersion: argoproj.io/v1alpha1<br>
                kind: Application<br>
                metadata:<br>
                &nbsp;&nbsp;name: production-microservices<br>
                spec:<br>
                &nbsp;&nbsp;destination:<br>
                &nbsp;&nbsp;&nbsp;&nbsp;server: https://kubernetes.default.svc
              </div>
            `
          }
        ]
      }
    ]
  },
  {
    id: 'course-hipaa-303',
    tenantId: 'tenant-apexhealth',
    title: 'HIPAA & Clinical Patient Data Privacy Standards',
    subtitle: 'Comprehensive compliance protocol for clinicians, EHR data handlers & nurses',
    description: 'Mandatory clinical training covering HIPAA Privacy Rule, Security Rule, Protected Health Information (PHI) safeguards, breach notification procedures, and telehealth encryption standards.',
    coverImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80',
    category: 'Healthcare',
    level: 'Beginner',
    durationMinutes: 75,
    isMandatory: true,
    complianceDeadlineDays: 7,
    instructorName: 'Dr. Sarah Jenkins, MD',
    instructorTitle: 'Chief Compliance & Patient Safety Officer',
    instructorAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=150&q=80',
    rating: 4.95,
    reviewCount: 890,
    enrolledCount: 1980,
    certificateEnabled: true,
    status: 'Published',
    tags: ['HIPAA', 'Healthcare', 'Compliance', 'Patient Privacy'],
    createdAt: '2024-12-01',
    targetDepartments: ['Emergency Medicine', 'Surgical Staff', 'Nursing & ICU', 'Pharmacy', 'Clinical Compliance'],
    modules: [
      {
        id: 'mod-h1',
        title: 'HIPAA Essentials & PHI Identifiers',
        durationMinutes: 45,
        lessons: [
          {
            id: 'les-h1-1',
            title: '1.1 The 18 Direct Identifiers of Protected Health Information',
            type: 'article',
            durationMinutes: 20,
            summary: 'Recognizing all 18 identifiers under HIPAA including medical record numbers, biometric identifiers, device serial numbers, and geographic subdivisions.',
            contentHtml: `<p class="text-text-secondary">Never share patient records over unencrypted communication channels...</p>`
          },
          {
            id: 'les-h1-2',
            title: '1.2 Clinical HIPAA Mastery Assessment',
            type: 'quiz',
            durationMinutes: 25,
            summary: 'Evaluate clinical compliance scenarios and breach reporting rules.',
            passingScorePercent: 80,
            quizQuestions: [
              {
                id: 'qh1',
                question: 'Which of the following is considered Protected Health Information (PHI) under HIPAA?',
                options: [
                  'De-identified aggregate statistical health trends without patient markers',
                  'Patient discharge summary containing medical record number and admission date',
                  'Hospital cafeteria menu schedule',
                  'Public medical dictionary definitions'
                ],
                correctAnswerIndex: 1,
                explanation: 'Any health data linked with patient identifiers (dates, MRNs, names) constitutes PHI.',
                points: 50
              },
              {
                id: 'qh2',
                question: 'Under the HIPAA Breach Notification Rule, within what timeframe must covered entities notify affected individuals following discovery of a major breach?',
                options: [
                  'Within 60 calendar days without unreasonable delay',
                  'Within 1 year during annual audit review',
                  'Notification is not required if fewer than 10,000 individuals are impacted',
                  'Only if requested by local news agencies'
                ],
                correctAnswerIndex: 0,
                explanation: 'Covered entities must notify affected individuals within 60 calendar days of breach discovery.',
                points: 50
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'course-ai-404',
    tenantId: 'tenant-innovate',
    title: 'Generative AI Architecture & Autonomous Agents',
    subtitle: 'Building production LLM pipelines, RAG systems, Tool Calling & Multi-Agent Teams',
    description: 'Practical engineering guide to designing scalable generative AI systems: vector indexing with hybrid search, context compression, function-calling workflows, and self-correcting agent loops.',
    coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    category: 'AI & Data',
    level: 'Advanced',
    durationMinutes: 180,
    isMandatory: false,
    instructorName: 'Prof. Alex Chen, PhD',
    instructorTitle: 'AI Research Director',
    instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    rating: 4.98,
    reviewCount: 142,
    enrolledCount: 165,
    certificateEnabled: true,
    status: 'Published',
    tags: ['LLM', 'AI Agents', 'RAG', 'Python', 'Vector DB'],
    createdAt: '2025-01-22',
    targetDepartments: ['Deep Learning', 'Prompt Engineering', 'MLOps Infrastructure', 'Autonomous Agents'],
    modules: [
      {
        id: 'mod-ai-1',
        title: 'Retrieval Augmented Generation (RAG) Architecture',
        durationMinutes: 90,
        lessons: [
          {
            id: 'les-ai-1-1',
            title: '1.1 Chunking Strategies & Vector Indexing',
            type: 'video',
            durationMinutes: 30,
            summary: 'Comparing recursive character splitting vs semantic AST chunking for high recall in domain-specific technical corpora.',
            videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4'
          }
        ]
      }
    ]
  },
  {
    id: 'course-aml-505',
    tenantId: 'tenant-finedge',
    title: 'Anti-Money Laundering (AML) & Financial Crime Prevention',
    subtitle: 'BSA/AML regulatory compliance, suspicious activity reporting (SAR) & KYC audits',
    description: 'Learn regulatory compliance frameworks, detecting illicit financial structuring, international transaction sanctions screening, customer due diligence (CDD), and FinCEN SAR filing protocols.',
    coverImage: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=800&q=80',
    category: 'Finance',
    level: 'Intermediate',
    durationMinutes: 110,
    isMandatory: true,
    complianceDeadlineDays: 10,
    instructorName: 'Victoria Sterling, CAMS',
    instructorTitle: 'Chief Anti-Money Laundering Officer',
    instructorAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
    rating: 4.88,
    reviewCount: 340,
    enrolledCount: 470,
    certificateEnabled: true,
    status: 'Published',
    tags: ['Finance', 'AML', 'Banking', 'FinCEN', 'Compliance'],
    createdAt: '2025-01-05',
    targetDepartments: ['Investment Banking', 'AML Compliance', 'Risk Management', 'Wealth Advisors', 'Retail Banking'],
    modules: [
      {
        id: 'mod-aml-1',
        title: 'AML Red Flags & Transaction Monitoring',
        durationMinutes: 60,
        lessons: [
          {
            id: 'les-aml-1-1',
            title: '1.1 Structuring & Layering Detection Techniques',
            type: 'article',
            durationMinutes: 25,
            summary: 'Identifying suspicious smurfing patterns, rapid account movement, and shell company transaction indicators.',
            contentHtml: `<p class="text-text-secondary">Financial institutions must file a Suspicious Activity Report (SAR) whenever suspicious transaction anomalies are identified...</p>`
          }
        ]
      }
    ]
  }
];

const INITIAL_USERS: User[] = [
  // BRAC Users
  {
    id: 'usr-brac-1',
    tenantId: 'tenant-brac',
    name: 'Farhana Ahmed',
    email: 'farhana.ahmed@brac.net',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
    role: 'tenant_admin',
    department: 'Human Resources & Leadership',
    enrolledCourses: ['course-brac-101', 'course-brac-102'],
    completedCourses: ['course-brac-101'],
    earnedCertificates: ['cert-brac-101'],
    points: 4850,
    badges: ['Chief Learning Officer', 'BRAC Master Architect', 'Client Protection Steward'],
    lastActive: 'Just now',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-brac-2',
    tenantId: 'tenant-brac',
    name: 'Tanvir Hossain',
    email: 'tanvir.h@brac.net',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    role: 'instructor',
    department: 'Microfinance & Financial Inclusion',
    enrolledCourses: ['course-brac-101'],
    completedCourses: ['course-brac-101'],
    earnedCertificates: ['cert-brac-101'],
    points: 3900,
    badges: ['Master Field Trainer', 'Financial Inclusion Lead'],
    lastActive: '12 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-brac-3',
    tenantId: 'tenant-brac',
    name: 'Nusrat Jahan',
    email: 'nusrat.jahan@brac.net',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Education & Youth Skills (BEP)',
    enrolledCourses: ['course-brac-101', 'course-brac-103'],
    completedCourses: ['course-brac-101'],
    earnedCertificates: ['cert-brac-101'],
    points: 2150,
    badges: ['Play Labs Champion', 'Rapid Certified'],
    lastActive: '25 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-brac-4',
    tenantId: 'tenant-brac',
    name: 'Arifur Rahman',
    email: 'arifur.r@brac.net',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Ultra-Poor Graduation',
    enrolledCourses: ['course-brac-101', 'course-brac-102'],
    completedCourses: [],
    earnedCertificates: [],
    points: 820,
    badges: ['UPG Field Associate'],
    lastActive: '1 hour ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-brac-quick-1',
    tenantId: 'tenant-brac',
    name: 'Tariq Al-Amin',
    email: 'tariq.alamin@brac.net',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
    role: 'instructor',
    department: 'Digital Financial Literacy',
    enrolledCourses: [],
    completedCourses: [],
    earnedCertificates: [],
    points: 120,
    badges: [],
    lastActive: '10 mins ago',
    status: 'Active',
    complianceStatus: 'At Risk',
    isProfileComplete: false,
    incompleteReason: 'Quick-added from Course Creator: Missing bio and faculty credentials',
    instructorId: 'inst-003'
  },
  {
    id: 'usr-brac-quick-2',
    tenantId: 'tenant-brac',
    name: 'Shamima Akter',
    email: 'shamima.akter@brac.net',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Education & Youth Skills (BEP)',
    enrolledCourses: [],
    completedCourses: [],
    earnedCertificates: [],
    points: 50,
    badges: [],
    lastActive: '1 day ago',
    status: 'Active',
    complianceStatus: 'Compliant',
    isProfileComplete: false,
    incompleteReason: 'Quick-added from Course Creator: Missing bio and content specialization',
    authorId: 'auth-004'
  },
  // Lumina Spatial Labs (Glassmorphism LMS Users)
  {
    id: 'usr-lum-1',
    tenantId: 'tenant-lumina',
    name: 'Aria Vance',
    email: 'aria.admin@lumina-glass.io',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    role: 'tenant_admin',
    department: 'Spatial UI & Generative Vision',
    enrolledCourses: ['course-lumina-101', 'course-lumina-102'],
    completedCourses: ['course-lumina-101'],
    earnedCertificates: ['cert-lum-101'],
    points: 5400,
    badges: ['Spatial Glass Pioneer', 'Neural UI Architect', 'Chief Vision Officer'],
    lastActive: 'Just now',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-lum-2',
    tenantId: 'tenant-lumina',
    name: 'Dr. Orion Sterling',
    email: 'orion.s@lumina-glass.io',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    role: 'instructor',
    department: 'Neural LLM Architecture',
    enrolledCourses: ['course-lumina-102'],
    completedCourses: ['course-lumina-102'],
    earnedCertificates: ['cert-lum-102'],
    points: 4320,
    badges: ['Multi-Agent Maestro', 'Quantum Systems Fellow'],
    lastActive: '8 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-lum-3',
    tenantId: 'tenant-lumina',
    name: 'Kaelen Thorne',
    email: 'kaelen.t@lumina-glass.io',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Quantum AI Systems',
    enrolledCourses: ['course-lumina-101'],
    completedCourses: ['course-lumina-101'],
    earnedCertificates: ['cert-lum-101'],
    points: 2950,
    badges: ['Glass Shader Master', 'Fast Learner'],
    lastActive: '14 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  // Acme Corp Users
  {
    id: 'usr-acme-1',
    tenantId: 'tenant-acme',
    name: 'Clara Oswald',
    email: 'clara.admin@acme.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    role: 'tenant_admin',
    department: 'People & HR',
    enrolledCourses: ['course-sec-101'],
    completedCourses: ['course-sec-101'],
    earnedCertificates: ['cert-101'],
    points: 1250,
    badges: ['Security Champion', 'Tenant Admin Ace'],
    lastActive: '10 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-acme-2',
    tenantId: 'tenant-acme',
    name: 'David Kim',
    email: 'david.kim@acme.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Engineering',
    enrolledCourses: ['course-sec-101', 'course-cloud-202'],
    completedCourses: ['course-sec-101'],
    earnedCertificates: ['cert-102'],
    points: 840,
    badges: ['Cloud Architect', 'Early Finisher'],
    lastActive: '1 hour ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-acme-3',
    tenantId: 'tenant-acme',
    name: 'Sophia Rodriguez',
    email: 'sophia.r@acme.com',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Sales & Growth',
    enrolledCourses: ['course-sec-101'],
    completedCourses: [],
    earnedCertificates: [],
    points: 210,
    badges: ['New Explorer'],
    lastActive: '3 days ago',
    status: 'Active',
    complianceStatus: 'At Risk'
  },
  {
    id: 'usr-acme-4',
    tenantId: 'tenant-acme',
    name: 'Marcus Vance',
    email: 'marcus.vance@acme.com',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    role: 'instructor',
    department: 'Cloud & Security',
    enrolledCourses: ['course-sec-101'],
    completedCourses: ['course-sec-101'],
    earnedCertificates: [],
    points: 3400,
    badges: ['Master Instructor', 'Content Creator'],
    lastActive: '25 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  // Apex Health Users
  {
    id: 'usr-apex-1',
    tenantId: 'tenant-apexhealth',
    name: 'Dr. Sarah Jenkins',
    email: 'dr.jenkins@apexhealth.org',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=150&q=80',
    role: 'tenant_admin',
    department: 'Clinical Compliance',
    enrolledCourses: ['course-hipaa-303'],
    completedCourses: ['course-hipaa-303'],
    earnedCertificates: ['cert-301'],
    points: 2800,
    badges: ['HIPAA Master', 'Clinical Safety Lead'],
    lastActive: '5 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-apex-2',
    tenantId: 'tenant-apexhealth',
    name: 'Nurse Emily Watson',
    email: 'e.watson@apexhealth.org',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Nursing & ICU',
    enrolledCourses: ['course-hipaa-303'],
    completedCourses: ['course-hipaa-303'],
    earnedCertificates: ['cert-302'],
    points: 920,
    badges: ['Patient Guardian'],
    lastActive: '2 hours ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  },
  {
    id: 'usr-apex-3',
    tenantId: 'tenant-apexhealth',
    name: 'Dr. Robert Torres',
    email: 'r.torres@apexhealth.org',
    avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=150&q=80',
    role: 'learner',
    department: 'Emergency Medicine',
    enrolledCourses: ['course-hipaa-303'],
    completedCourses: [],
    earnedCertificates: [],
    points: 100,
    badges: [],
    lastActive: '6 days ago',
    status: 'Active',
    complianceStatus: 'Overdue'
  },
  // Stanford Tech Users
  {
    id: 'usr-stanford-1',
    tenantId: 'tenant-stanford',
    name: 'Prof. Katherine Bell',
    email: 'kbell@stanfordtech.edu',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    role: 'tenant_admin',
    department: 'Computer Science',
    enrolledCourses: [],
    completedCourses: [],
    earnedCertificates: [],
    points: 4100,
    badges: ['Academic Dean'],
    lastActive: '12 mins ago',
    status: 'Active',
    complianceStatus: 'Compliant'
  }
];

const INITIAL_ENROLLMENTS: CourseEnrollment[] = [
  {
    id: 'enr-brac-1',
    tenantId: 'tenant-brac',
    userId: 'usr-brac-3', // Nusrat Jahan
    courseId: 'course-brac-101',
    progressPercent: 78,
    completedLessonIds: ['brac-les-1-1', 'brac-les-1-2'],
    quizScores: { 'brac-les-1-1': 100 },
    status: 'in_progress',
    startedAt: '2025-02-05T09:00:00Z',
    lastAccessedLessonId: 'brac-les-2-1'
  },
  {
    id: 'enr-brac-2-nj',
    tenantId: 'tenant-brac',
    userId: 'usr-brac-3', // Nusrat Jahan
    courseId: 'course-brac-102',
    progressPercent: 50,
    completedLessonIds: ['brac-les-2-1'],
    quizScores: {},
    status: 'in_progress',
    startedAt: '2025-02-10T10:00:00Z',
    lastAccessedLessonId: 'brac-les-2-2'
  },
  {
    id: 'enr-brac-3-nj',
    tenantId: 'tenant-brac',
    userId: 'usr-brac-3', // Nusrat Jahan
    courseId: 'course-brac-103',
    progressPercent: 35,
    completedLessonIds: [],
    quizScores: {},
    status: 'in_progress',
    startedAt: '2025-02-12T11:00:00Z'
  },
  {
    id: 'enr-brac-4-nj',
    tenantId: 'tenant-brac',
    userId: 'usr-brac-3', // Nusrat Jahan
    courseId: 'course-sec-101',
    progressPercent: 65,
    completedLessonIds: ['les-1-1'],
    quizScores: {},
    status: 'in_progress',
    startedAt: '2025-02-14T15:00:00Z'
  },
  {
    id: 'enr-brac-2',
    tenantId: 'tenant-brac',
    userId: 'usr-brac-4', // Arifur Rahman
    courseId: 'course-brac-101',
    progressPercent: 50,
    completedLessonIds: ['brac-les-1-1'],
    quizScores: {},
    status: 'in_progress',
    startedAt: '2025-02-14T10:00:00Z',
    lastAccessedLessonId: 'brac-les-1-2'
  },
  {
    id: 'enr-1',
    tenantId: 'tenant-acme',
    userId: 'usr-acme-2', // David Kim
    courseId: 'course-sec-101',
    progressPercent: 100,
    completedLessonIds: ['les-1-1', 'les-1-2', 'les-2-1'],
    quizScores: { 'les-2-1': 100 },
    status: 'completed',
    startedAt: '2025-02-10T09:00:00Z',
    completedAt: '2025-02-10T10:45:00Z'
  },
  {
    id: 'enr-2',
    tenantId: 'tenant-acme',
    userId: 'usr-acme-2', // David Kim
    courseId: 'course-cloud-202',
    progressPercent: 50,
    completedLessonIds: ['les-c1-1'],
    quizScores: {},
    status: 'in_progress',
    startedAt: '2025-02-14T14:30:00Z',
    lastAccessedLessonId: 'les-c1-2'
  },
  {
    id: 'enr-3',
    tenantId: 'tenant-acme',
    userId: 'usr-acme-3', // Sophia Rodriguez
    courseId: 'course-sec-101',
    progressPercent: 33,
    completedLessonIds: ['les-1-1'],
    quizScores: {},
    status: 'in_progress',
    startedAt: '2025-02-12T11:20:00Z',
    dueDate: '2025-02-26T23:59:59Z'
  }
];

const INITIAL_CERTIFICATES: Certificate[] = [
  {
    id: 'cert-brac-101',
    tenantId: 'tenant-brac',
    tenantName: 'BRAC',
    tenantLogo: 'https://freelogopng.com/images/all_img/1679820004brac-icon.png',
    userId: 'usr-brac-1',
    userName: 'Farhana Ahmed',
    userEmail: 'farhana.ahmed@brac.net',
    courseId: 'course-brac-101',
    courseTitle: 'BRAC Microfinance Operations & Client Protection Principles (2026)',
    category: 'Microfinance & Compliance',
    issuedDate: '2025-02-05',
    verificationCode: 'BRAC-MF-2026-89410',
    gradeScore: 100,
    instructorName: 'Tanvir Hossain',
    expiryDate: '2027-02-05'
  },
  {
    id: 'cert-brac-102',
    tenantId: 'tenant-brac',
    tenantName: 'BRAC',
    tenantLogo: 'https://freelogopng.com/images/all_img/1679820004brac-icon.png',
    userId: 'usr-brac-3',
    userName: 'Nusrat Jahan',
    userEmail: 'nusrat.jahan@brac.net',
    courseId: 'course-brac-101',
    courseTitle: 'BRAC Microfinance Operations & Client Protection Principles (2026)',
    category: 'Microfinance & Compliance',
    issuedDate: '2025-02-05',
    verificationCode: 'BRAC-MF-2026-89411',
    gradeScore: 98,
    instructorName: 'Tanvir Hossain',
    expiryDate: '2027-02-05'
  },
  {
    id: 'cert-lum-101',
    tenantId: 'tenant-lumina',
    tenantName: 'Lumina Spatial Labs',
    tenantLogo: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=200&q=80',
    userId: 'usr-lum-1',
    userName: 'Aria Vance',
    userEmail: 'aria.admin@lumina-glass.io',
    courseId: 'course-lumina-101',
    courseTitle: 'Spatial UI & Glassmorphism Design Engineering (2026)',
    category: 'Engineering',
    issuedDate: '2025-02-08',
    verificationCode: 'LUM-GLASS-2026-77341',
    gradeScore: 100,
    instructorName: 'Aria Vance',
    expiryDate: '2028-02-08'
  },
  {
    id: 'cert-101',
    tenantId: 'tenant-acme',
    tenantName: 'Acme Global Enterprise',
    tenantLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
    userId: 'usr-acme-1',
    userName: 'Clara Oswald',
    userEmail: 'clara.admin@acme.com',
    courseId: 'course-sec-101',
    courseTitle: 'Cybersecurity & Zero Trust Architecture (2026)',
    category: 'Compliance & Security',
    issuedDate: '2025-02-08',
    verificationCode: 'ACM-SEC-2026-98421',
    gradeScore: 98,
    instructorName: 'Marcus Vance, CISSP',
    expiryDate: '2027-02-08'
  },
  {
    id: 'cert-102',
    tenantId: 'tenant-acme',
    tenantName: 'Acme Global Enterprise',
    tenantLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
    userId: 'usr-acme-2',
    userName: 'David Kim',
    userEmail: 'david.kim@acme.com',
    courseId: 'course-sec-101',
    courseTitle: 'Cybersecurity & Zero Trust Architecture (2026)',
    category: 'Compliance & Security',
    issuedDate: '2025-02-10',
    verificationCode: 'ACM-SEC-2026-41908',
    gradeScore: 100,
    instructorName: 'Marcus Vance, CISSP',
    expiryDate: '2027-02-10'
  },
  {
    id: 'cert-301',
    tenantId: 'tenant-apexhealth',
    tenantName: 'Apex Health System',
    tenantLogo: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=200&q=80',
    userId: 'usr-apex-1',
    userName: 'Dr. Sarah Jenkins',
    userEmail: 'dr.jenkins@apexhealth.org',
    courseId: 'course-hipaa-303',
    courseTitle: 'HIPAA & Clinical Patient Data Privacy Standards',
    category: 'Healthcare',
    issuedDate: '2025-01-18',
    verificationCode: 'APX-MED-2025-11042',
    gradeScore: 100,
    instructorName: 'Dr. Sarah Jenkins, MD',
    expiryDate: '2026-01-18'
  }
];

const INITIAL_WEBINARS: LiveWebinar[] = [
  {
    id: 'web-brac-1',
    tenantId: 'tenant-brac',
    title: 'Sir Fazle Hasan Abed Memorial Lecture: Scaling Frugal Innovation & Human Dignity',
    description: 'Annual global leadership symposium exploring community empowerment at scale and systemic social change across 11 countries.',
    instructor: 'Asif Saleh (Executive Director, BRAC)',
    instructorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    scheduledAt: '2026-01-15T15:00:00Z',
    durationMinutes: 90,
    attendeeCount: 1840,
    maxAttendees: 5000,
    platform: 'BRAC Digital Stage (WebRTC)',
    status: 'Upcoming',
    joinUrl: '#'
  },
  {
    id: 'web-brac-2',
    tenantId: 'tenant-brac',
    title: '2026 Microfinance Digital Transformation & Climate Risk Shielding',
    description: 'Interactive session exploring digital wallets, agricultural insurance, and cyclone-resilient loan restructuring.',
    instructor: 'Tanvir Hossain',
    instructorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    scheduledAt: '2026-02-18T11:00:00Z',
    durationMinutes: 60,
    attendeeCount: 780,
    maxAttendees: 2000,
    platform: 'BRAC Digital Stage (WebRTC)',
    status: 'Upcoming',
    joinUrl: '#'
  },
  {
    id: 'web-1',
    tenantId: 'tenant-acme',
    title: 'Zero-Day Incident Response & Live Threat Hunting',
    description: 'Interactive live simulation investigating malware persistence mechanisms and live memory forensics.',
    instructor: 'Marcus Vance',
    instructorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    scheduledAt: '2026-02-05T18:00:00Z',
    durationMinutes: 60,
    attendeeCount: 142,
    maxAttendees: 500,
    platform: 'Built-in WebRTC',
    status: 'Upcoming',
    joinUrl: '#'
  },
  {
    id: 'web-2',
    tenantId: 'tenant-acme',
    title: 'Q1 2026 Engineering All-Hands: AI Agent Integration',
    description: 'Quarterly review of production microservices migration and enterprise AI tooling.',
    instructor: 'Dr. Elena Rostova',
    instructorAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    scheduledAt: '2026-03-12T17:00:00Z',
    durationMinutes: 90,
    attendeeCount: 285,
    maxAttendees: 1000,
    platform: 'Zoom',
    status: 'Upcoming',
    joinUrl: '#'
  },
  {
    id: 'web-3',
    tenantId: 'tenant-apexhealth',
    title: 'Clinical Telehealth Security & EHR Audit Updates',
    description: 'Mandatory clinical safety session for hospital department heads and senior nursing supervisors.',
    instructor: 'Dr. Sarah Jenkins',
    instructorAvatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=150&q=80',
    scheduledAt: '2026-03-08T15:00:00Z',
    durationMinutes: 45,
    attendeeCount: 410,
    maxAttendees: 1000,
    platform: 'Teams',
    status: 'Upcoming',
    joinUrl: '#'
  }
];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1',
    tenantId: 'tenant-acme',
    tenantName: 'Acme Global Enterprise',
    actor: 'Clara Oswald',
    actorRole: 'Tenant Admin',
    action: 'Mandatory Course Assignment',
    target: 'Cybersecurity & Zero Trust Architecture (2026) -> Sales Dept',
    timestamp: '15 mins ago',
    severity: 'info',
    ipAddress: '192.0.2.45'
  },
  {
    id: 'log-2',
    tenantId: 'tenant-acme',
    tenantName: 'Acme Global Enterprise',
    actor: 'David Kim',
    actorRole: 'Learner',
    action: 'Certificate Earned (Grade: 100%)',
    target: 'Cybersecurity & Zero Trust (ACM-SEC-2026-41908)',
    timestamp: '1 hour ago',
    severity: 'success',
    ipAddress: '198.51.100.12'
  },
  {
    id: 'log-3',
    tenantId: 'tenant-acme',
    tenantName: 'Acme Global Enterprise',
    actor: 'Super Admin',
    actorRole: 'Platform Super Admin',
    action: 'Tenant Quota Expansion',
    target: 'Seats increased 1000 -> 1200',
    timestamp: '4 hours ago',
    severity: 'warning',
    ipAddress: '203.0.113.88'
  },
  {
    id: 'log-4',
    tenantId: 'tenant-apexhealth',
    tenantName: 'Apex Health System',
    actor: 'Dr. Sarah Jenkins',
    actorRole: 'Tenant Admin',
    action: 'Automated Compliance Reminder Sent',
    target: '34 Overdue Hospital Personnel',
    timestamp: '6 hours ago',
    severity: 'info',
    ipAddress: '198.51.100.74'
  }
];

const INITIAL_LMS_INSTANCES: LmsInstance[] = [
  {
    id: 'LMS-1972-01',
    organizationId: 'tenant-brac',
    organizationNumericId: '1972',
    organizationName: 'BRAC',
    status: 'Active',
    isDraft: false,
    createdAt: '2024-03-01',
    updatedAt: '2024-03-01',
    createdBy: 'System Admin',
    basicInfo: {
      lmsName: 'LLD LMS',
      programmeDepartment: 'BRAC Learning Academy',
      summary: 'Centralized enterprise learning management system managing staff certifications, skill pathways, and workforce education.',
      goal: 'Empower and certify over 45,000+ staff members and community leaders with modern, accessible skills.',
      lmsType: 'Public',
      urlDomain: 'learn.brac.net',
      timezone: 'Asia/Dhaka',
      logo: {
        url: 'https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=200&q=80',
        fileName: 'brac-mf-logo.png'
      }
    },
    resources: {
      databaseSizeGb: 200,
      fileStorageGb: 600,
      usageAlertThresholdPct: 85
    },
    admins: [
      {
        name: 'Tanvir Hossain',
        email: 'tanvir.admin@brac.net',
        contactNumber: '01711002233',
        role: 'LMS Admin',
        invitationStatus: 'accepted'
      }
    ],
    branding: {
      primaryColor: '#EC008C', // 100% Pantone Magenta (BRAC Pink Standard)
      accentColor: '#C40072',  // Deep Magenta Complement
      tagline: 'Digitized Microfinance & Client Protection Compliance',
      bannerUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://freelogopng.com/images/all_img/1679820004brac-icon.png',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'Okta'
    },
    layoutPreferences: {
      navigationMode: 'sidebar',
      headerDensity: 'comfortable',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  },
  {
    id: 'LMS-1972-02',
    organizationId: 'tenant-brac',
    organizationNumericId: '1972',
    organizationName: 'BRAC',
    status: 'Active',
    isDraft: false,
    createdAt: '2024-06-15',
    updatedAt: '2024-06-15',
    createdBy: 'Tanvir Hossain',
    basicInfo: {
      lmsName: 'BRAC Ultra-Poor Graduation Academy',
      programmeDepartment: 'Ultra-Poor Graduation',
      summary: 'Global learning hub for researchers, coaches, and development practitioners mastering the 24-month multidimensional graduation methodology.',
      goal: 'Scale evidence-based poverty graduation interventions globally through interactive masterclasses and field assessment rubrics.',
      lmsType: 'Public',
      urlDomain: 'upg-academy.learn.brac.net',
      timezone: 'Asia/Dhaka',
      logo: {
        url: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=200&q=80',
        fileName: 'upg-logo.png'
      }
    },
    resources: {
      databaseSizeGb: 150,
      fileStorageGb: 400,
      usageAlertThresholdPct: 80
    },
    admins: [
      {
        name: 'Dr. Imran Matin',
        email: 'imran.matin@brac.net',
        contactNumber: '01712003344',
        role: 'LMS Admin',
        invitationStatus: 'accepted'
      }
    ],
    branding: {
      primaryColor: '#059669', // Emerald Green
      accentColor: '#10b981',  // Bright Green
      tagline: 'Evidence-Based Multidimensional Poverty Graduation Methodology',
      bannerUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'Google Workspace'
    },
    layoutPreferences: {
      navigationMode: 'sidebar',
      headerDensity: 'comfortable',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  },
  {
    id: 'LMS-1972-03',
    organizationId: 'tenant-brac',
    organizationNumericId: '1972',
    organizationName: 'BRAC',
    status: 'Under Processing',
    isDraft: false,
    provisioningProgress: 65,
    createdAt: '2025-02-21',
    updatedAt: '2025-02-21',
    createdBy: 'Tanvir Hossain',
    basicInfo: {
      lmsName: 'Play Labs Early Childhood Portal',
      programmeDepartment: 'Education & Youth Skills',
      summary: 'Community early-learning facilitator toolkit, child psychology observation modules, and interactive play pedagogy.',
      goal: 'Provide 3,000+ Play Lab teachers with gamified lesson plans and parent engagement frameworks.',
      lmsType: 'Public',
      urlDomain: 'playlabs.learn.brac.net',
      timezone: 'Asia/Dhaka',
      logo: {
        url: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=200&q=80',
        fileName: 'playlabs-logo.png'
      }
    },
    resources: {
      databaseSizeGb: 100,
      fileStorageGb: 250,
      usageAlertThresholdPct: 80
    },
    admins: [
      {
        name: 'Nusrat Jahan',
        email: 'nusrat.jahan@brac.net',
        contactNumber: '01713004455',
        role: 'LMS Admin',
        invitationStatus: 'pending'
      }
    ],
    branding: {
      primaryColor: '#d97706', // Warm Amber
      accentColor: '#f59e0b',
      tagline: 'Early Childhood Play Pedagogy & Community Learning Facilitation',
      bannerUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'Okta'
    },
    layoutPreferences: {
      navigationMode: 'sidebar',
      headerDensity: 'compact',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  },
  {
    id: 'LMS-1972-04',
    organizationId: 'tenant-brac',
    organizationNumericId: '1972',
    organizationName: 'BRAC',
    status: 'Drafted',
    isDraft: true,
    createdAt: '2025-01-10',
    updatedAt: '2025-01-12',
    createdBy: 'Nusrat Jahan',
    basicInfo: {
      lmsName: 'Climate Resilience & Disaster Management Hub',
      programmeDepartment: 'Climate Change & Disaster Management',
      summary: 'Emergency evacuation logistics, cyclone shelter protocols, and community-led climate adaptation micro-insurance certification.',
      goal: 'Train 10,000 coastal community responders on storm warning dissemination and disaster risk reduction.',
      lmsType: 'Public',
      urlDomain: 'climate.learn.brac.net',
      timezone: 'Asia/Dhaka',
      logo: {
        url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=200&q=80',
        fileName: 'climate-logo.png'
      }
    },
    resources: {
      databaseSizeGb: 60,
      fileStorageGb: 150,
      usageAlertThresholdPct: 75
    },
    admins: [
      {
        name: 'Shakil Anwar',
        email: 'shakil.anwar@brac.net',
        contactNumber: '01714005566',
        role: 'LMS Admin',
        invitationStatus: 'pending'
      }
    ],
    branding: {
      primaryColor: '#0284c7', // Sky Blue
      accentColor: '#0ea5e9',
      tagline: 'Coastal Climate Adaptation, Disaster Preparedness & Cyclone Safety',
      bannerUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'None'
    },
    layoutPreferences: {
      navigationMode: 'sidebar',
      headerDensity: 'comfortable',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  },
  {
    id: 'LMS-1972-05',
    organizationId: 'tenant-brac',
    organizationNumericId: '1972',
    organizationName: 'BRAC',
    status: 'Deactivated',
    isDraft: false,
    createdAt: '2023-11-20',
    updatedAt: '2024-12-01',
    createdBy: 'System Admin',
    basicInfo: {
      lmsName: 'Legacy Procurement & Inventory System LMS',
      programmeDepartment: 'Procurement',
      summary: 'Archived procurement training portal for legacy ERP 2023 rollout. Replaced by unified supply chain module.',
      goal: 'Historical archive of procurement standard operating procedure modules.',
      lmsType: 'Private',
      urlDomain: 'procurement-archive.learn.brac.net',
      timezone: 'Asia/Dhaka',
      logo: {
        url: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=200&q=80',
        fileName: 'procure-logo.png'
      }
    },
    resources: {
      databaseSizeGb: 40,
      fileStorageGb: 100,
      usageAlertThresholdPct: 90
    },
    admins: [
      {
        name: 'Tanvir Hossain',
        email: 'tanvir.admin@brac.net',
        contactNumber: '01711002233',
        role: 'LMS Admin',
        invitationStatus: 'accepted'
      }
    ],
    branding: {
      primaryColor: '#64748b', // Slate
      accentColor: '#94a3b8',
      tagline: 'Archived ERP Standard Operating Procedures & Procurement',
      bannerUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'None'
    },
    layoutPreferences: {
      navigationMode: 'sidebar',
      headerDensity: 'comfortable',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  },
  {
    id: 'LMS-1972-06',
    organizationId: 'tenant-brac',
    organizationNumericId: '1972',
    organizationName: 'BRAC',
    status: 'Under Processing',
    isDraft: false,
    provisioningProgress: 40,
    createdAt: '2025-02-23',
    updatedAt: '2025-02-23',
    createdBy: 'Tanvir Hossain',
    basicInfo: {
      lmsName: 'BRAC Health & Community Nutrition Portal',
      programmeDepartment: 'Health',
      summary: 'Shasthya Shebika community health worker diagnostic protocols, maternal health checklists, and infant nutrition tracking.',
      goal: 'Equip 20,000 frontline health workers with digital health diagnostic skills.',
      lmsType: 'Private',
      urlDomain: 'health.learn.brac.net',
      timezone: 'Asia/Dhaka',
      logo: {
        url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=200&q=80',
        fileName: 'health-logo.png'
      }
    },
    resources: {
      databaseSizeGb: 120,
      fileStorageGb: 300,
      usageAlertThresholdPct: 80
    },
    admins: [
      {
        name: 'Farhana Rahman',
        email: 'farhana.health@brac.net',
        contactNumber: '01715006677',
        role: 'LMS Admin',
        invitationStatus: 'pending'
      }
    ],
    branding: {
      primaryColor: '#e11d48', // Rose / Ruby
      accentColor: '#f43f5e',
      tagline: 'Frontline Community Health & Maternal Nutrition Diagnostic Toolkits',
      bannerUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'Okta'
    },
    layoutPreferences: {
      navigationMode: 'sidebar',
      headerDensity: 'comfortable',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  },
  {
    id: 'LMS-5520-01',
    organizationId: 'tenant-lumina',
    organizationNumericId: '5520',
    organizationName: 'Lumina Spatial Labs',
    status: 'Active',
    isDraft: false,
    createdAt: '2024-04-10',
    updatedAt: '2024-04-10',
    createdBy: 'Aria Vance',
    basicInfo: {
      lmsName: 'Spatial UI & Neural Dynamics Academy',
      programmeDepartment: 'Spatial UI & Generative Vision',
      summary: 'High-performance interactive simulation canvas for optical refraction, glassmorphic UI architecture, and autonomous agent orchestration.',
      goal: 'Train engineers on spatial computing headsets and WebGPU shader pipelines.',
      lmsType: 'Private',
      urlDomain: 'spatial.academy.lumina-glass.io',
      timezone: 'Asia/Dhaka'
    },
    resources: {
      databaseSizeGb: 150,
      fileStorageGb: 450,
      usageAlertThresholdPct: 80
    },
    admins: [
      {
        name: 'Aria Vance',
        email: 'aria.admin@lumina-glass.io',
        contactNumber: '01799887766',
        role: 'LMS Admin',
        invitationStatus: 'accepted'
      }
    ],
    branding: {
      primaryColor: '#7c3aed', // Vibrant Violet
      accentColor: '#06b6d4',  // Cyan
      tagline: 'Spatial Computing, Optical Refraction & Generative Vision',
      bannerUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'glassmorphism',
      ssoProvider: 'Okta'
    },
    layoutPreferences: {
      navigationMode: 'top_menu',
      headerDensity: 'comfortable',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  },
  {
    id: 'LMS-4821-01',
    organizationId: 'tenant-acme',
    organizationNumericId: '4821',
    organizationName: 'Acme Global Enterprise',
    status: 'Active',
    isDraft: false,
    createdAt: '2024-02-05',
    updatedAt: '2024-02-05',
    createdBy: 'Clara Oswald',
    basicInfo: {
      lmsName: 'Enterprise Cloud & Zero Trust Security',
      programmeDepartment: 'Engineering',
      summary: 'Corporate compliance, Zero Trust SOC-2 credential governance, and Kubernetes cluster engineering portal.',
      goal: 'Achieve 100% staff certification on phishing resistance and secure cloud deployment.',
      lmsType: 'Private',
      urlDomain: 'eng.academy.acme.com',
      timezone: 'Asia/Dhaka'
    },
    resources: {
      databaseSizeGb: 100,
      fileStorageGb: 200,
      usageAlertThresholdPct: 80
    },
    admins: [
      {
        name: 'Clara Oswald',
        email: 'clara.admin@acme.com',
        contactNumber: '01712345678',
        role: 'LMS Admin',
        invitationStatus: 'accepted'
      }
    ],
    branding: {
      primaryColor: '#2563eb', // Enterprise Blue
      accentColor: '#38bdf8',  // Sky
      tagline: 'Zero Trust Architecture, SOC-2 Credential Governance & Cloud Security',
      bannerUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
      logoUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=200&q=80',
      customCssEnabled: true,
      themePreset: 'solid',
      ssoProvider: 'Azure AD'
    },
    layoutPreferences: {
      navigationMode: 'compact_rail',
      headerDensity: 'compact',
      showBreadcrumbs: true,
      stickyHeader: true,
      contentWidth: 'fluid',
      accentMode: 'brand'
    }
  }
];

const INITIAL_LMS_DRAFTS: LmsDraft[] = [
  {
    id: 'LMS-DRAFT-1972-88',
    organizationId: 'tenant-brac',
    organizationName: 'BRAC',
    status: 'In-Progress',
    isDraft: true,
    lastCompletedStep: 'basic-info',
    createdAt: '2025-02-20',
    updatedAt: '2025-02-20',
    basicInfo: {
      lmsName: 'Climate Resilience & Disaster Adaptation LMS',
      programmeDepartment: 'Climate Change & Disaster Management',
      summary: 'Emergency evacuation logistics, cyclone shelter training, and climate micro-insurance modules for coastal branches.',
      goal: 'Prepare 5,000 community volunteers for rapid cyclone response.',
      lmsType: 'Public',
      urlDomain: 'climate.learn.brac.net',
      timezone: 'Asia/Dhaka'
    },
    resources: {
      databaseSizeGb: 80,
      fileStorageGb: 200,
      usageAlertThresholdPct: 75
    },
    admins: [
      {
        name: 'Shakil Anwar',
        email: 'shakil.anwar@brac.net',
        contactNumber: '01714005566',
        role: 'LMS Admin',
        invitationStatus: 'pending'
      }
    ]
  }
];

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidget[] = [
  {
    id: 'w-announcement-1',
    type: 'announcement_banner',
    title: 'Announcement',
    colSpan: 4,
    rowSpan: 1,
    visibleForRoles: ['super_admin', 'tenant_admin', 'instructor', 'learner'],
    config: {
      bannerText: 'Annual Mandatory Cybersecurity & Regulatory Certification cycle is in effect. All personnel must complete assignments before the due date.',
      bannerType: 'indigo'
    }
  },
  {
    id: 'w-kpi-grid-1',
    type: 'kpi_grid',
    title: 'High-Level Operational Key Performance Indicators',
    subtitle: 'Real-time telemetry aggregated for active tenant and role',
    colSpan: 4,
    rowSpan: 1,
    visibleForRoles: ['super_admin', 'tenant_admin', 'instructor', 'learner']
  },
  {
    id: 'w-learner-courses-1',
    type: 'learner_in_progress',
    title: 'Continue Active Learning',
    subtitle: 'Enrolled interactive curricula & mandatory certification modules',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['learner']
  },
  {
    id: 'w-my-skills-1',
    type: 'my_skills',
    title: 'My Skills & Competencies',
    subtitle: 'Acquired capabilities and progress levels (BRD §4.10, §5.6)',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['learner', 'super_admin', 'tenant_admin']
  },
  {
    id: 'w-upcoming-webinars-1',
    type: 'upcoming_webinars',
    title: 'Upcoming Live Classrooms',
    subtitle: 'Interactive virtual sessions and workshops',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['super_admin', 'tenant_admin', 'instructor', 'learner']
  },
  {
    id: 'w-dept-matrix-1',
    type: 'chart_department_matrix',
    title: 'Department Progress & Compliance Matrix',
    subtitle: 'Aggregated progress across operational units',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['super_admin', 'tenant_admin', 'instructor']
  },
  {
    id: 'w-enrollment-trends-1',
    type: 'chart_enrollment_trends',
    title: 'Enrollment & Completion Velocity',
    subtitle: 'Monthly progression trends across active cohorts',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['super_admin', 'tenant_admin']
  },
  {
    id: 'w-escalation-queue-1',
    type: 'escalation_queue',
    title: 'Compliance Risk & Escalation Queue',
    subtitle: 'Personnel requiring immediate remediation',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['super_admin', 'tenant_admin', 'instructor']
  },
  {
    id: 'w-live-audit-1',
    type: 'live_audit_feed',
    title: 'Real-Time Security & Audit Stream',
    subtitle: 'Live tamper-proof event logs and compliance traces',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['super_admin', 'tenant_admin']
  },
  {
    id: 'w-quick-actions-1',
    type: 'quick_actions',
    title: 'Executive LMS Dispatcher',
    subtitle: 'Quick operational actions and escalation alerts',
    colSpan: 2,
    rowSpan: 2,
    visibleForRoles: ['super_admin', 'tenant_admin']
  }
];

export const CATALOG_WIDGET_TEMPLATES: { type: DashboardWidgetType; name: string; description: string; defaultColSpan: 1 | 2 | 3 | 4; defaultRowSpan: 1 | 2 | 3 | 4; icon: string; category: string }[] = [
  {
    type: 'kpi_grid',
    name: 'Dynamic KPI Metrics Grid',
    description: '4-card responsive KPI matrix adapting to active role (Learners, Compliance, Completed, Certificates).',
    defaultColSpan: 4,
    defaultRowSpan: 1,
    icon: 'speed',
    category: 'KPIs & Summary'
  },
  {
    type: 'kpi_highlight',
    name: 'Compliance Health Focus Gauge',
    description: 'High-impact circular radial progress metric displaying tenant target compliance score.',
    defaultColSpan: 1,
    defaultRowSpan: 1,
    icon: 'donut_large',
    category: 'KPIs & Summary'
  },
  {
    type: 'announcement_banner',
    name: 'Broadcast Announcement Banner',
    description: 'Customizable alert banner for tenant-wide announcements, deadlines, or welcome notices.',
    defaultColSpan: 4,
    defaultRowSpan: 1,
    icon: 'campaign',
    category: 'Operational'
  },
  {
    type: 'chart_department_matrix',
    name: 'Department Completion & Compliance Matrix',
    description: 'Detailed horizontal progress bar matrix showing completion rates and overdue counts by department.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'bar_chart',
    category: 'Analytics & Charts'
  },
  {
    type: 'chart_enrollment_trends',
    name: 'Enrollment & Completion Velocity Trend',
    description: 'Smooth SVG area chart visualizing monthly cohort enrollment growth and completions.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'show_chart',
    category: 'Analytics & Charts'
  },
  {
    type: 'chart_compliance_gauge',
    name: 'Regulatory Compliance vs Risk Breakdown',
    description: 'Visual breakdown of Compliant vs At-Risk vs Overdue learners with percentage indicators.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'pie_chart',
    category: 'Analytics & Charts'
  },
  {
    type: 'chart_activity_heatmap',
    name: '7-Day Learning Activity Heatmap',
    description: 'Daily activity heatmap visualizing peak learning hours across the organization.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'calendar_view_week',
    category: 'Analytics & Charts'
  },
  {
    type: 'learner_in_progress',
    name: 'In-Progress Learning Path Carousel',
    description: 'Resume active lessons, view progress percentage, and launch interactive course players.',
    defaultColSpan: 3,
    defaultRowSpan: 2,
    icon: 'play_circle',
    category: 'Courseware'
  },
  {
    type: 'my_skills',
    name: 'My Skills & Competencies Breakdown',
    description: 'Shows learners their acquired skills and in-progress skill milestones with levels (Beginner, Intermediate, Advanced, Expert) per BRD §4.10.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'psychology',
    category: 'Skills & Mastery'
  },
  {
    type: 'escalation_queue',
    name: 'Overdue Compliance Escalation Queue',
    description: 'Personnel roster at risk of missing compliance deadlines with 1-click reminder triggers.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'priority_high',
    category: 'Operational'
  },
  {
    type: 'live_audit_feed',
    name: 'Live Tamper-Proof Audit Feed',
    description: 'Real-time security log stream of all tenant actions, certificate issuances, and enrollments.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'history_toggle_off',
    category: 'Security & Audit'
  },
  {
    type: 'upcoming_webinars',
    name: 'Upcoming Live Virtual Classrooms',
    description: 'Scheduled instructor webinars, attendee counters, platform badges, and direct Join links.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'videocam',
    category: 'Live Sessions'
  },
  {
    type: 'quick_actions',
    name: 'Executive LMS Dispatcher',
    description: 'Quick-access action hub for sending reminders, adding learners, creating courses, and downloading audit reports.',
    defaultColSpan: 2,
    defaultRowSpan: 1,
    icon: 'bolt',
    category: 'Operational'
  },
  {
    type: 'certificates_ticker',
    name: 'Verified Certificates Issuance Ticker',
    description: 'Live ticker of recently earned tamper-proof credentials with verification codes.',
    defaultColSpan: 2,
    defaultRowSpan: 2,
    icon: 'verified',
    category: 'Credentials'
  }
];

@Injectable({
  providedIn: 'root'
})
export class LmsDataService {
  // Core reactive signals
  tenants = signal<Tenant[]>(INITIAL_TENANTS);
  activeTenantId = signal<string>('tenant-brac');
  activeRole = signal<UserRole>('lms_admin');
  isAdminPortalSession = signal<boolean>(LocalPersistenceRepository.isAdminPortalSession());

  // Skill Mapping Store (§4.10)
  skills = signal<Skill[]>(INITIAL_SKILLS);
  skillClusters = signal<SkillCluster[]>(INITIAL_SKILL_CLUSTERS);
  skillMappings = signal<SkillMapping[]>(INITIAL_SKILL_MAPPINGS);
  learnerSkillProgress = signal<LearnerSkillProgress[]>(INITIAL_LEARNER_SKILL_PROGRESS);
  skillChangeLogs = signal<SkillChangeLog[]>(INITIAL_SKILL_CHANGE_LOGS);

  // Badge Templates Store
  badgeTemplates = signal<BadgeTemplate[]>(INITIAL_BADGE_TEMPLATES);
  badgeMappings = signal<BadgeMapping[]>(INITIAL_BADGE_MAPPINGS);
  traineeBadges = signal<EarnedBadge[]>(INITIAL_EARNED_BADGES);

  activeUserEarnedBadges = computed<EarnedBadge[]>(() => {
    const user = this.currentUser();
    const all = this.traineeBadges();
    if (!user) return all;
    // Match by user ID or email or fallback to all seeded badges for the active demo profile
    const userBadges = all.filter(b => b.userId === user.id || b.userEmail === user.email);
    return userBadges.length > 0 ? userBadges : all;
  });

  activeUserBadgeLmsList = computed<{ id: string; name: string; domain?: string; count: number }[]>(() => {
    const badges = this.activeUserEarnedBadges();
    const lmsMap = new Map<string, { id: string; name: string; domain?: string; count: number }>();
    
    for (const b of badges) {
      const existing = lmsMap.get(b.lmsId);
      if (existing) {
        existing.count++;
      } else {
        lmsMap.set(b.lmsId, {
          id: b.lmsId,
          name: b.lmsName,
          domain: b.lmsDomain,
          count: 1
        });
      }
    }
    return Array.from(lmsMap.values());
  });

  // Login Branding Store (System Admin Scope)
  loginBranding = signal<LoginBrandingConfig>(LocalPersistenceRepository.getPublishedLoginBranding());

  // Author Profile Store (Per-LMS Scoped Author Pool)
  authors = signal<AuthorProfile[]>(INITIAL_AUTHORS_REPO);
  authorshipRecords = signal<AuthorshipRecord[]>(INITIAL_AUTHORSHIP_RECORDS);

  activeLmsAuthors = computed<AuthorProfile[]>(() => {
    const currentLmsId = this.activeLmsId();
    return this.authors().filter(a => a.lmsId === currentLmsId);
  });

  activeAuthors = computed<AuthorProfile[]>(() => {
    return this.activeLmsAuthors().filter(a => a.status === 'Active');
  });

  // Instructor Profile Store (Per-LMS Scoped Instructor Pool)
  instructors = signal<InstructorProfile[]>(INITIAL_INSTRUCTORS_REPO);
  instructorAssignments = signal<InstructorAssignmentRecord[]>(INITIAL_INSTRUCTOR_ASSIGNMENTS);

  activeLmsInstructors = computed<InstructorProfile[]>(() => {
    const currentLmsId = this.activeLmsId();
    return this.instructors().filter(i => i.lmsId === currentLmsId);
  });

  activeInstructors = computed<InstructorProfile[]>(() => {
    return this.activeLmsInstructors().filter(i => i.status === 'Active');
  });

  // =========================================================================
  // CONTENT REPOSITORY & SHARING STORE (§0 - §6)
  // =========================================================================
  repositoryItems = signal<RepositoryItem[]>(
    LocalPersistenceRepository.getRepositoryItems<RepositoryItem>() || INITIAL_REPOSITORY_ITEMS
  );

  // Items visible in the current LMS workspace:
  // 1. Items owned by this LMS (owningLmsId === activeLmsId)
  // 2. Items shared-in from other LMS under the same Organization (Drafts excluded)
  // Evaluated strictly through isItemDiscoverableByLms (§2.5 / §7)
  activeLmsRepositoryItems = computed<RepositoryItem[]>(() => {
    const activeLms = this.activeLms();
    const lmsId = activeLms ? activeLms.id : this.activeLmsId();
    const activeOrgId = this.activeTenantId();
    const all = this.repositoryItems();

    const gateContext: SharingGateContext = {
      consumerLmsId: lmsId,
      consumerOrgId: activeOrgId,
      isOrgSharingEnabled: (orgId: string) => {
        const org = this.tenants().find(t => t.id === orgId);
        return org ? org.repositorySharingEnabled !== false : true;
      },
      getLmsSharingState: (instId: string) => {
        const inst = this.lmsInstances().find(l => l.id === instId);
        const ds = inst?.resources?.dataSharing;
        const enabled = ds ? ds.enabled !== false : true;
        const contribute = ds ? (ds.contribute ?? enabled) : true;
        const discover = ds ? (ds.discover ?? enabled) : true;
        return { enabled, contribute, discover };
      }
    };

    return all.filter(item => isItemDiscoverableByLms(item, gateContext));
  });

  /**
   * Derived grading label for a repository assessment (§2.4).
   * Computed from the linked assessment's current questions — never set by hand.
   * Learning items and surveys intentionally return an empty label.
   */
  getRepositoryItemGradingLabel(item: RepositoryItem): AssessmentGradingLabel | '' {
    if (item.family !== 'Assessment' || item.type === 'Survey' || item.contentKind === 'question_bank' || item.type === 'Question Bank / Question Set') {
      return '';
    }
    const config = item.contentConfig as any;
    if (config?.markingMethod === 'manual') {
      return 'Needs manual grading';
    }
    if (config?.markingMethod === 'system') {
      return 'Auto';
    }
    if (item.type === 'Assignment') {
      return 'Needs manual grading';
    }

    if (config?.assessmentId) {
      const linked = this.assessments().find(
        a => a.assessmentId === config.assessmentId || a.code === config.assessmentCode
      );
      if (linked) {
        const currentVersion = linked.versions?.find(v => v.versionId === linked.currentVersionId) || linked.versions?.[0];
        if (currentVersion?.questions?.some(q => q.manualGraded || q.type === 'essay' || q.type === 'fileUpload' || (q.type as any) === 'Q&A' || (q.type as any) === 'File upload')) {
          return 'Needs manual grading';
        }
      }
    }
    return 'Auto';
  }

  createRepositoryItem(data: Partial<RepositoryItem>, isDraft: boolean): RepositoryItem {
    const activeLms = this.activeLms();
    const activeOrg = this.activeTenant();
    const now = new Date();
    const formattedNow = formatDateToDDMMYYYY(now);
    const pubDate = data.publishDate || formattedNow;
    const expDate = data.hasNoExpiry ? null : (data.expiryDate || null);
    const status: ContentStatus = isDraft
      ? 'Draft'
      : evaluateAutomaticStatus('Active', pubDate, expDate, !!data.hasNoExpiry, now);

    const newItem: RepositoryItem = {
      id: `repo-item-${Date.now()}`,
      title: data.title || 'Untitled Repository Item',
      titleBangla: data.titleBangla || '',
      contentKind: data.contentKind,
      family: data.family || 'Learning',
      type: data.type || 'PDF / Document',
      authorIds: data.authorIds || [],
      authorNames: data.authorNames && data.authorNames.length > 0 ? data.authorNames : ['Tanvir Hossain'],
      publishDate: pubDate,
      expiryDate: expDate,
      hasNoExpiry: !!data.hasNoExpiry,
      description: data.description || '',
      owningLmsId: activeLms ? activeLms.id : this.activeLmsId(),
      owningLmsName: activeLms ? activeLms.basicInfo.lmsName : 'Current LMS',
      owningOrganizationId: activeOrg ? activeOrg.id : this.activeTenantId(),
      sharingMode: data.sharingMode || 'Private',
      sharedWithLmsIds: data.sharedWithLmsIds || [],
      status,
      createdAt: formattedNow,
      updatedAt: formattedNow,
      createdBy: this.activeRole(),
      contentConfig: data.contentConfig || { fileCategory: 'PDF', fileName: '', fileSize: '' } as any,
      referencedInPlansCount: 0,
      referencedInCoursesCount: 0,
      referencedEntities: []
    };

    this.repositoryItems.update(prev => [newItem, ...prev]);
    this.showToast(
      isDraft
        ? `Saved repository draft "${newItem.title}"`
        : `Published repository item "${newItem.title}" (${newItem.status})`,
      'success'
    );
    return newItem;
  }

  updateRepositoryItem(id: string, data: Partial<RepositoryItem>): void {
    const itemToUpdate = this.repositoryItems().find(r => r.id === id);
    if (!itemToUpdate) return;
    const activeLmsId = this.activeLms()?.id || this.activeLmsId();
    if (itemToUpdate.owningLmsId !== activeLmsId) {
      this.showToast('You can only edit items owned by this LMS workspace.', 'error');
      return;
    }
    // Draft only check for core editing (§3.3)
    if (itemToUpdate.status !== 'Draft' && data.contentConfig !== undefined) {
      this.showToast('Core content of published items cannot be overwritten. A new repository item must be created.', 'warning');
      return;
    }

    const now = new Date();
    const formattedNow = formatDateToDDMMYYYY(now);

    this.repositoryItems.update(list =>
      list.map(item => {
        if (item.id !== id) return item;

        const hasNoExp = data.hasNoExpiry !== undefined ? data.hasNoExpiry : item.hasNoExpiry;
        const pubDate = data.publishDate || item.publishDate;
        const expDate = hasNoExp ? null : (data.expiryDate !== undefined ? data.expiryDate : item.expiryDate);

        // If it was draft and being published or vice-versa
        let updatedStatus = item.status;
        if (item.status === 'Draft' && data.status && data.status !== 'Draft') {
          updatedStatus = evaluateAutomaticStatus(data.status, pubDate, expDate, hasNoExp, now);
        } else if (item.status !== 'Draft' && item.status !== 'Inactive') {
          updatedStatus = evaluateAutomaticStatus(item.status, pubDate, expDate, hasNoExp, now);
        }

        return {
          ...item,
          ...data,
          publishDate: pubDate,
          expiryDate: expDate,
          hasNoExpiry: hasNoExp,
          status: data.status || updatedStatus,
          updatedAt: formattedNow
        };
      })
    );
    this.showToast('Repository item updated successfully', 'info');
  }

  updateRepositoryItemSharing(id: string, sharingMode: SharingMode, sharedWithLmsIds?: string[]): void {
    const itemToUpdate = this.repositoryItems().find(r => r.id === id);
    if (!itemToUpdate) return;
    const activeLmsId = this.activeLms()?.id || this.activeLmsId();
    if (itemToUpdate.owningLmsId !== activeLmsId) {
      this.showToast('Only the owning LMS can edit sharing for this item.', 'error');
      return;
    }
    if (!isRepositoryActionAllowed('editSharing', itemToUpdate.status, true)) {
      this.showToast(`Sharing cannot be edited in "${itemToUpdate.status}" status.`, 'error');
      return;
    }

    const formattedNow = formatDateToDDMMYYYY(new Date());
    this.repositoryItems.update(list =>
      list.map(item => {
        if (item.id !== id) return item;
        return {
          ...item,
          sharingMode,
          sharedWithLmsIds: sharingMode === 'Custom Share' ? (sharedWithLmsIds || []) : [],
          updatedAt: formattedNow
        };
      })
    );
    this.showToast(`Sharing permissions updated to "${sharingMode}"`, 'success');
  }

  updateRepositoryItemExpiry(id: string, expiryDate: string | null, hasNoExpiry: boolean): void {
    const itemToUpdate = this.repositoryItems().find(r => r.id === id);
    if (!itemToUpdate) return;
    const activeLmsId = this.activeLms()?.id || this.activeLmsId();
    if (itemToUpdate.owningLmsId !== activeLmsId) {
      this.showToast('Only the owning LMS can update expiry date for this item.', 'error');
      return;
    }
    if (!isRepositoryActionAllowed('updateExpiry', itemToUpdate.status, true)) {
      this.showToast(`Expiry cannot be updated in "${itemToUpdate.status}" status.`, 'error');
      return;
    }

    const now = new Date();
    const formattedNow = formatDateToDDMMYYYY(now);

    this.repositoryItems.update(list =>
      list.map(item => {
        if (item.id !== id) return item;
        const newStatus = evaluateAutomaticStatus(item.status, item.publishDate, expiryDate, hasNoExpiry, now);
        return {
          ...item,
          expiryDate: hasNoExpiry ? null : expiryDate,
          hasNoExpiry,
          status: newStatus,
          updatedAt: formattedNow
        };
      })
    );
    this.showToast('Expiry date updated successfully', 'success');
  }

  toggleRepositoryItemStatus(id: string, targetStatus: 'Active' | 'Inactive'): void {
    const itemToUpdate = this.repositoryItems().find(r => r.id === id);
    if (!itemToUpdate) return;
    const activeLmsId = this.activeLms()?.id || this.activeLmsId();
    if (itemToUpdate.owningLmsId !== activeLmsId) {
      this.showToast('Only the owning LMS can activate or deactivate this item.', 'error');
      return;
    }
    const reqAction = targetStatus === 'Active' ? 'activate' : 'deactivate';
    if (!isRepositoryActionAllowed(reqAction, itemToUpdate.status, true)) {
      this.showToast(`Action "${reqAction}" is not allowed for status "${itemToUpdate.status}".`, 'error');
      return;
    }

    const formattedNow = formatDateToDDMMYYYY(new Date());
    this.repositoryItems.update(list =>
      list.map(item => {
        if (item.id !== id) return item;
        return {
          ...item,
          status: targetStatus,
          updatedAt: formattedNow
        };
      })
    );
    this.showToast(
      targetStatus === 'Active'
        ? 'Repository item activated and now available to learners'
        : 'Repository item deactivated across all LMS',
      targetStatus === 'Active' ? 'success' : 'info'
    );
  }

  cloneRepositoryItem(id: string, newTitleSuffix = ' (Copy)'): RepositoryItem {
    const item = this.repositoryItems().find(r => r.id === id);
    if (!item) throw new Error('Item not found');
    const now = new Date();
    const formattedNow = formatDateToDDMMYYYY(now);
    const activeLms = this.activeLms();

    const cloned: RepositoryItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: `repo-item-${Date.now()}`,
      title: `${item.title}${newTitleSuffix}`.slice(0, 199),
      owningLmsId: activeLms ? activeLms.id : this.activeLmsId(),
      owningLmsName: activeLms ? activeLms.basicInfo.lmsName : item.owningLmsName,
      status: 'Draft',
      createdAt: formattedNow,
      updatedAt: formattedNow,
      referencedInPlansCount: 0,
      referencedInCoursesCount: 0,
      referencedEntities: []
    };

    this.repositoryItems.update(prev => [cloned, ...prev]);
    this.showToast(`Created new editable version "${cloned.title}"`, 'info');
    return cloned;
  }

  deleteRepositoryItem(id: string): void {
    const item = this.repositoryItems().find(r => r.id === id);
    this.repositoryItems.update(prev => prev.filter(r => r.id !== id));
    this.showToast(`Deleted repository item "${item?.title || id}"`, 'info');
  }

  toggleOrgRepositorySharing(organizationId: string, enabled: boolean): void {
    this.tenants.update(list =>
      list.map(t => {
        if (t.id === organizationId) {
          return { ...t, repositorySharingEnabled: enabled };
        }
        return t;
      })
    );
    const org = this.tenants().find(t => t.id === organizationId);
    this.showToast(
      enabled
        ? `Enabled organization-wide repository sharing for "${org?.name || organizationId}".`
        : `Disabled repository sharing for "${org?.name || organizationId}". Strict LMS content isolation enforced.`,
      enabled ? 'success' : 'warning',
      4000
    );
  }

  toggleLmsSharing(lmsId: string, enabled: boolean, contribute = true, discover = true): void {
    this.lmsInstances.update(list =>
      list.map(inst => {
        if (inst.id === lmsId) {
          const currentResources = inst.resources || { databaseSizeGb: 50, fileStorageGb: 100, usageAlertThresholdPct: 80 };
          return {
            ...inst,
            resources: {
              ...currentResources,
              dataSharing: {
                enabled,
                contribute: enabled ? contribute : false,
                discover: enabled ? discover : false,
                mode: enabled ? 'Shared' : 'Segregated'
              }
            }
          };
        }
        return inst;
      })
    );
    const target = this.lmsInstances().find(l => l.id === lmsId);
    this.showToast(
      enabled
        ? `LMS Content sharing enabled for "${target?.basicInfo?.lmsName || lmsId}".`
        : `LMS Content sharing disabled for "${target?.basicInfo?.lmsName || lmsId}".`,
      enabled ? 'success' : 'info',
      3500
    );
  }

  // Venue Management Store (BRD §4.11)
  venues = signal<Venue[]>(INITIAL_VENUES);
  venuePermissions = signal<VenuePermissions>(DEFAULT_VENUE_PERMISSIONS);

  activeVenues = computed<Venue[]>(() => {
    return this.venues().filter(v => v.status === 'active');
  });

  offlineTrainings = signal<OfflineTraining[]>(INITIAL_OFFLINE_TRAININGS.map(t => ({
    ...t,
    trainingId: t.trainingId || t.id,
    category: t.category || (t.categoryTags && t.categoryTags.length > 0 ? t.categoryTags[0] : 'In-Person Workshop'),
    deliveryMode: t.deliveryMode || 'in_person',
    durationHours: t.durationHours || (t.sessionMeta?.durationMinutes ? Math.round(t.sessionMeta.durationMinutes / 60) : 4),
    durationDays: t.durationDays || 1,
    maxCapacity: t.maxCapacity || t.roomCapacityAtTagging || 30,
    primaryTrainerId: t.primaryTrainerId || t.defaultTrainerId || 'inst-01',
    primaryTrainerName: t.primaryTrainerName || t.defaultTrainerName || 'Senior Faculty Trainer',
    primaryTrainerEmail: t.primaryTrainerEmail || t.defaultTrainerEmail || 'faculty@learningcenter.brac.net',
    assessmentMode: t.assessmentMode || (t.assessments && t.assessments.length > 0 ? (t.assessments[0].mode === 'manual' ? 'manual_marks' : (t.assessments[0].mode === 'inline' ? 'inline_assessment' : 'reference_assessment')) : 'manual_marks'),
    status: t.status || 'published',
    attendanceConfig: t.attendanceConfig || {
      minAttendancePercentage: t.attendance?.minimumAttendancePercentage ?? 80,
      mode: t.attendance?.mode || 'physical_rollcall'
    },
    reusableMaterials: t.reusableMaterials || (t.content ? t.content.map(c => ({
      attachmentId: c.contentId,
      title: c.title,
      fileType: c.subtype || 'pdf',
      isRequiredPreRead: c.isRequired || false,
      url: c.urlOrRef
    })) : []),
    manualMarksConfig: t.manualMarksConfig || (t.assessments && t.assessments.length ? {
      rubricTitle: t.assessments[0].label || 'Practical Skill Demonstration Rubric',
      maxMarks: t.assessments[0].maxMarks || 100,
      passMarks: t.assessments[0].passingScore || 60,
      criteria: [
        { criteriaId: 'c1', label: 'Technical Execution & Protocol Accuracy', maxMarks: 50, weightage: 50 },
        { criteriaId: 'c2', label: 'Safety, Team Coordination & Viva Presentation', maxMarks: 50, weightage: 50 }
      ]
    } : {
      rubricTitle: 'Practical Skill Rubric',
      maxMarks: 100,
      passMarks: 60,
      criteria: [
        { criteriaId: 'c1', label: 'Core Competency Demonstration', maxMarks: 100, weightage: 100 }
      ]
    })
  })));
  offlineTrainingPermissions = signal<OfflineTrainingPermissions>(DEFAULT_OFFLINE_TRAINING_PERMISSIONS);
  offlineTrainingEmbeddings = signal<OfflineTrainingEmbedding[]>(INITIAL_OFFLINE_TRAINING_EMBEDDINGS);
  offlineTraineeResults = signal<OfflineTraineeResult[]>(INITIAL_OFFLINE_TRAINEE_RESULTS.map(r => ({ ...r, resultId: r.resultId || `${r.traineeId}-${r.embeddingId}` })));

  publishedOfflineTrainings = computed<OfflineTraining[]>(() => {
    return this.offlineTrainings().filter(t => t.status === 'published');
  });

  badgePermissions = computed<BadgePermissions>(() => {
    const role = this.activeRole();
    const isSys = role === 'system_admin' || (role as any) === 'super_admin';
    const isOrg = role === 'tenant_admin';
    const isLms = role === 'lms_admin';
    const isInst = role === 'instructor';

    return {
      canViewFeature: true,
      canCreate: isSys || isOrg || isLms || isInst,
      canEdit: isSys || isOrg || isLms || isInst,
      canDuplicate: isSys || isOrg || isLms || isInst,
      canDelete: isSys || isOrg || isLms,
      canPublish: isSys || isOrg || isLms || isInst,
      canSetOrgWideSharing: isSys || isOrg,
      canManageDashboardStudio: isSys || isOrg || isLms
    };
  });

  // Assessment Store (§0.1 - §12)
  assessments = signal<Assessment[]>(
    LocalPersistenceRepository.getAssessments<Assessment>() || INITIAL_ASSESSMENTS
  );
  assessmentAttempts = signal<AssessmentAttempt[]>(
    LocalPersistenceRepository.getAssessmentAttempts<AssessmentAttempt>() || INITIAL_ASSESSMENT_ATTEMPTS
  );
  assessmentDashboardLayout = signal<AssessmentDashboardLayout>(DEFAULT_ASSESSMENT_DASHBOARD_LAYOUT);

  assessmentPermissions = computed<AssessmentPermissions>(() => {
    const role = this.activeRole();
    const isSys = role === 'system_admin' || (role as any) === 'super_admin';
    const isOrg = role === 'tenant_admin';
    const isLms = role === 'lms_admin';
    const isInst = role === 'instructor';
    const isLearner = role === 'learner';

    return {
      canViewFeature: true,
      canCreateAssessment: isSys || isOrg || isLms || isInst,
      canEditAssessment: isSys || isOrg || isLms || isInst,
      canPublishAssessment: isSys || isOrg || isLms || isInst,
      canVersionAssessment: isSys || isOrg || isLms || isInst,
      canDeactivateAssessment: isSys || isOrg || isLms,
      canConfigureScoringDefaults: isSys || isOrg,
      canManualGrade: isSys || isOrg || isLms || isInst,
      canViewResults: true,
      canExportResults: isSys || isOrg || isLms || isInst,
      canManageDashboardStudio: isSys || isOrg || isLms,
      canTakeExam: isLearner
    };
  });

  // Assessment CRUD operations
  createAssessment(data: Partial<Assessment>): Assessment {
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const id = `asm-${Date.now()}`;
    const versionId = `asm-ver-${Date.now()}-v1`;

    const newVersion = {
      versionId,
      assessmentId: id,
      versionLabel: 'v1',
      state: (data.status === 'published' ? 'published-current' : 'draft') as any,
      publishedAt: data.status === 'published' ? `${formattedDate} 12:00:00` : undefined,
      publishedBy: data.createdBy || 'Farhana Ahmed',
      responseCount: 0,
      questions: data.versions?.[0]?.questions || [],
      scoringPolicy: data.versions?.[0]?.scoringPolicy || {
        totalMarks: 10,
        passMarkPercent: 60,
        negativeMarking: { enabled: false, penalty: 0 },
        attempts: { allowed: 1, keep: 'highest' },
        timeLimitMinutes: null,
        availability: { opensAt: null, closesAt: null },
        resultDisplay: { showScore: 'afterSubmit', showCorrect: true, showFeedback: true }
      }
    };

    const newAssessment: Assessment = {
      assessmentId: id,
      code: data.code || `ASM-${Math.floor(1000 + Math.random() * 9000)}`,
      title: data.title || 'Untitled Assessment',
      description: data.description || '',
      type: data.type || 'exam',
      categoryTags: data.categoryTags || ['General'],
      scoringMode: data.scoringMode || 'scored',
      currentVersionId: versionId,
      status: data.status || 'draft',
      responsibleInstructorId: data.responsibleInstructorId,
      responsibleInstructorName: data.responsibleInstructorName,
      sharingLevel: data.sharingLevel || 'lms',
      usedInCount: 0,
      usedInReferences: [],
      versions: [newVersion],
      createdBy: data.createdBy || 'Farhana Ahmed',
      createdAt: formattedDate,
      updatedAt: formattedDate
    };

    this.assessments.update(prev => [newAssessment, ...prev]);
    this.showToast('Assessment created successfully', 'success');
    return newAssessment;
  }

  updateAssessment(assessmentId: string, data: Partial<Assessment>): void {
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    this.assessments.update(list =>
      list.map(asm => {
        if (asm.assessmentId !== assessmentId) return asm;

        // If updating questions in draft, update current version
        let updatedVersions = asm.versions;
        if (data.versions && data.versions.length > 0) {
          updatedVersions = data.versions;
        }

        return {
          ...asm,
          ...data,
          versions: updatedVersions,
          updatedAt: formattedDate
        };
      })
    );
    this.showToast('Assessment updated successfully', 'info');
  }

  publishAssessment(assessmentId: string, changeSummary?: string): { success: boolean; message: string } {
    const asm = this.assessments().find(a => a.assessmentId === assessmentId);
    if (!asm) return { success: false, message: 'Assessment not found.' };

    const currentVer = asm.versions.find(v => v.versionId === asm.currentVersionId) || asm.versions[0];
    if (!currentVer) return { success: false, message: 'No version found to publish.' };

    // Mandatory instructor gate rule (§6.4 & §8): If manual questions exist, responsible instructor MUST exist!
    const hasManualQuestions = currentVer.questions.some(q => q.manualGraded);
    if (hasManualQuestions && (!asm.responsibleInstructorId || !asm.responsibleInstructorName)) {
      const msg = 'Publishing is blocked: manual-graded questions have no responsible instructor assigned.';
      this.showToast(msg, 'error');
      return { success: false, message: msg };
    }

    if (currentVer.questions.length === 0) {
      const msg = 'Publishing is blocked: At least one question is required.';
      this.showToast(msg, 'error');
      return { success: false, message: msg };
    }

    const now = new Date();
    const formattedTime = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.assessments.update(list =>
      list.map(a => {
        if (a.assessmentId !== assessmentId) return a;

        const versions = a.versions.map(v => {
          if (v.versionId === currentVer.versionId) {
            return {
              ...v,
              state: 'published-current' as const,
              publishedAt: formattedTime,
              publishedBy: this.activeRole(),
              changeSummary: changeSummary || 'Published version'
            };
          } else if (v.state === 'published-current') {
            return { ...v, state: 'published-superseded' as const };
          }
          return v;
        });

        return {
          ...a,
          status: 'published' as const,
          versions,
          updatedAt: formattedTime.split(' ')[0]
        };
      })
    );

    this.showToast(`Assessment "${asm.title}" published successfully`, 'success');
    return { success: true, message: 'Assessment published successfully.' };
  }

  forkAssessmentVersion(assessmentId: string, changeSummary?: string): Assessment {
    const asm = this.assessments().find(a => a.assessmentId === assessmentId);
    if (!asm) throw new Error('Assessment not found');

    const currentVer = asm.versions.find(v => v.versionId === asm.currentVersionId) || asm.versions[0];
    const newVersionLabel = `v${asm.versions.length + 1}`;
    const newVersionId = `asm-ver-${Date.now()}-${newVersionLabel}`;

    const newVersion = {
      ...currentVer,
      versionId: newVersionId,
      versionLabel: newVersionLabel,
      state: 'draft' as const,
      publishedAt: undefined,
      publishedBy: undefined,
      changeSummary: changeSummary || `Draft created for ${newVersionLabel}`,
      responseCount: 0,
      questions: JSON.parse(JSON.stringify(currentVer.questions))
    };

    let updatedAsm: Assessment = asm;

    this.assessments.update(list =>
      list.map(a => {
        if (a.assessmentId !== assessmentId) return a;

        updatedAsm = {
          ...a,
          currentVersionId: newVersionId,
          status: 'draft' as const,
          versions: [newVersion, ...a.versions]
        };
        return updatedAsm;
      })
    );

    this.showToast(`Created new draft version ${newVersionLabel} for "${asm.title}"`, 'info');
    return updatedAsm;
  }

  deactivateAssessment(assessmentId: string): void {
    this.assessments.update(list =>
      list.map(asm => (asm.assessmentId === assessmentId ? { ...asm, status: 'inactive' as const } : asm))
    );
    this.showToast('Assessment deactivated', 'info');
  }

  reactivateAssessment(assessmentId: string): void {
    this.assessments.update(list =>
      list.map(asm => (asm.assessmentId === assessmentId ? { ...asm, status: 'published' as const } : asm))
    );
    this.showToast('Assessment reactivated', 'success');
  }

  deleteAssessment(assessmentId: string): { success: boolean; message: string } {
    const asm = this.assessments().find(a => a.assessmentId === assessmentId);
    if (!asm) return { success: false, message: 'Assessment not found.' };

    const attempts = this.assessmentAttempts().filter(att => att.assessmentId === assessmentId);
    if (asm.usedInCount > 0 || attempts.length > 0) {
      const msg = `Cannot delete "${asm.title}": It is referenced in ${asm.usedInCount} courses/plans and has ${attempts.length} historical attempt records. Deactivate it instead to preserve audit records.`;
      this.showToast(msg, 'warning');
      return { success: false, message: msg };
    }

    this.assessments.update(list => list.filter(a => a.assessmentId !== assessmentId));
    this.showToast(`Assessment "${asm.title}" deleted`, 'info');
    return { success: true, message: 'Deleted successfully.' };
  }

  duplicateAssessment(assessmentId: string): Assessment {
    const asm = this.assessments().find(a => a.assessmentId === assessmentId);
    if (!asm) throw new Error('Assessment not found');

    const newId = `asm-${Date.now()}`;
    const newVersionId = `asm-ver-${Date.now()}-v1`;
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    const sourceVersion = asm.versions.find(v => v.versionId === asm.currentVersionId) || asm.versions[0];

    const duplicated: Assessment = {
      ...asm,
      assessmentId: newId,
      code: `${asm.code}-COPY`,
      title: `${asm.title} (Copy)`,
      status: 'draft',
      usedInCount: 0,
      usedInReferences: [],
      currentVersionId: newVersionId,
      createdAt: formattedDate,
      updatedAt: formattedDate,
      versions: [
        {
          ...sourceVersion,
          versionId: newVersionId,
          versionLabel: 'v1',
          state: 'draft',
          responseCount: 0,
          publishedAt: undefined,
          publishedBy: undefined,
          questions: JSON.parse(JSON.stringify(sourceVersion.questions))
        }
      ]
    };

    this.assessments.update(list => [duplicated, ...list]);
    this.showToast(`Duplicated assessment as "${duplicated.title}"`, 'success');
    return duplicated;
  }

  submitAssessmentAttempt(attemptData: Partial<AssessmentAttempt> & { assessmentId: string; assessmentVersionId: string; answers: any[] }): AssessmentAttempt {
    const now = new Date();
    const formattedTime = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const attemptId = `att-${Date.now()}`;

    const asm = this.assessments().find(a => a.assessmentId === attemptData.assessmentId);
    const version = asm?.versions.find(v => v.versionId === attemptData.assessmentVersionId);

    let calculated = {
      autoScore: attemptData.autoScore || 0,
      manualScore: attemptData.manualScore || 0,
      manualPendingPoints: 0,
      totalScore: attemptData.totalScore || 0,
      maxScore: attemptData.maxScore || 10,
      percentage: attemptData.percentage || 0,
      passed: attemptData.passed !== undefined ? attemptData.passed : true,
      manualGradingStatus: attemptData.manualGradingStatus || 'notRequired',
      evaluatedAnswers: attemptData.answers
    };

    if (version) {
      const deliveredQuestions = attemptData.deliveredQuestions && attemptData.deliveredQuestions.length > 0
        ? attemptData.deliveredQuestions
        : version.questions;
      calculated = calculateAssessmentAttemptScore(deliveredQuestions, version.scoringPolicy, attemptData.answers);
    }

    const fullAttempt: AssessmentAttempt = {
      ...attemptData,
      versionLabel: attemptData.versionLabel || version?.versionLabel || 'v1',
      traineeId: attemptData.traineeId || 'usr-brac-1',
      traineeName: attemptData.traineeName || 'Farhana Ahmed',
      traineeEmail: attemptData.traineeEmail || 'farhana.ahmed@brac.net',
      attemptNumber: attemptData.attemptNumber || 1,
      timeTakenSeconds: attemptData.timeTakenSeconds || 180,
      attemptId,
      submittedAt: formattedTime,
      autoScore: calculated.autoScore,
      manualScore: calculated.manualScore,
      totalScore: calculated.totalScore,
      maxScore: calculated.maxScore,
      percentage: calculated.percentage,
      passed: calculated.passed,
      manualGradingStatus: calculated.manualGradingStatus,
      answers: calculated.evaluatedAnswers
    };

    this.assessmentAttempts.update(prev => [fullAttempt, ...prev]);

    // Increment response count on version
    this.assessments.update(list =>
      list.map(a => {
        if (a.assessmentId !== attemptData.assessmentId) return a;
        return {
          ...a,
          versions: a.versions.map(v =>
            v.versionId === attemptData.assessmentVersionId ? { ...v, responseCount: v.responseCount + 1 } : v
          )
        };
      })
    );

    this.showToast('Your assessment attempt has been submitted.', 'success');
    return fullAttempt;
  }

  gradeManualAssessmentAttempt(
    attemptId: string,
    questionScores: { questionId: string; earnedPoints: number; feedback?: string }[],
    gradedBy: string
  ): AssessmentAttempt {
    let updatedAttempt!: AssessmentAttempt;

    const now = new Date();
    const formattedTime = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.assessmentAttempts.update(list =>
      list.map(att => {
        if (att.attemptId !== attemptId) return att;

        const asm = this.assessments().find(a => a.assessmentId === att.assessmentId);
        const version = asm?.versions.find(v => v.versionId === att.assessmentVersionId);

        const updatedAnswers = att.answers.map(ans => {
          const evalScore = questionScores.find(qs => qs.questionId === ans.questionId);
          if (evalScore) {
            return {
              ...ans,
              earnedPoints: evalScore.earnedPoints,
              instructorFeedback: evalScore.feedback
            };
          }
          return ans;
        });

        let newAutoScore = att.autoScore;
        let newManualScore = 0;
        let newTotalScore = 0;
        let newPercentage = 0;
        let newPassed = att.passed;

        if (version) {
          const calc = calculateAssessmentAttemptScore(version.questions, version.scoringPolicy, updatedAnswers);
          newAutoScore = calc.autoScore;
          newManualScore = calc.manualScore;
          newTotalScore = calc.totalScore;
          newPercentage = calc.percentage;
          newPassed = calc.passed;
        } else {
          newManualScore = questionScores.reduce((acc, curr) => acc + curr.earnedPoints, 0);
          newTotalScore = newAutoScore + newManualScore;
          newPercentage = att.maxScore > 0 ? Math.round((newTotalScore / att.maxScore) * 100) : 0;
        }

        updatedAttempt = {
          ...att,
          answers: updatedAnswers,
          autoScore: newAutoScore,
          manualScore: newManualScore,
          totalScore: newTotalScore,
          percentage: newPercentage,
          passed: newPassed,
          manualGradingStatus: 'graded',
          gradedBy,
          gradedAt: formattedTime
        };

        return updatedAttempt;
      })
    );

    this.showToast('Manual grades recorded successfully', 'success');
    return updatedAttempt;
  }

  updateAssessmentDashboardLayout(layout: AssessmentDashboardLayout): void {
    this.assessmentDashboardLayout.set(layout);
    this.showToast('Assessment Dashboard studio layout updated', 'success');
  }

  private router = inject(Router, { optional: true });

  // Role check computed signals
  isSystemAdmin = computed<boolean>(() => {
    const role = this.activeRole();
    return role === 'system_admin' || (role as any) === 'super_admin';
  });

  isOrgAdmin = computed<boolean>(() => {
    const role = this.activeRole();
    return role === 'tenant_admin';
  });

  isLmsAdmin = computed<boolean>(() => {
    const role = this.activeRole();
    return role === 'lms_admin';
  });

  isInstructor = computed<boolean>(() => {
    const role = this.activeRole();
    return role === 'instructor';
  });

  isLearner = computed<boolean>(() => {
    const role = this.activeRole();
    return role === 'learner';
  });

  // Course Management Reactive State (BRD §4.4)
  courseEntities = signal<CourseEntity[]>(INITIAL_COURSES_ENTITIES);
  instructorsRepo = computed<InstructorRef[]>(() => {
    return this.activeLmsInstructors().map(inst => ({
      id: inst.id,
      name: inst.name,
      email: inst.email,
      avatar: inst.avatar,
      title: inst.title || 'Faculty Instructor',
      department: inst.department || 'Academic Division',
      specialization: inst.specialization || ['General Pedagogy']
    }));
  });
  creatorsRepo = computed<CreatorRef[]>(() => {
    return this.activeLmsAuthors().map(auth => ({
      id: auth.id,
      name: auth.name,
      email: auth.email,
      avatar: auth.avatar,
      title: auth.specialization || 'Content Author',
      department: 'Instructional Design & Content Creation',
      role: auth.isInstructor ? 'Author & Instructor' : 'Content Author'
    }));
  });

  // Transcript Drag-and-Drop Templates State
  transcriptTemplates = signal<TranscriptTemplate[]>(INITIAL_TRANSCRIPT_TEMPLATES);
  activeTranscriptTemplateId = signal<string>('tpl-transcript-default');

  // Course Permissions capability object (§4.4)
  coursePermissions = computed<CoursePermissions>(() => {
    const role = this.activeRole();
    const isSys = role === 'system_admin' || (role as any) === 'super_admin';
    const isOrg = role === 'tenant_admin';
    const isLms = role === 'lms_admin';
    const isInst = role === 'instructor';

    return {
      canViewFeature: true,
      canCreateCourse: isSys || isOrg || isLms || isInst,
      canEditCourse: isSys || isOrg || isLms || isInst,
      canPublishCourse: isSys || isOrg || isLms || isInst,
      canVersionCourse: isSys || isOrg || isLms || isInst,
      canDeactivateCourse: isSys || isOrg || isLms,
      canTagInstructors: isSys || isOrg || isLms || isInst,
      canTagAuthors: isSys || isOrg || isLms || isInst,
      canConfigureReviews: isSys || isOrg || isLms,
      canConfigureLayerLabels: isSys || isOrg || isLms || isInst,
      canManageDashboardStudio: isSys || isOrg || isLms
    };
  });

  // Active LMS filtered Course Entities
  activeLmsCourseEntities = computed<CourseEntity[]>(() => {
    const all = this.courseEntities();
    const activeLms = this.activeLms();
    const activeTenant = this.activeTenant();
    const isSys = this.isSystemAdmin();

    if (isSys) {
      return all;
    }
    if (activeLms) {
      return all.filter(c => c.lmsId === activeLms.id || c.tenantId === activeTenant.id);
    }
    return all.filter(c => c.tenantId === activeTenant.id);
  });

  courses = signal<Course[]>(INITIAL_COURSES);
  users = signal<User[]>(INITIAL_USERS);
  enrollments = signal<CourseEnrollment[]>(INITIAL_ENROLLMENTS);
  certificates = signal<Certificate[]>(INITIAL_CERTIFICATES);
  webinars = signal<LiveWebinar[]>(INITIAL_WEBINARS);
  auditLogs = signal<AuditLog[]>(INITIAL_AUDIT_LOGS);

  // Active LMS Instance Signal (LMS Admin switches between LMS instances)
  activeLmsId = signal<string>('LMS-1972-01');

  // Platform Capacity Infra Hardcoded Limits (YYYY values based on infra setup)
  readonly dbTotalInfraGb = 5000;
  readonly fileTotalInfraGb = 20000;

  // Platform Capacity dynamically computed across active organizations
  platformCapacity = computed<PlatformCapacity>(() => {
    const activeOrgs = this.tenants().filter(t => t.status === 'Active');
    
    const dbUsedGb = activeOrgs.reduce((sum, t) => {
      if (t.resourceAllocation?.databaseSizeGb) {
        return sum + t.resourceAllocation.databaseSizeGb;
      }
      return sum + (t.stats?.storageLimitGb ? Math.round(t.stats.storageLimitGb * 0.4) : 200);
    }, 0);

    const fileUsedGb = activeOrgs.reduce((sum, t) => {
      if (t.resourceAllocation?.fileStorageGb) {
        return sum + t.resourceAllocation.fileStorageGb;
      }
      return sum + (t.stats?.storageLimitGb ? t.stats.storageLimitGb : 500);
    }, 0);

    const dbAvailableGb = Math.max(0, this.dbTotalInfraGb - dbUsedGb);
    const fileAvailableGb = Math.max(0, this.fileTotalInfraGb - fileUsedGb);

    return {
      dbTotalGb: this.dbTotalInfraGb,
      dbUsedGb,
      dbAvailableGb,
      fileTotalGb: this.fileTotalInfraGb,
      fileUsedGb,
      fileAvailableGb
    };
  });

  // Organization Drafts Signal for Resuming Creation Flow
  organizationDrafts = signal<OrganizationDraft[]>([
    {
      id: '5194',
      status: 'In-Progress',
      isDraft: true,
      lastCompletedStep: 'basic-info',
      createdAt: '2025-02-18',
      updatedAt: '2025-02-18',
      basicInfo: {
        organizationName: 'Global Cloud Academy',
        organizationId: '5194',
        websiteUrl: 'https://academy.globalcloud.io',
        tagline: 'Multi-Cloud Certification & DevOps Infrastructure Lab',
        description: 'Dedicated enterprise tenant for Azure, AWS, and GCP architect onboarding.',
        organizationEmail: 'operations@globalcloud.io',
        timezone: 'Asia/Dhaka',
        logo: {
          url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=200&q=80',
          fileName: 'global-cloud-logo.png'
        },
        address: {
          line1: 'Gulshan Center Point, Road 90',
          line2: 'Floor 14, Suite B',
          division: 'Dhaka',
          district: 'Dhaka',
          postalCode: '1212'
        },
        admin: {
          adminName: 'Kamal Hossain',
          contactNumber: '01711223344',
          contactEmail: 'kamal.admin@globalcloud.io'
        }
      },
      resources: {
        databaseSizeGb: 200,
        fileStorageGb: 500,
        usageAlertThresholdPct: 80,
        dataSharingMode: 'Yes – Shared'
      }
    }
  ]);

  // Organization Dashboard Studio Layout State
  orgDashboardLayout = signal<OrgDashboardLayout>(JSON.parse(JSON.stringify(DEFAULT_ORG_DASHBOARD_LAYOUT)));

  // Organization Status Summary Breakdown
  orgStatusSummary = computed(() => {
    const tenants = this.tenants();
    const drafts = this.organizationDrafts();
    const active = tenants.filter(t => t.status === 'Active').length;
    const inProgress = tenants.filter(t => t.status === 'In-Progress').length;
    const suspended = tenants.filter(t => t.status === 'Suspended' || (t.status as any) === 'Trial' || (t.status as any) === 'Inactive').length;
    const draftCount = drafts.length;
    const total = tenants.length + draftCount;

    return {
      total,
      active,
      inProgress,
      suspended,
      draft: draftCount,
      activePct: total > 0 ? Math.round((active / total) * 100) : 0,
      inProgressPct: total > 0 ? Math.round((inProgress / total) * 100) : 0,
      suspendedPct: total > 0 ? Math.round((suspended / total) * 100) : 0,
      draftPct: total > 0 ? Math.round((draftCount / total) * 100) : 0
    };
  });

  // Top Organizations by LMS Instance Count
  topOrganizationsByLms = computed(() => {
    const tenants = this.tenants();
    const lmsList = this.lmsInstances();
    return tenants.map(t => {
      const orgLms = lmsList.filter(l => l.organizationId === t.id);
      return {
        tenant: t,
        lmsCount: orgLms.length,
        activeLmsCount: orgLms.filter(l => l.status === 'Active').length,
        totalStorageGb: t.resourceAllocation?.fileStorageGb || t.stats?.storageLimitGb || 500,
        totalDbGb: t.resourceAllocation?.databaseSizeGb || 200
      };
    }).sort((a, b) => b.lmsCount - a.lmsCount);
  });

  // Organization Admin Directory List
  orgAdminDirectoryList = computed(() => {
    return this.tenants().map(t => ({
      tenantId: t.id,
      tenantNumericId: t.numericId,
      tenantName: t.name,
      tenantLogo: t.branding?.logoUrl,
      adminName: t.adminInfo?.adminName || 'System Admin',
      adminEmail: t.adminInfo?.contactEmail || t.adminEmail,
      contactNumber: t.adminInfo?.contactNumber || 'N/A',
      status: t.status,
      division: t.address?.division || 'N/A',
      district: t.address?.district || '',
      isVerified: true
    }));
  });

  // Timezone Distribution breakdown
  orgTimezoneDistribution = computed(() => {
    const map: Record<string, { timezone: string; count: number; orgNames: string[] }> = {};
    this.tenants().forEach(t => {
      const tz = t.timezone || 'Asia/Dhaka';
      if (!map[tz]) {
        map[tz] = { timezone: tz, count: 0, orgNames: [] };
      }
      map[tz].count++;
      map[tz].orgNames.push(t.name);
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  });

  // Resource Allocation Leaderboard
  orgResourceLeaderboard = computed(() => {
    const totalInfraDb = this.dbTotalInfraGb;
    const totalInfraFile = this.fileTotalInfraGb;
    return this.tenants().map(t => {
      const dbGb = t.resourceAllocation?.databaseSizeGb || 200;
      const fileGb = t.resourceAllocation?.fileStorageGb || 500;
      const threshold = t.resourceAllocation?.usageAlertThresholdPct || 80;
      return {
        tenant: t,
        dbGb,
        fileGb,
        totalGb: dbGb + fileGb,
        dbPctOfInfra: Math.round((dbGb / totalInfraDb) * 100 * 10) / 10,
        filePctOfInfra: Math.round((fileGb / totalInfraFile) * 100 * 10) / 10,
        threshold,
        sharingMode: t.resourceAllocation?.dataSharingMode || 'Yes – Shared'
      };
    }).sort((a, b) => b.totalGb - a.totalGb);
  });

  // Recent Organization Activity Feed
  recentOrgActivityFeed = computed(() => {
    const auditLogs = this.auditLogs();
    const orgEvents: {
      id: string;
      title: string;
      description: string;
      orgName: string;
      timestamp: string;
      type: 'created' | 'activated' | 'deactivated' | 'updated' | 'draft';
      severity: 'info' | 'success' | 'danger' | 'warning';
      actor: string;
    }[] = [];

    // Derive from audit logs that touch organizations / tenants
    auditLogs.forEach(log => {
      const isOrgRelated = log.action.toLowerCase().includes('tenant') || 
                           log.action.toLowerCase().includes('organization') || 
                           log.target.toLowerCase().includes('tenant') ||
                           log.target.toLowerCase().includes('organization');
      if (isOrgRelated) {
        let type: 'created' | 'activated' | 'deactivated' | 'updated' | 'draft' = 'updated';
        if (log.action.toLowerCase().includes('created') || log.action.toLowerCase().includes('provisioned')) {
          type = 'created';
        } else if (log.action.toLowerCase().includes('activated') || (log.action.toLowerCase().includes('status') && log.target.includes('Active'))) {
          type = 'activated';
        } else if (log.action.toLowerCase().includes('suspended') || log.action.toLowerCase().includes('deactivated')) {
          type = 'deactivated';
        } else if (log.action.toLowerCase().includes('draft')) {
          type = 'draft';
        }

        orgEvents.push({
          id: log.id,
          title: log.action,
          description: log.target,
          orgName: log.tenantName || 'Organization',
          timestamp: log.timestamp,
          type,
          severity: log.severity,
          actor: log.actor
        });
      }
    });

    // Add standard historical seed events if audit log has few org entries
    if (orgEvents.length < 5) {
      orgEvents.unshift(
        {
          id: 'org-act-1',
          title: 'Organization created',
          description: 'Global Cloud Academy entered In-Progress status',
          orgName: 'Global Cloud Academy',
          timestamp: '24:08:2026 11:30:15',
          type: 'created',
          severity: 'info',
          actor: 'System Admin'
        },
        {
          id: 'org-act-2',
          title: 'Organization activated',
          description: 'BRAC is activated',
          orgName: 'BRAC',
          timestamp: '24:08:2026 09:14:22',
          type: 'activated',
          severity: 'success',
          actor: 'System Admin'
        },
        {
          id: 'org-act-3',
          title: 'Organization details updated',
          description: 'Lumina Spatial Labs details updated (Branding & SSO)',
          orgName: 'Lumina Spatial Labs',
          timestamp: '23:08:2026 16:45:00',
          type: 'updated',
          severity: 'info',
          actor: 'Aria Vance'
        },
        {
          id: 'org-act-4',
          title: 'Organization activated',
          description: 'Acme Global Enterprise is activated',
          orgName: 'Acme Global Enterprise',
          timestamp: '22:08:2026 14:10:05',
          type: 'activated',
          severity: 'success',
          actor: 'System Admin'
        },
        {
          id: 'org-act-5',
          title: 'Organization deactivated',
          description: 'Innovate AI Labs is deactivated',
          orgName: 'Innovate AI Labs',
          timestamp: '21:08:2026 18:22:40',
          type: 'deactivated',
          severity: 'danger',
          actor: 'System Admin'
        }
      );
    }

    return orgEvents.slice(0, 15);
  });

  // Publish Organization Dashboard
  publishOrgDashboard(widgets: OrgDashboardWidget[], publisherName: string = 'System Admin'): OrgDashboardLayout {
    const current = this.orgDashboardLayout();
    const newVersion = current.version + 1;
    const updated: OrgDashboardLayout = {
      version: newVersion,
      publishedAt: new Date().toISOString(),
      publishedBy: publisherName,
      lastEditedAt: new Date().toISOString(),
      widgets: JSON.parse(JSON.stringify(widgets))
    };
    this.orgDashboardLayout.set(updated);
    this.logAction('Org Dashboard Published', `Dashboard layout published successfully (v${newVersion})`, 'success');
    this.showToast(
      `Organization dashboard layout (v${newVersion}) is now live for all platform users.`,
      'success',
      4500,
      'Layout Published',
      'Live Published'
    );
    return updated;
  }

  // Reset Organization Dashboard
  resetOrgDashboard(): OrgDashboardLayout {
    const defaults: OrgDashboardLayout = {
      version: 1,
      publishedAt: new Date().toISOString(),
      publishedBy: 'System Administrator',
      widgets: JSON.parse(JSON.stringify(DEFAULT_ORG_DASHBOARD_WIDGETS))
    };
    this.orgDashboardLayout.set(defaults);
    this.logAction('Org Dashboard Reset', 'Reset Organization Dashboard layout to factory defaults', 'warning');
    this.showToast('Organization dashboard layout restored to system factory defaults.', 'info', 4000, 'Reset Complete');
    return defaults;
  }

  // Uniform Toast Alert Stack
  toasts = signal<ToastAlert[]>([]);

  // Backwards compatibility computed signal
  currentToast = computed<{ message: string; type: 'success' | 'error' | 'info' } | null>(() => {
    const list = this.toasts();
    if (list.length === 0) return null;
    const last = list[list.length - 1];
    return {
      message: last.message,
      type: last.type === 'warning' ? 'info' : last.type
    };
  });

  // Global Modals Coordinator
  showLayoutModal = signal(false);
  showBackendConsole = signal(false);
  showNewTenantModal = signal(false);
  showSignOutModal = signal(false);

  openLayoutModal() {
    this.closeNavDropdown();
    this.showLayoutModal.set(true);
  }

  closeLayoutModal() {
    this.showLayoutModal.set(false);
  }

  openBackendConsole() {
    this.closeNavDropdown();
    this.showBackendConsole.set(true);
  }

  closeBackendConsole() {
    this.showBackendConsole.set(false);
  }

  openNewTenantModal() {
    this.closeNavDropdown();
    this.showNewTenantModal.set(true);
  }

  closeNewTenantModal() {
    this.showNewTenantModal.set(false);
  }

  openSignOutModal() {
    this.closeNavDropdown();
    this.showSignOutModal.set(true);
  }

  closeSignOutModal() {
    this.showSignOutModal.set(false);
  }

  // Global Unified Dropdown Coordinator across Header and Top-Menu Navigation
  activeNavDropdown = signal<string | null>(null);

  openNavDropdown(id: string) {
    this.activeNavDropdown.set(id);
  }

  closeNavDropdown(id?: string) {
    if (!id || this.activeNavDropdown() === id) {
      this.activeNavDropdown.set(null);
    }
  }

  toggleNavDropdown(id: string) {
    this.activeNavDropdown.set(this.activeNavDropdown() === id ? null : id);
  }

  isNavDropdownOpen(id: string): boolean {
    return this.activeNavDropdown() === id;
  }

  showToast(
    message: string, 
    type: ToastType = 'success', 
    durationMs: number = 4500,
    title?: string,
    badgeText?: string
  ): string {
    const id = `toast-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const newToast: ToastAlert = {
      id,
      type,
      message,
      title,
      badgeText,
      durationMs,
      createdAt: Date.now()
    };

    // Keep max 4 toasts visible in stack to prevent viewport clutter
    this.toasts.update(list => [...list.slice(-3), newToast]);

    if (durationMs > 0) {
      setTimeout(() => {
        this.removeToast(id);
      }, durationMs);
    }
    return id;
  }

  showAlert(
    message: string, 
    type: ToastType = 'info', 
    durationMs: number = 4500,
    title?: string,
    badgeText?: string
  ): string {
    return this.showToast(message, type, durationMs, title, badgeText);
  }

  removeToast(id: string) {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  clearToast() {
    this.clearAllToasts();
  }

  clearAllToasts() {
    this.toasts.set([]);
  }

  // Generate random unique 4-digit numeric Organization ID
  generateUniqueOrgId(): string {
    const existingIds = new Set<string>();
    this.tenants().forEach(t => {
      if (t.numericId) existingIds.add(t.numericId);
    });
    this.organizationDrafts().forEach(d => {
      if (d.id) existingIds.add(d.id);
      if (d.basicInfo?.organizationId) existingIds.add(d.basicInfo.organizationId);
    });

    let generated = '';
    let attempts = 0;
    do {
      generated = Math.floor(1000 + Math.random() * 9000).toString();
      attempts++;
    } while (existingIds.has(generated) && attempts < 1000);

    return generated;
  }

  // Save or update organization draft
  saveOrganizationDraft(draft: OrganizationDraft): OrganizationDraft {
    const existingIndex = this.organizationDrafts().findIndex(d => d.id === draft.id);
    const updatedDraft: OrganizationDraft = {
      ...draft,
      isDraft: true,
      updatedAt: new Date().toISOString().split('T')[0]
    };

    if (existingIndex >= 0) {
      this.organizationDrafts.update(list => {
        const copy = [...list];
        copy[existingIndex] = updatedDraft;
        return copy;
      });
    } else {
      this.organizationDrafts.update(list => [updatedDraft, ...list]);
    }

    this.logAction('Organization Draft Saved', `Saved draft for organization "${draft.basicInfo.organizationName || draft.id}" at step ${draft.lastCompletedStep}`, 'info');
    return updatedDraft;
  }

  // Get draft by ID
  getOrganizationDraft(id?: string): OrganizationDraft | undefined {
    if (!id) {
      return this.organizationDrafts()[0];
    }
    return this.organizationDrafts().find(d => d.id === id);
  }

  // Delete draft
  deleteOrganizationDraft(id: string) {
    this.organizationDrafts.update(list => list.filter(d => d.id !== id));
    this.logAction('Organization Draft Removed', `Deleted draft ID ${id}`, 'info');
  }

  // Finalize Creation: Create Organization in In-Progress status
  createOrganizationFromWizard(draft: OrganizationDraft): Tenant {
    const slug = draft.basicInfo.organizationName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || `org-${draft.id}`;
    const domain = draft.basicInfo.websiteUrl 
      ? draft.basicInfo.websiteUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '') 
      : `${slug}.lmscloud.io`;

    const newTenant: Tenant = {
      id: `tenant-${slug}`,
      numericId: draft.id || draft.basicInfo.organizationId || this.generateUniqueOrgId(),
      name: draft.basicInfo.organizationName,
      slug,
      domain,
      websiteUrl: draft.basicInfo.websiteUrl || `https://${domain}`,
      plan: 'Enterprise',
      status: 'In-Progress', // As specified: created with In-Progress status
      isDraft: false,
      timezone: draft.basicInfo.timezone || 'Asia/Dhaka',
      description: draft.basicInfo.description || draft.basicInfo.tagline || '',
      address: draft.basicInfo.address,
      adminInfo: draft.basicInfo.admin,
      resourceAllocation: {
        databaseSizeGb: draft.resources.databaseSizeGb || 100,
        fileStorageGb: draft.resources.fileStorageGb || 250,
        usageAlertThresholdPct: draft.resources.usageAlertThresholdPct || 80,
        dataSharingMode: draft.resources.dataSharingMode || 'Yes – Shared',
        customBatches: draft.resources.customBatches
      },
      branding: {
        primaryColor: '#EC008C', // 100% Pantone Magenta (BRAC Pink Standard)
        accentColor: '#C40072',  // Deep Magenta Complement
        tagline: draft.basicInfo.tagline || 'Excellence in Enterprise Skill Mastery',
        bannerUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
        logoUrl: draft.basicInfo.logo?.url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
        customCssEnabled: true,
        ssoProvider: 'Okta'
      },
      departments: ['Leadership', 'Operations', 'Compliance', 'General Staff'],
      stats: {
        seatLimit: 1000,
        seatsUsed: 1,
        totalCourses: 2,
        totalLearners: 1,
        completionRate: 0,
        complianceRate: 100,
        storageUsedGb: 0.5,
        storageLimitGb: draft.resources.fileStorageGb || 250
      },
      createdAt: new Date().toISOString().split('T')[0],
      renewalDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      adminEmail: draft.basicInfo.admin.contactEmail || `admin@${domain}`,
      features: {
        scormSupport: true,
        aiTutor: true,
        liveWebinars: true,
        customCertificates: true,
        whiteLabel: true,
        customDomain: true
      }
    };

    // Add new tenant
    this.tenants.update(list => [newTenant, ...list]);

    // Create Organization Admin user (Side effect cross-story hook)
    const adminUser: User = {
      id: `usr-org-admin-${newTenant.numericId}`,
      tenantId: newTenant.id,
      name: draft.basicInfo.admin.adminName || 'Organization Admin',
      email: draft.basicInfo.admin.contactEmail,
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
      role: 'tenant_admin',
      department: 'Executive Administration',
      enrolledCourses: [],
      completedCourses: [],
      earnedCertificates: [],
      points: 1000,
      badges: ['Organization Admin', 'Founding Member'],
      lastActive: 'Just now',
      status: 'Active',
      complianceStatus: 'Compliant'
    };
    this.users.update(list => [adminUser, ...list]);

    // Clean up draft if this was created from a draft
    if (draft.id) {
      this.deleteOrganizationDraft(draft.id);
    }

    this.logAction(
      'Organization Created',
      `Organization "${newTenant.name}" (ID: ${newTenant.numericId}) created under In-Progress status`,
      'success'
    );

    return newTenant;
  }

  // =========================================================================
  // LMS INSTANCE LIFECYCLE & CAPACITY MANAGEMENT (§4.1, §6.3, §6.4, §8)
  // =========================================================================
  lmsInstances = signal<LmsInstance[]>(INITIAL_LMS_INSTANCES);
  lmsDrafts = signal<LmsDraft[]>(INITIAL_LMS_DRAFTS);

  // LMS Instances scoped to the active organization (§0, §1)
  activeOrgLmsInstances = computed<LmsInstance[]>(() => {
    const currentOrgId = this.activeTenantId();
    return this.lmsInstances().filter(l => l.organizationId === currentOrgId);
  });

  // Currently active LMS instance computed (Theming and Layouting is mapped to this LMS)
  activeLms = computed<LmsInstance>(() => {
    const list = this.lmsInstances();
    const current = list.find(l => l.id === this.activeLmsId());
    if (current) return current;
    const orgLms = this.activeOrgLmsInstances();
    return orgLms[0] || list[0];
  });

  // LMS Drafts scoped to the active organization
  activeOrgLmsDrafts = computed<LmsDraft[]>(() => {
    const currentOrgId = this.activeTenantId();
    return this.lmsDrafts().filter(d => d.organizationId === currentOrgId);
  });

  // Organization-level capacity snapshot (§4.1)
  // Bounded by the active Organization's own allocated capacity, not platform-wide capacity!
  activeOrgCapacitySnapshot = computed<OrganizationCapacitySnapshot>(() => {
    const org = this.activeTenant();
    const existingLms = this.activeOrgLmsInstances();

    // YYYY = Total DB & File Storage allocated to this Organization
    const dbTotalGb = org.resourceAllocation?.databaseSizeGb || (org.stats?.storageLimitGb ? Math.round(org.stats.storageLimitGb * 0.4) : 500);
    const fileTotalGb = org.resourceAllocation?.fileStorageGb || org.stats?.storageLimitGb || 1000;

    // XXX = Amount already allocated to existing LMS instances under this Organization
    const dbUsedGb = existingLms.reduce((sum, lms) => sum + (lms.resources.databaseSizeGb || 0), 0);
    const fileUsedGb = existingLms.reduce((sum, lms) => sum + (lms.resources.fileStorageGb || 0), 0);

    // DB & File Available = (YYYY - XXX) GB
    const dbAvailableGb = Math.max(0, dbTotalGb - dbUsedGb);
    const fileAvailableGb = Math.max(0, fileTotalGb - fileUsedGb);

    return {
      dbTotalGb,
      dbUsedGb,
      dbAvailableGb,
      fileTotalGb,
      fileUsedGb,
      fileAvailableGb
    };
  });

  // LMS Dashboard Studio Layout State
  lmsDashboardLayout = signal<LmsDashboardLayout>(JSON.parse(JSON.stringify(DEFAULT_LMS_DASHBOARD_LAYOUT)));

  // LMS Status Breakdown scoped to active Organization (Active, Under Processing, Drafted, Deactivated)
  lmsStatusSummary = computed(() => {
    const instances = this.activeOrgLmsInstances();
    const drafts = this.activeOrgLmsDrafts();
    const active = instances.filter(l => l.status === 'Active').length;
    const underProcessing = instances.filter(l => l.status === 'Under Processing').length;
    const drafted = instances.filter(l => l.status === 'Drafted').length + drafts.length;
    const deactivated = instances.filter(l => l.status === 'Deactivated').length;
    const total = instances.length + drafts.length;

    return {
      total,
      active,
      underProcessing,
      drafted,
      deactivated,
      activePct: total > 0 ? Math.round((active / total) * 100) : 0,
      underProcessingPct: total > 0 ? Math.round((underProcessing / total) * 100) : 0,
      draftedPct: total > 0 ? Math.round((drafted / total) * 100) : 0,
      deactivatedPct: total > 0 ? Math.round((deactivated / total) * 100) : 0
    };
  });

  // Recent LMS Activity Feed for the active Organization
  recentLmsActivityFeed = computed(() => {
    const currentOrgId = this.activeTenantId();
    const currentOrgName = this.activeTenant().name;
    const auditLogs = this.auditLogs();
    const instances = this.activeOrgLmsInstances();
    
    const events: {
      id: string;
      title: string;
      description: string;
      lmsName: string;
      lmsId?: string;
      timestamp: string;
      type: 'created' | 'activated' | 'deactivated' | 'updated' | 'draft';
      severity: 'info' | 'success' | 'danger' | 'warning';
      actor: string;
    }[] = [];

    // Derive from audit logs matching LMS
    auditLogs.forEach(log => {
      const isLmsRelated = log.action.toLowerCase().includes('lms') || log.target.toLowerCase().includes('lms');
      if (isLmsRelated && (log.tenantId === currentOrgId || !log.tenantId)) {
        let type: 'created' | 'activated' | 'deactivated' | 'updated' | 'draft' = 'updated';
        if (log.action.toLowerCase().includes('created') || log.action.toLowerCase().includes('provisioned')) {
          type = 'created';
        } else if (log.action.toLowerCase().includes('activated')) {
          type = 'activated';
        } else if (log.action.toLowerCase().includes('deactivated')) {
          type = 'deactivated';
        } else if (log.action.toLowerCase().includes('draft')) {
          type = 'draft';
        }

        events.push({
          id: log.id,
          title: log.action,
          description: log.target,
          lmsName: log.target.split(' ')[0] || 'LMS Portal',
          timestamp: log.timestamp,
          type,
          severity: log.severity,
          actor: log.actor
        });
      }
    });

    // Provide contextual live-seeded events using exact strings from specs
    if (events.length < 4 && instances.length > 0) {
      instances.slice(0, 4).forEach((lms, idx) => {
        if (lms.status === 'Active') {
          events.push({
            id: `lms-evt-act-${lms.id}`,
            title: `${lms.basicInfo.lmsName} is activated`,
            description: `Activated on ${lms.updatedAt || lms.createdAt} for ${lms.basicInfo.programmeDepartment}`,
            lmsName: lms.basicInfo.lmsName,
            lmsId: lms.id,
            timestamp: lms.updatedAt || lms.createdAt,
            type: 'activated',
            severity: 'success',
            actor: 'System / Org Admin'
          });
        } else if (lms.status === 'Under Processing') {
          events.push({
            id: `lms-evt-proc-${lms.id}`,
            title: `${lms.basicInfo.lmsName} created — Under Processing`,
            description: `Provisioning pipeline initiated (${lms.provisioningProgress || 25}% complete)`,
            lmsName: lms.basicInfo.lmsName,
            lmsId: lms.id,
            timestamp: lms.createdAt,
            type: 'created',
            severity: 'warning',
            actor: 'LMS Provisioner'
          });
        }
      });
    }

    return events.slice(0, 10);
  });

  // Top LMS Instances Snapshot for active organization
  topLmsInstancesSnapshot = computed(() => {
    const list = this.activeOrgLmsInstances();
    return [...list].sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime() || 0;
      const dateB = new Date(b.createdAt).getTime() || 0;
      return dateB - dateA;
    }).slice(0, 4);
  });

  // Programme / Department Distribution
  lmsProgrammeDistribution = computed(() => {
    const instances = this.activeOrgLmsInstances();
    const map: Record<string, { programme: string; count: number; activeCount: number }> = {};
    
    instances.forEach(lms => {
      const dept = lms.basicInfo.programmeDepartment || 'General Administration';
      if (!map[dept]) {
        map[dept] = { programme: dept, count: 0, activeCount: 0 };
      }
      map[dept].count++;
      if (lms.status === 'Active') {
        map[dept].activeCount++;
      }
    });

    return Object.values(map).sort((a, b) => b.count - a.count);
  });

  // LMS Administrator Roster for the active organization
  lmsAdminRoster = computed(() => {
    const instances = this.activeOrgLmsInstances();
    const roster: {
      adminName: string;
      email: string;
      contactNumber?: string;
      lmsCount: number;
      lmsNames: string[];
      invitationStatus: string;
    }[] = [];

    const map = new Map<string, { adminName: string; email: string; contactNumber?: string; lmsCount: number; lmsNames: string[]; invitationStatus: string }>();

    instances.forEach(lms => {
      lms.admins.forEach(admin => {
        const key = admin.email.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            adminName: admin.name,
            email: admin.email,
            contactNumber: admin.contactNumber,
            lmsCount: 1,
            lmsNames: [lms.basicInfo.lmsName],
            invitationStatus: admin.invitationStatus || 'accepted'
          });
        } else {
          const item = map.get(key)!;
          item.lmsCount++;
          item.lmsNames.push(lms.basicInfo.lmsName);
        }
      });
    });

    return Array.from(map.values());
  });

  // Publish LMS Dashboard
  publishLmsDashboard(widgets: LmsDashboardWidget[], publisherName: string = 'Organization Administrator'): LmsDashboardLayout {
    const current = this.lmsDashboardLayout();
    const newVersion = current.version + 1;
    const updated: LmsDashboardLayout = {
      version: newVersion,
      publishedAt: new Date().toISOString(),
      publishedBy: publisherName,
      lastEditedAt: new Date().toISOString(),
      widgets: JSON.parse(JSON.stringify(widgets))
    };
    this.lmsDashboardLayout.set(updated);
    this.logAction('LMS Dashboard Published', `LMS dashboard layout published successfully (v${newVersion})`, 'success');
    this.showToast(
      `LMS dashboard layout (v${newVersion}) is now live.`,
      'success',
      4500,
      'Layout Published',
      'Live Published'
    );
    return updated;
  }

  // Reset LMS Dashboard
  resetLmsDashboard(): LmsDashboardLayout {
    const defaults: LmsDashboardLayout = {
      version: 1,
      publishedAt: new Date().toISOString(),
      publishedBy: 'Organization Administrator',
      widgets: JSON.parse(JSON.stringify(DEFAULT_LMS_DASHBOARD_WIDGETS))
    };
    this.lmsDashboardLayout.set(defaults);
    this.logAction('LMS Dashboard Reset', 'Reset LMS Dashboard layout to factory defaults', 'warning');
    this.showToast('LMS dashboard layout restored to system factory defaults.', 'info', 4000, 'Reset Complete');
    return defaults;
  }

  // Generate unique LMS ID within platform/organization (§6.3)
  generateUniqueLmsId(orgNumericId?: string): string {
    const orgPrefix = orgNumericId || this.activeTenant().numericId || 'ORG';
    const existingIds = new Set<string>();
    this.lmsInstances().forEach(l => existingIds.add(l.id));
    this.lmsDrafts().forEach(d => existingIds.add(d.id));

    let generated = '';
    let attempts = 0;
    do {
      const suffix = Math.floor(10 + Math.random() * 90).toString();
      generated = `LMS-${orgPrefix}-${suffix}`;
      attempts++;
    } while (existingIds.has(generated) && attempts < 1000);

    return generated;
  }

  // Get dynamic configured departments/programmes for an organization (§3.1.1)
  getOrganizationDepartments(orgId?: string): string[] {
    const targetId = orgId || this.activeTenantId();
    const org = this.tenants().find(t => t.id === targetId);
    const defaultList = ['Microfinance', 'Procurement', 'Health', 'Education & Youth Skills', 'Ultra-Poor Graduation', 'Climate Change & Disaster Management', 'Engineering', 'Leadership', 'General Administration'];
    
    if (org && org.departments && org.departments.length > 0) {
      // Merge unique
      const merged = Array.from(new Set([...org.departments, ...defaultList]));
      return merged;
    }
    return defaultList;
  }

  // Add custom department/programme to an organization
  addOrganizationDepartment(department: string, orgId?: string) {
    const targetId = orgId || this.activeTenantId();
    this.tenants.update(list => list.map(t => {
      if (t.id === targetId) {
        const existing = t.departments || [];
        if (!existing.includes(department)) {
          return { ...t, departments: [...existing, department] };
        }
      }
      return t;
    }));
  }

  // Save or update LMS draft (§3.2, §4.3, §5.3, §6.2)
  saveLmsDraft(draft: LmsDraft): LmsDraft {
    const existingIndex = this.lmsDrafts().findIndex(d => d.id === draft.id);
    const updatedDraft: LmsDraft = {
      ...draft,
      isDraft: true,
      updatedAt: new Date().toISOString().split('T')[0]
    };

    if (existingIndex >= 0) {
      this.lmsDrafts.update(list => {
        const copy = [...list];
        copy[existingIndex] = updatedDraft;
        return copy;
      });
    } else {
      this.lmsDrafts.update(list => [updatedDraft, ...list]);
    }

    this.logAction(
      'LMS Draft Saved',
      `Saved draft for LMS "${draft.basicInfo.lmsName || draft.id}" under ${draft.organizationName} at step ${draft.lastCompletedStep}`,
      'info'
    );
    return updatedDraft;
  }

  // Get LMS draft by ID
  getLmsDraft(id?: string): LmsDraft | undefined {
    if (!id) {
      return this.lmsDrafts()[0];
    }
    return this.lmsDrafts().find(d => d.id === id);
  }

  // Delete LMS draft
  deleteLmsDraft(id: string) {
    this.lmsDrafts.update(list => list.filter(d => d.id !== id));
    this.logAction('LMS Draft Removed', `Deleted LMS draft ID ${id}`, 'info');
  }

  // Finalize Creation: Create LMS in "Under Processing" status (§6.3, §6.4)
  createLmsFromWizard(draft: LmsDraft): LmsInstance {
    const org = this.activeTenant();
    const lmsId = draft.id.startsWith('LMS-DRAFT-') 
      ? this.generateUniqueLmsId(org.numericId)
      : (draft.id || this.generateUniqueLmsId(org.numericId));

    const newLms: LmsInstance = {
      id: lmsId,
      organizationId: org.id,
      organizationNumericId: org.numericId,
      organizationName: org.name,
      status: 'Under Processing', // CRITICAL: LMS is always created in "Under Processing" status (never Active on creation)
      isDraft: false,
      provisioningProgress: 25, // Initial provisioning state
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
      basicInfo: {
        lmsName: draft.basicInfo.lmsName || 'New LMS Instance',
        programmeDepartment: draft.basicInfo.programmeDepartment || 'General Administration',
        summary: draft.basicInfo.summary || '',
        goal: draft.basicInfo.goal || '',
        lmsType: draft.basicInfo.lmsType || 'Private',
        urlDomain: draft.basicInfo.urlDomain || `${draft.basicInfo.lmsName?.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'lms'}.${org.domain}`,
        timezone: draft.basicInfo.timezone || org.timezone || 'Asia/Dhaka',
        logo: draft.basicInfo.logo
      },
      resources: {
        databaseSizeGb: draft.resources.databaseSizeGb || 50,
        fileStorageGb: draft.resources.fileStorageGb || 100,
        usageAlertThresholdPct: draft.resources.usageAlertThresholdPct || 80
      },
      admins: draft.admins && draft.admins.length > 0 ? draft.admins : [
        {
          name: org.adminInfo?.adminName || 'LMS Administrator',
          email: org.adminInfo?.contactEmail || 'admin@' + org.domain,
          contactNumber: org.adminInfo?.contactNumber || '01710000000',
          role: 'LMS Admin',
          invitationStatus: 'pending'
        }
      ]
    };

    // Prepend to LMS list
    this.lmsInstances.update(list => [newLms, ...list]);

    // Create LMS Admin user record (cross-story dependency hook §9.1)
    if (newLms.admins && newLms.admins.length > 0) {
      newLms.admins.forEach((admin, idx) => {
        const adminUser: User = {
          id: `usr-lms-admin-${newLms.id}-${idx + 1}`,
          tenantId: org.id,
          name: admin.name,
          email: admin.email,
          phone: admin.contactNumber,
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          role: 'tenant_admin',
          department: newLms.basicInfo.programmeDepartment,
          title: `LMS Admin – ${newLms.basicInfo.lmsName}`,
          enrolledCourses: [],
          completedCourses: [],
          earnedCertificates: [],
          points: 500,
          badges: ['LMS Admin'],
          lastActive: 'Just now',
          status: 'Invited',
          complianceStatus: 'Compliant'
        };
        this.users.update(uList => [adminUser, ...uList]);
      });
    }

    // Clean up draft if this was created from a draft
    if (draft.id) {
      this.deleteLmsDraft(draft.id);
    }

    this.logAction(
      'LMS Instance Created',
      `LMS "${newLms.basicInfo.lmsName}" (ID: ${newLms.id}) created under ${org.name} with status "Under Processing"`,
      'success'
    );

    return newLms;
  }

  // Hook to simulate activation of an LMS instance (§6.4, §9.4)
  activateLmsInstance(lmsId: string): boolean {
    const target = this.lmsInstances().find(l => l.id === lmsId);
    if (!target) return false;

    this.lmsInstances.update(list => list.map(lms => {
      if (lms.id === lmsId) {
        return {
          ...lms,
          status: 'Active',
          provisioningProgress: 100,
          updatedAt: new Date().toISOString().split('T')[0]
        };
      }
      return lms;
    }));

    this.logAction(
      'LMS Instance Activated',
      `LMS "${target.basicInfo.lmsName}" (ID: ${lmsId}) is activated`,
      'success'
    );
    return true;
  }

  // Update an existing LMS instance with validation (§4.2, §4.3)
  updateLmsInstance(lmsId: string, updatedData: Partial<LmsInstance>): { success: boolean; error?: string } {
    const currentList = this.lmsInstances();
    const existing = currentList.find(l => l.id === lmsId);
    if (!existing) {
      return { success: false, error: 'LMS instance not found' };
    }

    // Check LMS name uniqueness within organization if changed
    if (updatedData.basicInfo?.lmsName && updatedData.basicInfo.lmsName.trim() !== existing.basicInfo.lmsName) {
      const isUnique = this.isLmsNameUniqueInOrg(updatedData.basicInfo.lmsName.trim(), existing.organizationId, lmsId);
      if (!isUnique) {
        return { success: false, error: `An LMS instance named "${updatedData.basicInfo.lmsName}" already exists in this organization.` };
      }
    }

    // Check domain uniqueness within organization if changed
    if (updatedData.basicInfo?.urlDomain && updatedData.basicInfo.urlDomain.trim() !== existing.basicInfo.urlDomain) {
      const isDomainUnique = this.isLmsDomainUniqueInOrg(updatedData.basicInfo.urlDomain.trim(), existing.organizationId, lmsId);
      if (!isDomainUnique) {
        return { success: false, error: `The domain "${updatedData.basicInfo.urlDomain}" is already in use by another LMS instance.` };
      }
    }

    const mergedInstance: LmsInstance = {
      ...existing,
      ...updatedData,
      id: existing.id, // ID is strictly immutable
      organizationId: existing.organizationId, // Immutable
      organizationNumericId: existing.organizationNumericId,
      organizationName: existing.organizationName,
      createdAt: existing.createdAt, // Immutable
      updatedAt: new Date().toISOString().split('T')[0],
      basicInfo: {
        ...existing.basicInfo,
        ...(updatedData.basicInfo || {})
      },
      resources: {
        ...existing.resources,
        ...(updatedData.resources || {})
      },
      admins: updatedData.admins || existing.admins
    };

    this.lmsInstances.update(list => list.map(l => l.id === lmsId ? mergedInstance : l));

    this.logAction(
      'LMS Details Updated',
      `Updated configuration for LMS "${mergedInstance.basicInfo.lmsName}" (${lmsId})`,
      'info'
    );

    return { success: true };
  }

  // Check if LMS name is unique within the given Organization
  isLmsNameUniqueInOrg(name: string, orgId?: string, excludeLmsId?: string): boolean {
    const targetOrgId = orgId || this.activeTenantId();
    const cleanName = name.toLowerCase().trim();
    return !this.lmsInstances().some(l => 
      l.organizationId === targetOrgId &&
      l.id !== excludeLmsId &&
      l.basicInfo.lmsName.toLowerCase().trim() === cleanName
    );
  }

  // Check if LMS domain is unique within the given Organization
  isLmsDomainUniqueInOrg(domain: string, orgId?: string, excludeLmsId?: string): boolean {
    const targetOrgId = orgId || this.activeTenantId();
    const cleanDomain = domain.toLowerCase().trim().replace(/^https?:\/\//, '');
    return !this.lmsInstances().some(l => 
      l.organizationId === targetOrgId &&
      l.id !== excludeLmsId &&
      l.basicInfo.urlDomain.toLowerCase().trim().replace(/^https?:\/\//, '') === cleanDomain
    );
  }

  // Get list of distinct LMS Admins for the specified or active organization
  getOrgLmsAdmins(orgId?: string): { name: string; email: string; contactNumber?: string }[] {
    const targetOrgId = orgId || this.activeTenantId();
    const orgLms = this.lmsInstances().filter(l => l.organizationId === targetOrgId);
    const map = new Map<string, { name: string; email: string; contactNumber?: string }>();

    orgLms.forEach(lms => {
      lms.admins.forEach(admin => {
        if (admin.name && admin.email) {
          map.set(admin.email.toLowerCase(), {
            name: admin.name,
            email: admin.email,
            contactNumber: admin.contactNumber
          });
        }
      });
    });

    return Array.from(map.values());
  }

  // Trigger notice email to LMS admin
  sendLmsAdminNoticeEmail(contactEmail: string, adminName: string, lmsName: string): boolean {
    this.logAction(
      'LMS Admin Setup Notice Email Dispatched',
      `Sent "LMS Setup Under Processing" notification email to ${adminName} (${contactEmail}) for ${lmsName}`,
      'info'
    );
    return true;
  }

  // Trigger notice email to organization admin
  sendAdminSetupNoticeEmail(contactEmail: string, adminName: string, orgName: string): boolean {
    this.logAction(
      'Admin Setup Notice Email Dispatched',
      `Sent "organization creation is in progress" update email to ${adminName} (${contactEmail}) for ${orgName}`,
      'info'
    );
    return true;
  }

  // Admin Layout Preferences Signal
  adminLayoutPreferences = signal<AdminLayoutPreferences>({
    navigationMode: 'sidebar', // 'sidebar' | 'top_menu' | 'compact_rail'
    headerDensity: 'comfortable', // 'comfortable' | 'compact'
    showBreadcrumbs: true,
    stickyHeader: true,
    contentWidth: 'fluid',
    accentMode: 'brand'
  });

  // Multi-Tenant Customizable Dashboards Store
  tenantDashboards = signal<Record<string, CustomTenantDashboard>>({
    'tenant-brac': {
      tenantId: 'tenant-brac',
      isPublished: true,
      publishedAt: '2025-02-20 09:00 AM',
      publishedBy: 'Farhana Ahmed (Chief Learning Officer)',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    },
    'tenant-lumina': {
      tenantId: 'tenant-lumina',
      isPublished: true,
      publishedAt: '2025-02-22 11:00 AM',
      publishedBy: 'Aria Vance (Chief Spatial Architect)',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    },
    'tenant-acme': {
      tenantId: 'tenant-acme',
      isPublished: true,
      publishedAt: '2025-02-18 10:30 AM',
      publishedBy: 'Clara Oswald (Tenant Admin)',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    },
    'tenant-stanford': {
      tenantId: 'tenant-stanford',
      isPublished: true,
      publishedAt: '2025-02-15 02:15 PM',
      publishedBy: 'Provost Admin',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    },
    'tenant-apexhealth': {
      tenantId: 'tenant-apexhealth',
      isPublished: true,
      publishedAt: '2025-02-10 09:00 AM',
      publishedBy: 'Dr. Sarah Jenkins',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    },
    'tenant-finedge': {
      tenantId: 'tenant-finedge',
      isPublished: true,
      publishedAt: '2025-02-12 11:45 AM',
      publishedBy: 'Victoria Sterling',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    }
  });

  // Active Tenant Dashboard Computed
  activeTenantDashboard = computed<CustomTenantDashboard>(() => {
    const tenantId = this.activeTenantId();
    const dashboards = this.tenantDashboards();
    if (dashboards[tenantId]) {
      return dashboards[tenantId];
    }
    return {
      tenantId,
      isPublished: false,
      publishedAt: 'Not published yet',
      publishedBy: 'System Default',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    };
  });

  // Search & Filter state
  searchQuery = signal<string>('');
  selectedCategory = signal<string>('All');
  selectedDepartment = signal<string>('All');

  // Currently active tenant computed
  activeTenant = computed<Tenant>(() => {
    const list = this.tenants();
    const current = list.find(t => t.id === this.activeTenantId());
    return current || list[0];
  });

  customLoggedInUser = signal<User | null>(null);

  // Currently active user based on activeTenant, activeLms, and activeRole
  activeUser = computed<User>(() => {
    if (this.customLoggedInUser()) {
      return this.customLoggedInUser()!;
    }
    const currentTenantId = this.activeTenantId();
    const currentRole = this.activeRole();
    const currentLms = this.activeLms();
    const tenantUsers = this.users().filter(u => u.tenantId === currentTenantId);

    // Look for matching user role in tenant
    const matched = tenantUsers.find(u => u.role === currentRole);
    if (matched) return matched;

    if (currentRole === 'system_admin' || (currentRole as any) === 'super_admin') {
      return {
        id: 'usr-system-admin',
        tenantId: 'global',
        name: 'Alexandre Sterling',
        email: 'systemadmin@omnilearn-cloud.io',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        role: 'system_admin',
        department: 'Global Platform Operations',
        enrolledCourses: [],
        completedCourses: [],
        earnedCertificates: [],
        points: 9999,
        badges: ['System Admin', 'Platform Architect'],
        lastActive: 'Just now',
        status: 'Active',
        complianceStatus: 'Compliant'
      };
    }

    if (currentRole === 'lms_admin' || (currentRole as any) === 'tenant_admin') {
      const lmsAdmin = currentLms?.admins?.[0];
      return {
        id: `usr-lms-admin-${currentLms?.id || 'default'}`,
        tenantId: currentTenantId,
        name: lmsAdmin?.name || 'Tanvir Hossain',
        email: lmsAdmin?.email || 'tanvir.admin@brac-mf.lmscloud.io',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        role: 'lms_admin',
        department: currentLms?.basicInfo?.programmeDepartment || 'Executive Management',
        enrolledCourses: [],
        completedCourses: [],
        earnedCertificates: [],
        points: 1200,
        badges: ['LMS Admin', 'Portal Director'],
        lastActive: 'Just now',
        status: 'Active',
        complianceStatus: 'Compliant'
      };
    }

    // Default fallback
    return tenantUsers[0] || {
      id: 'usr-default',
      tenantId: currentTenantId,
      name: 'Default User',
      email: 'user@tenant.io',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
      role: currentRole,
      department: 'General',
      enrolledCourses: [],
      completedCourses: [],
      earnedCertificates: [],
      points: 500,
      badges: [],
      lastActive: 'Just now',
      status: 'Active',
      complianceStatus: 'Compliant'
    };
  });

  currentUser = computed<User>(() => this.activeUser());

  // Filtered courses for active tenant
  tenantCourses = computed<Course[]>(() => {
    const tenantId = this.activeTenantId();
    const role = this.activeRole();
    const all = this.courses();

    // If system admin, they can see all courses or filter
    if (role === 'system_admin' || (role as any) === 'super_admin') {
      return all;
    }
    return all.filter(c => c.tenantId === tenantId || c.tenantId === 'global');
  });

  // Filtered users for active tenant
  tenantUsers = computed<User[]>(() => {
    const tenantId = this.activeTenantId();
    const role = this.activeRole();
    if (role === 'system_admin' || (role as any) === 'super_admin') {
      return this.users();
    }
    return this.users().filter(u => u.tenantId === tenantId);
  });

  // Filtered certificates for active tenant
  tenantCertificates = computed<Certificate[]>(() => {
    const tenantId = this.activeTenantId();
    const role = this.activeRole();
    if (role === 'system_admin' || (role as any) === 'super_admin') {
      return this.certificates();
    }
    return this.certificates().filter(c => c.tenantId === tenantId);
  });

  // Department metrics for active tenant
  departmentMetrics = computed<DepartmentMetric[]>(() => {
    const tenant = this.activeTenant();
    const users = this.tenantUsers();
    
    return tenant.departments.map(dept => {
      const deptUsers = users.filter(u => u.department === dept);
      const learnersCount = deptUsers.length;
      const overdueCount = deptUsers.filter(u => u.complianceStatus === 'Overdue').length;
      const compliantCount = deptUsers.filter(u => u.complianceStatus === 'Compliant').length;
      const complianceRate = learnersCount > 0 ? Math.round((compliantCount / learnersCount) * 100) : 100;
      
      const avgCompletionRate = learnersCount > 0 
        ? Math.round(deptUsers.reduce((sum, u) => sum + (u.completedCourses.length > 0 ? 100 : 45), 0) / learnersCount) 
        : 85;

      return {
        department: dept,
        learnersCount: learnersCount || 1,
        avgCompletionRate,
        complianceRate,
        overdueCount
      };
    });
  });

  constructor() {
    // Check if Dumbledore or Admin session is persisted in sessionStorage
    const storedSession = LocalPersistenceRepository.getAuthSession();
    if (storedSession && storedSession.authenticated) {
      const uname = (storedSession.username || '').toLowerCase();
      if (uname === 'dumbledore') {
        const storedRole = storedSession.role as UserRole;
        const validRole = (storedRole === 'lms_admin' || storedRole === 'instructor' || storedRole === 'learner')
          ? storedRole
          : 'lms_admin';
        this.setDumbledoreUser(validRole);
      } else if (uname === 'admin' || LocalPersistenceRepository.isAdminPortalSession()) {
        this.setAdminUser();
      }
    }

    // Dynamic CSS theme and favicon injection effect:
    // Theming & layouting setup is STRICTLY dependent on the LMS and mapped with LMS
    effect(() => {
      const lms = this.activeLms();
      if (lms && lms.branding) {
        this.applyTenantTheme(
          lms.branding.primaryColor,
          lms.branding.accentColor,
          lms.branding.faviconUrl,
          lms.basicInfo.lmsName,
          lms.branding.themePreset
        );
        if (lms.layoutPreferences) {
          this.adminLayoutPreferences.set({ ...lms.layoutPreferences });
        }
      }
    });

    // Content repository and assessment persistence effects
    effect(() => {
      const items = this.repositoryItems();
      LocalPersistenceRepository.saveRepositoryItems(items);
    });

    effect(() => {
      const asms = this.assessments();
      LocalPersistenceRepository.saveAssessments(asms);
    });

    effect(() => {
      const atts = this.assessmentAttempts();
      LocalPersistenceRepository.saveAssessmentAttempts(atts);
    });
  }

  // Switch tenant / organization (System Admin only)
  switchTenant(tenantId: string) {
    if (!this.isSystemAdmin()) {
      this.showToast('Only System Administrators can switch between organizations.', 'warning', 3500, 'Access Restricted');
      return;
    }

    this.activeTenantId.set(tenantId);
    // When switching organization, auto-select its first LMS instance
    const orgLms = this.lmsInstances().filter(l => l.organizationId === tenantId);
    if (orgLms.length > 0) {
      this.activeLmsId.set(orgLms[0].id);
      if (orgLms[0].layoutPreferences) {
        this.adminLayoutPreferences.set({ ...orgLms[0].layoutPreferences });
      }
    }
    this.logAction('Organization Switch', `Switched active organization to: ${this.activeTenant().name}`, 'info');
    this.showToast(`Switched active organization to "${this.activeTenant().name}"`, 'info', 3000, 'Organization Switched');
  }

  // Switch active LMS portal (LMS Admin switches between their org's LMS instances; System Admin can switch between all LMS instances)
  switchLms(lmsId: string) {
    const targetLms = this.lmsInstances().find(l => l.id === lmsId);
    if (!targetLms) return;

    // Non-system admins can only switch between LMS instances belonging to their active organization
    if (!this.isSystemAdmin() && targetLms.organizationId !== this.activeTenantId()) {
      this.showToast('LMS Admins can only switch between LMS portals in their assigned organization.', 'warning', 3500, 'Access Restricted');
      return;
    }

    this.activeLmsId.set(lmsId);
    
    // Sync organization if the LMS belongs to a different organization (for System Admin)
    if (targetLms.organizationId !== this.activeTenantId()) {
      this.activeTenantId.set(targetLms.organizationId);
    }

    // Apply LMS-mapped layout preferences
    if (targetLms.layoutPreferences) {
      this.adminLayoutPreferences.set({ ...targetLms.layoutPreferences });
    }

    // Apply LMS-mapped branding
    if (targetLms.branding) {
      this.applyTenantTheme(
        targetLms.branding.primaryColor,
        targetLms.branding.accentColor,
        targetLms.branding.faviconUrl,
        targetLms.basicInfo.lmsName,
        targetLms.branding.themePreset
      );
    }

    this.logAction('LMS Switch', `Switched active LMS portal to: ${targetLms.basicInfo.lmsName} (${targetLms.id})`, 'info');
    this.showToast(`Switched active LMS portal to "${targetLms.basicInfo.lmsName}"`, 'info', 3500, 'LMS Portal Switched');
  }

  // Update branding mapped to a specific LMS instance
  updateLmsBranding(lmsId: string, brandingChanges: Partial<TenantBranding>) {
    this.lmsInstances.update(list => list.map(lms => {
      if (lms.id === lmsId) {
        const currentBranding = lms.branding || {
          primaryColor: '#EC008C',
          accentColor: '#C40072',
          tagline: lms.basicInfo.summary || '',
          bannerUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
          logoUrl: lms.basicInfo.logo?.url || '',
          customCssEnabled: true,
          themePreset: 'solid',
          ssoProvider: 'Okta'
        };
        return {
          ...lms,
          branding: {
            ...currentBranding,
            ...brandingChanges
          },
          updatedAt: new Date().toISOString().split('T')[0]
        };
      }
      return lms;
    }));

    if (this.activeLmsId() === lmsId) {
      const active = this.activeLms();
      if (active && active.branding) {
        this.applyTenantTheme(
          active.branding.primaryColor,
          active.branding.accentColor,
          active.branding.faviconUrl,
          active.basicInfo.lmsName,
          active.branding.themePreset
        );
      }
    }

    this.logAction('LMS Branding Updated', `Updated branding for LMS portal ID: ${lmsId}`, 'info');
    this.showToast('LMS portal branding & theme updated successfully', 'success', 4000, 'Branding Saved');
  }

  // Update layout preferences mapped to a specific LMS instance
  updateLmsLayoutPreferences(lmsId: string, prefs: Partial<AdminLayoutPreferences>) {
    this.lmsInstances.update(list => list.map(lms => {
      if (lms.id === lmsId) {
        const currentPrefs = lms.layoutPreferences || {
          navigationMode: 'sidebar',
          headerDensity: 'comfortable',
          showBreadcrumbs: true,
          stickyHeader: true,
          contentWidth: 'fluid',
          accentMode: 'brand'
        };
        return {
          ...lms,
          layoutPreferences: {
            ...currentPrefs,
            ...prefs
          },
          updatedAt: new Date().toISOString().split('T')[0]
        };
      }
      return lms;
    }));

    if (this.activeLmsId() === lmsId) {
      this.adminLayoutPreferences.update(cur => ({ ...cur, ...prefs }));
    }
  }

  // Route authorization checker for RBAC
  isRouteAllowedForRole(url: string, role: UserRole): boolean {
    const cleanPath = url.split('?')[0].split('#')[0].replace(/^\//, '');

    // 0. Trainee / Learner Plan Experience is strictly for the 'learner' role only
    if (
      cleanPath === 'my-plans' || cleanPath.startsWith('my-plans/') ||
      cleanPath === 'my-schedule' || cleanPath.startsWith('my-schedule/') ||
      cleanPath === 'my-achievements' || cleanPath.startsWith('my-achievements/') ||
      cleanPath === 'my-learning' || cleanPath === 'schedule' || cleanPath === 'achievements'
    ) {
      return role === 'learner';
    }
    
    // System admin / super admin has unrestricted access to all other administrative routes
    if (role === 'system_admin' || (role as string) === 'super_admin') {
      return true;
    }

    // Role-specific restrictions:
    // 1. Organization creation & all organizations list are strictly System Admin
    if (cleanPath === 'tenants' || cleanPath.startsWith('tenants/create') || cleanPath.startsWith('organization/create')) {
      return false;
    }

    // 2. Org dashboard is for System Admin and Org Admin (tenant_admin)
    if (cleanPath.startsWith('organization/dashboard') || cleanPath.startsWith('tenants/dashboard')) {
      return role === 'tenant_admin';
    }

    // 3. LMS Creation & editing is for System Admin and Org Admin (Org Admin provisions LMS under their Org)
    if (cleanPath.startsWith('lms/create') || cleanPath.startsWith('lms/edit')) {
      return role === 'tenant_admin';
    }

    // 4. Settings / theming is for System Admin, Org Admin, and LMS Admin
    if (cleanPath.startsWith('settings')) {
      return role === 'tenant_admin' || role === 'lms_admin';
    }

    // 5. Analytics & LMS Management is for System Admin, Org Admin, and LMS Admin
    if (cleanPath.startsWith('analytics') || cleanPath === 'lms' || cleanPath.startsWith('lms/dashboard')) {
      return role === 'tenant_admin' || role === 'lms_admin';
    }

    // 6. Plan creation/edit is for System Admin, Org Admin, LMS Admin, and Instructor
    if (cleanPath.startsWith('plans/create') || cleanPath.startsWith('plans/edit')) {
      return role === 'tenant_admin' || role === 'lms_admin' || role === 'instructor';
    }

    // 7. Plan list/details/dashboard & users is for System Admin, Org Admin, LMS Admin, and Instructor
    if (cleanPath.startsWith('plans') || cleanPath.startsWith('users')) {
      return role === 'tenant_admin' || role === 'lms_admin' || role === 'instructor';
    }

    // 8. General routes (dashboard, courses, certificates, webinars, profile) are allowed for all (including learner)
    return true;
  }

  // Permitted view roles for the active authenticated user
  permittedRoles = computed<UserRole[]>(() => {
    if (this.isAdminPortalSession()) {
      return ['system_admin', 'tenant_admin'];
    }
    const current = this.customLoggedInUser();
    if (current && current.id === 'usr-dumbledore') {
      return ['lms_admin', 'instructor', 'learner'];
    }
    const stored = LocalPersistenceRepository.getAuthSession();
    const storedUname = (stored?.username || '').toLowerCase();
    if (storedUname === 'dumbledore') {
      return ['lms_admin', 'instructor', 'learner'];
    }
    // Default open role options for standard mode if not restricted to Dumbledore/Admin
    return ['system_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'];
  });

  // Switch active role preview & enforce route authorization
  switchRole(role: UserRole) {
    const allowed = this.permittedRoles();
    if (!allowed.includes(role)) {
      this.showToast(`Role "${role}" is not permitted for your current session scope.`, 'warning', 3500, 'Access Restricted');
      return;
    }

    this.activeRole.set(role);

    // Update persisted auth session role if present
    const stored = LocalPersistenceRepository.getAuthSession();
    if (stored && stored.authenticated) {
      stored.role = role;
      LocalPersistenceRepository.setAuthSession(stored);
    }

    const roleLabels: Record<string, string> = {
      system_admin: 'System Admin',
      super_admin: 'System Admin',
      tenant_admin: 'Org Admin',
      lms_admin: 'LMS Admin',
      instructor: 'Instructor',
      learner: 'Learner'
    };
    const roleName = roleLabels[role] || role;
    this.logAction('Role Switch', `Switched active view mode to: ${roleName}`, 'info');
    this.showToast(`Switched active view mode to "${roleName.toUpperCase()}"`, 'info', 3000, 'Role Switched', 'RBAC');

    if (this.router) {
      if (this.isAdminPortalSession()) {
        const adminLanding = (role === 'system_admin' || role === 'super_admin')
          ? '/dashboard'
          : (role === 'tenant_admin' ? '/organization/dashboard' : '/dashboard');
        this.router.navigate([adminLanding]);
      } else {
        const currentUrl = this.router.url;
        if (!this.isRouteAllowedForRole(currentUrl, role)) {
          const targetLanding = role === 'lms_admin' ? '/lms/dashboard' : '/dashboard';
          this.showToast(
            `Access Restricted: "${roleName}" cannot access this page. Redirecting to ${role === 'lms_admin' ? 'LMS Admin Dashboard' : 'Dashboard'}.`,
            'warning',
            4000,
            'Route Restricted',
            'GUARD'
          );
          this.router.navigate([targetLanding]);
        }
      }
    }
  }

  // Apply tenant branding CSS custom properties, glassmorphism theme classes, and dynamic favicon
  applyTenantTheme(
    primary: string,
    accent?: string,
    customFavicon?: string,
    tenantName?: string,
    themePreset?: 'solid' | 'glassmorphism' | 'neumorphic'
  ) {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;

    const cleanPrimary = (primary && primary.startsWith('#')) ? primary : '#EC008C';
    const cleanAccent = (accent && accent.startsWith('#')) ? accent : this.adjustColor(cleanPrimary, -25);
    
    const hoverColor = this.adjustColor(cleanPrimary, -18);
    const darkColor = this.adjustColor(cleanPrimary, -38);
    const lightHoverColor = this.adjustColor(cleanPrimary, 20);

    // Primary & accents
    root.style.setProperty('--tenant-primary', cleanPrimary);
    root.style.setProperty('--tenant-primary-hover', hoverColor);
    root.style.setProperty('--tenant-primary-dark', darkColor);
    root.style.setProperty('--tenant-accent', cleanAccent);
    root.style.setProperty('--brand-primary', cleanPrimary);
    root.style.setProperty('--brand-secondary', cleanAccent);

    // Dynamic Gradients mapped directly to the primary and accent colors
    root.style.setProperty('--tenant-gradient', `linear-gradient(135deg, ${cleanPrimary} 0%, ${cleanAccent} 100%)`);
    root.style.setProperty('--tenant-gradient-hover', `linear-gradient(135deg, ${lightHoverColor} 0%, ${hoverColor} 100%)`);
    root.style.setProperty('--tenant-gradient-subtle', `linear-gradient(135deg, ${this.hexToRgba(cleanPrimary, 0.12)} 0%, ${this.hexToRgba(cleanAccent, 0.05)} 100%)`);
    root.style.setProperty('--tenant-gradient-radial', `radial-gradient(circle at 10% 20%, ${cleanPrimary} 0%, ${cleanAccent} 90%)`);

    // Dynamic button & card shadows based on current primary color
    root.style.setProperty('--tenant-shadow', `0 4px 14px 0 ${this.hexToRgba(cleanPrimary, 0.35)}`);
    root.style.setProperty('--tenant-shadow-hover', `0 6px 20px 0 ${this.hexToRgba(cleanPrimary, 0.48)}`);

    // Tints
    root.style.setProperty('--tenant-50', this.hexToRgba(cleanPrimary, 0.08));
    root.style.setProperty('--tenant-100', this.hexToRgba(cleanPrimary, 0.18));
    root.style.setProperty('--tenant-200', this.getHighContrastLightTint(cleanPrimary, 0.88));
    root.style.setProperty('--tenant-300', this.getHighContrastLightTint(cleanPrimary, 0.78));
    root.style.setProperty('--tenant-400', this.getHighContrastLightTint(cleanPrimary, 0.68));

    // Handle Theme Presets: Glassmorphism vs Solid
    if (themePreset === 'glassmorphism') {
      root.classList.add('theme-glassmorphism');
    } else {
      root.classList.remove('theme-glassmorphism');
    }

    this.updateFavicon(cleanPrimary, cleanAccent, customFavicon, tenantName);
  }

  private updateFavicon(primary: string, accent: string, customFaviconUrl?: string, tenantName?: string) {
    try {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'shortcut icon';
        document.head.appendChild(link);
      }

      if (customFaviconUrl && !customFaviconUrl.includes('unsplash.com')) {
        link.type = 'image/x-icon';
        link.href = customFaviconUrl;
        return;
      }

      // Generate dynamic SVG favicon tinted with active tenant brand primary & accent
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>
        <defs>
          <linearGradient id='g' x1='0%' y1='0%' x2='100%' y2='100%'>
            <stop offset='0%' stop-color='${primary}'/>
            <stop offset='100%' stop-color='${accent}'/>
          </linearGradient>
        </defs>
        <rect width='64' height='64' rx='16' fill='#0f172a'/>
        <path d='M32 14 L52 24 L32 34 L12 24 Z' fill='url(#g)'/>
        <path d='M20 30 L20 42 C20 47 44 47 44 42 L44 30 L32 36 Z' fill='url(#g)' opacity='0.85'/>
        <path d='M50 25 L50 38' stroke='${accent}' stroke-width='2.5' stroke-linecap='round'/>
        <circle cx='50' cy='39' r='2.5' fill='${accent}'/>
        <circle cx='32' cy='24' r='3.5' fill='#ffffff'/>
      </svg>`;

      link.type = 'image/svg+xml';
      link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    } catch (e) {
      // ignore DOM error in non-browser context
    }
  }

  private getHighContrastLightTint(hex: string, targetLightness: number = 0.85): string {
    try {
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      const r = ((num >> 16) & 255) / 255;
      const g = ((num >> 8) & 255) / 255;
      const b = (num & 255) / 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0, s = 0;
      const l = (max + min) / 2;

      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r: h = (g - b) / d + (g < b ? 6 : 0); break;
          case g: h = (b - r) / d + 2; break;
          case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
      }

      // Reconstruct with target lightness and controlled saturation for perfect dark mode readability
      const finalS = Math.min(s, 0.85);
      const finalL = targetLightness;

      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
      };

      const q = finalL < 0.5 ? finalL * (1 + finalS) : finalL + finalS - finalL * finalS;
      const p = 2 * finalL - q;
      const outR = Math.round(hue2rgb(p, q, h + 1/3) * 255);
      const outG = Math.round(hue2rgb(p, q, h) * 255);
      const outB = Math.round(hue2rgb(p, q, h - 1/3) * 255);

      const toHex = (x: number) => {
        const hStr = x.toString(16);
        return hStr.length === 1 ? '0' + hStr : hStr;
      };
      return `#${toHex(outR)}${toHex(outG)}${toHex(outB)}`;
    } catch {
      return '#c7d2fe';
    }
  }

  private hexToRgba(hex: string, alpha: number): string {
    try {
      let c = hex.replace('#', '');
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    } catch {
      return `rgba(236, 0, 140, ${alpha})`;
    }
  }

  private adjustColor(color: string, amount: number): string {
    try {
      let c = color.replace('#', '');
      if (c.length === 3) c = c.split('').map(x => x + x).join('');
      const num = parseInt(c, 16);
      let r = (num >> 16) + amount;
      let g = ((num >> 8) & 255) + amount;
      let b = (num & 255) + amount;

      r = Math.min(255, Math.max(0, r));
      g = Math.min(255, Math.max(0, g));
      b = Math.min(255, Math.max(0, b));

      const toHex = (n: number) => n.toString(16).padStart(2, '0');
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    } catch {
      return color;
    }
  }

  // Add new tenant
  addTenant(newTenant: Partial<Tenant>): Tenant {
    const id = `tenant-${newTenant.slug || 'org-' + Date.now()}`;
    const tenant: Tenant = {
      id,
      name: newTenant.name || 'New Organization Academy',
      slug: newTenant.slug || 'new-org',
      domain: newTenant.domain || `${newTenant.slug}.lmscloud.io`,
      plan: newTenant.plan || 'Starter',
      status: 'Active',
      adminEmail: newTenant.adminEmail || 'admin@neworg.io',
      createdAt: new Date().toISOString().split('T')[0],
      renewalDate: new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0],
      branding: {
        primaryColor: newTenant.branding?.primaryColor || '#EC008C', // 100% Pantone Magenta (BRAC Pink Standard)
        accentColor: newTenant.branding?.accentColor || '#C40072',
        tagline: newTenant.branding?.tagline || 'Custom Enterprise Learning Experience',
        bannerUrl: newTenant.branding?.bannerUrl || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
        logoUrl: newTenant.branding?.logoUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=200&q=80',
        customCssEnabled: true,
        ssoProvider: newTenant.branding?.ssoProvider || 'None'
      },
      departments: newTenant.departments && newTenant.departments.length > 0 
        ? newTenant.departments 
        : ['Engineering', 'Marketing', 'Sales', 'Operations'],
      stats: {
        seatLimit: newTenant.stats?.seatLimit || 500,
        seatsUsed: 1,
        totalCourses: 2,
        totalLearners: 1,
        completionRate: 0,
        complianceRate: 100,
        storageUsedGb: 5.0,
        storageLimitGb: 200
      },
      features: {
        scormSupport: true,
        aiTutor: true,
        liveWebinars: true,
        customCertificates: true,
        whiteLabel: newTenant.plan === 'Enterprise',
        customDomain: true
      }
    };

    this.tenants.update(list => [tenant, ...list]);
    this.activeTenantId.set(tenant.id);
    this.logAction('Tenant Provisioned', `New tenant created: ${tenant.name} (${tenant.plan} Plan)`, 'success');
    return tenant;
  }

  // Update existing tenant settings & branding
  updateTenant(updatedTenant: Tenant) {
    this.tenants.update(list => list.map(t => t.id === updatedTenant.id ? updatedTenant : t));
    this.logAction('Tenant Settings Updated', `Updated branding & config for ${updatedTenant.name}`, 'info');
  }

  // Toggle tenant status
  toggleTenantStatus(tenantId: string) {
    this.tenants.update(list => list.map(t => {
      if (t.id === tenantId) {
        const nextStatus = t.status === 'Active' ? 'Suspended' : 'Active';
        this.logAction('Tenant Status Changed', `${t.name} status updated to ${nextStatus}`, nextStatus === 'Active' ? 'success' : 'danger');
        return { ...t, status: nextStatus };
      }
      return t;
    }));
  }

  // Add course
  addCourse(newCourse: Partial<Course>): Course {
    const tenantId = this.activeRole() === 'super_admin' ? (newCourse.tenantId || 'global') : this.activeTenantId();
    const course: Course = {
      id: `course-${Date.now()}`,
      tenantId,
      title: newCourse.title || 'Untitled Course',
      subtitle: newCourse.subtitle || '',
      description: newCourse.description || '',
      coverImage: newCourse.coverImage || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
      category: newCourse.category || 'Engineering',
      level: newCourse.level || 'Beginner',
      durationMinutes: newCourse.durationMinutes || 60,
      isMandatory: newCourse.isMandatory || false,
      complianceDeadlineDays: newCourse.complianceDeadlineDays,
      instructorName: newCourse.instructorName || this.activeUser().name,
      instructorTitle: newCourse.instructorTitle || 'Course Instructor',
      instructorAvatar: newCourse.instructorAvatar || this.activeUser().avatar,
      rating: 5.0,
      reviewCount: 1,
      enrolledCount: 0,
      certificateEnabled: newCourse.certificateEnabled ?? true,
      status: 'Published',
      tags: newCourse.tags || ['Training'],
      createdAt: new Date().toISOString().split('T')[0],
      targetDepartments: newCourse.targetDepartments || this.activeTenant().departments,
      modules: newCourse.modules || [
        {
          id: `mod-${Date.now()}-1`,
          title: 'Module 1: Introduction & Fundamentals',
          durationMinutes: 30,
          lessons: [
            {
              id: `les-${Date.now()}-1`,
              title: '1.1 Course Overview & Key Objectives',
              type: 'article',
              durationMinutes: 10,
              summary: 'Welcome to this comprehensive course. Review objectives and roadmap.',
              contentHtml: '<p class="text-text-secondary">Welcome to this course module. Complete all lessons and knowledge checks to earn your verified certificate.</p>'
            }
          ]
        }
      ]
    };

    this.courses.update(list => [course, ...list]);
    this.logAction('Course Created', `New course published: ${course.title}`, 'success');
    return course;
  }

  // Enroll in course
  enrollInCourse(courseId: string, userId: string): CourseEnrollment {
    const existing = this.enrollments().find(e => e.courseId === courseId && e.userId === userId);
    if (existing) return existing;

    const newEnrollment: CourseEnrollment = {
      id: `enr-${Date.now()}`,
      tenantId: this.activeTenantId(),
      userId,
      courseId,
      progressPercent: 0,
      completedLessonIds: [],
      quizScores: {},
      status: 'in_progress',
      startedAt: new Date().toISOString()
    };

    this.enrollments.update(list => [newEnrollment, ...list]);
    
    // Update user enrolled courses
    this.users.update(list => list.map(u => {
      if (u.id === userId && !u.enrolledCourses.includes(courseId)) {
        return { ...u, enrolledCourses: [...u.enrolledCourses, courseId] };
      }
      return u;
    }));

    // Increment course enrolled count
    this.courses.update(list => list.map(c => {
      if (c.id === courseId) {
        return { ...c, enrolledCount: c.enrolledCount + 1 };
      }
      return c;
    }));

    this.logAction('Course Enrolled', `User enrolled in course (${courseId})`, 'info');
    return newEnrollment;
  }

  // Mark lesson completed and update progress / certificate trigger
  completeLesson(courseId: string, lessonId: string, userId: string, quizScore?: number) {
    let enrollment = this.enrollments().find(e => e.courseId === courseId && e.userId === userId);
    if (!enrollment) {
      enrollment = this.enrollInCourse(courseId, userId);
    }

    const course = this.courses().find(c => c.id === courseId);
    if (!course) return;

    // Total lessons count
    let allLessons: string[] = [];
    course.modules.forEach(m => m.lessons.forEach(l => allLessons.push(l.id)));
    const totalLessons = allLessons.length;

    const completedIds = Array.from(new Set([...enrollment.completedLessonIds, lessonId]));
    const progressPercent = Math.min(100, Math.round((completedIds.length / totalLessons) * 100));
    const isCompleted = progressPercent === 100;

    const updatedQuizScores = { ...enrollment.quizScores };
    if (quizScore !== undefined) {
      updatedQuizScores[lessonId] = quizScore;
    }

    this.enrollments.update(list => list.map(e => {
      if (e.id === enrollment!.id) {
        return {
          ...e,
          completedLessonIds: completedIds,
          progressPercent,
          quizScores: updatedQuizScores,
          status: isCompleted ? 'completed' : 'in_progress',
          completedAt: isCompleted ? new Date().toISOString() : e.completedAt
        };
      }
      return e;
    }));

    // If 100% completed, award certificate and user points
    if (isCompleted && !this.certificates().some(c => c.courseId === courseId && c.userId === userId)) {
      this.issueCertificate(course, userId);
    }
  }

  // Issue dynamic certificate
  issueCertificate(course: Course, userId: string): Certificate {
    const user = this.users().find(u => u.id === userId) || this.activeUser();
    const tenant = this.activeTenant();

    const certId = `cert-${Date.now().toString().slice(-5)}`;
    const verificationCode = `${tenant.slug.slice(0, 3).toUpperCase()}-${course.category.slice(0, 3).toUpperCase()}-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const newCert: Certificate = {
      id: certId,
      tenantId: tenant.id,
      tenantName: tenant.name,
      tenantLogo: tenant.branding.logoUrl,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      courseId: course.id,
      courseTitle: course.title,
      category: course.category,
      issuedDate: new Date().toISOString().split('T')[0],
      verificationCode,
      gradeScore: 98,
      instructorName: course.instructorName,
      expiryDate: new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };

    this.certificates.update(list => [newCert, ...list]);

    // Update user achievements
    this.users.update(list => list.map(u => {
      if (u.id === userId) {
        const completedCourses = Array.from(new Set([...u.completedCourses, course.id]));
        const earnedCertificates = Array.from(new Set([...u.earnedCertificates, certId]));
        const newPoints = u.points + 250;
        return {
          ...u,
          completedCourses,
          earnedCertificates,
          points: newPoints,
          complianceStatus: 'Compliant'
        };
      }
      return u;
    }));

    this.logAction('Certificate Issued', `Earned verified certificate for "${course.title}" (${verificationCode})`, 'success');
    return newCert;
  }

  // Add user to tenant
  addUser(newUser: Partial<User>): User {
    const tenantId = newUser.tenantId || this.activeTenantId();
    const user: User = {
      id: `usr-${Date.now().toString().slice(-6)}`,
      tenantId,
      name: newUser.name || 'New Learner',
      email: newUser.email || 'learner@domain.io',
      avatar: newUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
      role: newUser.role || 'learner',
      department: newUser.department || this.activeTenant().departments[0] || 'General',
      enrolledCourses: [],
      completedCourses: [],
      earnedCertificates: [],
      points: 100,
      badges: ['Welcome'],
      lastActive: 'Just now',
      status: 'Active',
      complianceStatus: 'Compliant'
    };

    this.users.update(list => [user, ...list]);
    
    // Update tenant seat stats
    this.tenants.update(list => list.map(t => {
      if (t.id === tenantId) {
        return {
          ...t,
          stats: {
            ...t.stats,
            seatsUsed: Math.min(t.stats.seatLimit, t.stats.seatsUsed + 1),
            totalLearners: t.stats.totalLearners + 1
          }
        };
      }
      return t;
    }));

    this.logAction('User Invited', `Added user: ${user.name} (${user.email}) -> ${user.department}`, 'success');
    return user;
  }

  // Trigger automated compliance reminder
  sendComplianceReminders(department?: string): number {
    const overdueUsers = this.tenantUsers().filter(u => 
      u.complianceStatus === 'Overdue' || u.complianceStatus === 'At Risk'
    );
    const count = department ? overdueUsers.filter(u => u.department === department).length : overdueUsers.length;
    this.logAction('Compliance Reminders Dispatched', `Sent automated email notifications to ${count} personnel at risk`, 'warning');
    return count;
  }

  // Schedule Live Webinar
  addWebinar(newWebinar: Partial<LiveWebinar>): LiveWebinar {
    const webinar: LiveWebinar = {
      id: `web-${Date.now().toString().slice(-5)}`,
      tenantId: this.activeTenantId(),
      title: newWebinar.title || 'Live Virtual Classroom',
      description: newWebinar.description || 'Live instructor session',
      instructor: newWebinar.instructor || this.activeUser().name,
      instructorAvatar: newWebinar.instructorAvatar || this.activeUser().avatar,
      scheduledAt: newWebinar.scheduledAt || new Date(Date.now() + 86400000).toISOString(),
      durationMinutes: newWebinar.durationMinutes || 60,
      attendeeCount: 1,
      maxAttendees: newWebinar.maxAttendees || 250,
      platform: newWebinar.platform || 'Built-in WebRTC',
      status: 'Upcoming',
      joinUrl: '#'
    };

    this.webinars.update(list => [webinar, ...list]);
    this.logAction('Webinar Scheduled', `Live session created: "${webinar.title}"`, 'info');
    return webinar;
  }

  // Log system actions
  logAction(action: string, target: string, severity: 'info' | 'warning' | 'success' | 'danger') {
    const tenant = this.activeTenant();
    const user = this.activeUser();
    const newLog: AuditLog = {
      id: `log-${Date.now().toString().slice(-6)}`,
      tenantId: tenant.id,
      tenantName: tenant.name,
      actor: user.name,
      actorRole: user.role === 'system_admin' || (user.role as any) === 'super_admin' ? 'System Admin' : (user.role === 'lms_admin' || (user.role as any) === 'tenant_admin') ? 'LMS Admin' : user.role,
      action,
      target,
      timestamp: 'Just now',
      severity,
      ipAddress: '192.168.1.1'
    };

    this.auditLogs.update(list => [newLog, ...list.slice(0, 49)]);
  }

  // Update Admin Layout Preferences (Mapped with active LMS)
  updateLayoutPreferences(prefs: Partial<AdminLayoutPreferences>) {
    this.adminLayoutPreferences.update(current => ({
      ...current,
      ...prefs
    }));
    const currentLmsId = this.activeLmsId();
    if (currentLmsId) {
      this.updateLmsLayoutPreferences(currentLmsId, prefs);
    }
    this.logAction('Layout Customization Changed', `Switched layout to navigation mode: ${prefs.navigationMode || this.adminLayoutPreferences().navigationMode}`, 'info');
  }

  // Publish / Save Custom Tenant Dashboard
  publishTenantDashboard(tenantId: string, widgets: DashboardWidget[], publishedByName?: string): CustomTenantDashboard {
    const user = this.activeUser();
    const current = this.tenantDashboards()[tenantId];
    const newVersion = current ? current.version + 1 : 1;

    const published: CustomTenantDashboard = {
      tenantId,
      isPublished: true,
      publishedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      publishedBy: publishedByName || `${user.name} (${user.role === 'super_admin' ? 'Super Admin' : 'Tenant Admin'})`,
      version: newVersion,
      widgets: JSON.parse(JSON.stringify(widgets))
    };

    this.tenantDashboards.update(map => ({
      ...map,
      [tenantId]: published
    }));

    this.logAction('Custom Dashboard Published', `Published v${newVersion} dashboard layout with ${widgets.length} modular widgets for tenant ${this.activeTenant().name}`, 'success');
    this.showToast(
      `Tenant dashboard layout (v${newVersion}) has been published successfully.`,
      'success',
      4500,
      'Dashboard Published',
      'Live Published'
    );
    return published;
  }

  // Reset Tenant Dashboard to standard default widgets
  resetTenantDashboard(tenantId: string): CustomTenantDashboard {
    const user = this.activeUser();
    const defaults: CustomTenantDashboard = {
      tenantId,
      isPublished: true,
      publishedAt: 'Reset to System Default',
      publishedBy: user.name,
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_DASHBOARD_WIDGETS))
    };

    this.tenantDashboards.update(map => ({
      ...map,
      [tenantId]: defaults
    }));

    this.logAction('Dashboard Reset', `Reset dashboard layout to factory template for ${this.activeTenant().name}`, 'warning');
    this.showToast(
      `Tenant dashboard layout has been reset to system factory defaults.`,
      'info',
      4000,
      'Reset Complete'
    );
    return defaults;
  }

  // Update a user by ID
  updateUser(userId: string, changes: Partial<User>) {
    this.users.update(list => list.map(u => {
      if (u.id === userId) {
        return { ...u, ...changes };
      }
      return u;
    }));
    this.logAction('User Profile Updated', `Updated profile information for user ${userId}`, 'info');
  }

  // Update current active user's profile
  updateActiveUserProfile(changes: Partial<User>) {
    const current = this.activeUser();
    this.updateUser(current.id, changes);
  }

  // Set Dumbledore user session (Standard LMS workspace with LMS Admin, Instructor, and Learner access)
  setDumbledoreUser(initialRole: UserRole = 'lms_admin'): User {
    const validRole = (initialRole === 'lms_admin' || initialRole === 'instructor' || initialRole === 'learner')
      ? initialRole
      : 'lms_admin';
    this.activeRole.set(validRole);
    this.isAdminPortalSession.set(false);
    LocalPersistenceRepository.setAdminPortalSession(false);

    // Target active LMS under tenant-brac
    const targetOrgId = this.activeTenantId() || 'tenant-brac';
    const orgLms = this.lmsInstances().filter(l => l.organizationId === targetOrgId);
    if (orgLms.length > 0 && !this.activeLmsId()) {
      this.activeLmsId.set(orgLms[0].id);
    }

    const user: User = {
      id: 'usr-dumbledore',
      tenantId: targetOrgId,
      name: 'Albus Dumbledore',
      email: 'dumbledore@hogwarts.lms',
      avatar: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=150&q=80',
      role: 'lms_admin',
      department: 'Executive Administration & Leadership',
      enrolledCourses: [],
      completedCourses: [],
      earnedCertificates: [],
      points: 9999,
      badges: ['LMS Admin', 'Instructor', 'Master Educator'],
      lastActive: 'Just now',
      status: 'Active',
      complianceStatus: 'Compliant'
    };
    this.customLoggedInUser.set(user);
    this.users.update(list => {
      const exists = list.some(u => u.id === 'usr-dumbledore');
      return exists ? list.map(u => u.id === 'usr-dumbledore' ? user : u) : [user, ...list];
    });
    this.logAction('User Sign In', `User ${user.name} signed in successfully with LMS Admin, Instructor & Learner access`, 'success');
    return user;
  }

  // Set BRAC Admin user session (Scoped access to System Admin & Org Admin)
  setAdminUser(): User {
    this.activeTenantId.set('tenant-brac');
    this.activeRole.set('system_admin');
    this.isAdminPortalSession.set(true);
    LocalPersistenceRepository.setAdminPortalSession(true);

    const user: User = {
      id: 'usr-admin',
      tenantId: 'tenant-brac',
      name: 'BRAC Administrator',
      email: 'admin@brac.net',
      avatar: 'https://freelogopng.com/images/all_img/1679820004brac-icon.png',
      role: 'system_admin',
      department: 'Central Administration & Governance',
      enrolledCourses: [],
      completedCourses: [],
      earnedCertificates: [],
      points: 9999,
      badges: ['System Admin', 'Org Admin', 'BRAC Executive'],
      lastActive: 'Just now',
      status: 'Active',
      complianceStatus: 'Compliant',
      joinDate: '2023-01-01',
      title: 'Enterprise System & Org Administrator',
      phone: '+880 2 2222 81265',
      bio: 'Enterprise Administrator with System Admin and Org Admin scope.'
    };

    this.customLoggedInUser.set(user);
    this.users.update(list => {
      const exists = list.some(u => u.id === 'usr-admin');
      return exists ? list.map(u => u.id === 'usr-admin' ? user : u) : [user, ...list];
    });

    // Enforce BRAC standard Magenta theme
    this.applyTenantTheme(
      '#EC008C',
      '#C40072',
      'https://freelogopng.com/images/all_img/1679820004brac-icon.png',
      'BRAC Learning Portal',
      'solid'
    );

    this.logAction('Admin Sign In', `User ${user.name} signed in successfully via Admin Portal`, 'success');
    return user;
  }

  // Log out or reset session simulation
  logout() {
    this.logAction('User Sign Out', `User ${this.activeUser().name} signed out of session`, 'info');
    this.customLoggedInUser.set(null);
    this.isAdminPortalSession.set(false);
    LocalPersistenceRepository.setAdminPortalSession(false);
    LocalPersistenceRepository.setAuthSession(null);
  }

  // =========================================================================
  // PLAN MANAGEMENT & LIFECYCLE (OneLMS Hierarchy: Org -> LMS -> Plan -> Phase)
  // =========================================================================
  plans = signal<Plan[]>(INITIAL_PLANS);

  // Plans scoped to the currently active LMS workspace context
  activeLmsPlans = computed<Plan[]>(() => {
    const currentLmsId = this.activeLmsId();
    return this.plans().filter(p => p.lmsId === currentLmsId);
  });

  savePlan(plan: Plan): void {
    const existing = this.plans().find(p => p.id === plan.id);
    if (existing) {
      this.plans.update(list => list.map(p => p.id === plan.id ? plan : p));
    } else {
      this.plans.update(list => [plan, ...list]);
    }
  }

  // Get specific plan by ID
  getPlan(planId: string): Plan | undefined {
    return this.plans().find(p => p.id === planId);
  }

  // Get phases for a specific plan
  getPlanPhases(planId: string): Phase[] {
    const plan = this.getPlan(planId);
    return plan?.phases || [];
  }

  // Assign Plan Owner (§7 - LMS Admin action, single owner per plan)
  assignPlanOwner(planId: string, owner: PlanOwner): { success: boolean; error?: string } {
    const plan = this.getPlan(planId);
    if (!plan) {
      return { success: false, error: 'Plan not found.' };
    }

    if (!owner.name || !owner.name.trim()) {
      return { success: false, error: 'Plan Owner name is mandatory.' };
    }

    if (!owner.email || !owner.email.trim()) {
      return { success: false, error: 'Plan Owner email is mandatory.' };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
    if (!emailRegex.test(owner.email.trim())) {
      return { success: false, error: 'Invalid email address format.' };
    }

    if (owner.contactNumber && owner.contactNumber.trim()) {
      const phoneRegex = /^01[3-9]\d{8}$/;
      if (!phoneRegex.test(owner.contactNumber.trim())) {
        return { success: false, error: 'Contact number must be 11 digits starting with 013-019.' };
      }
    }

    const todayStr = formatDateDDMMYYYY(new Date());
    const currentUser = this.activeUser();

    const updatedOwner: PlanOwner = {
      userId: owner.userId || null,
      name: owner.name.trim(),
      email: owner.email.trim(),
      contactNumber: owner.contactNumber ? owner.contactNumber.trim() : undefined,
      assignedAt: todayStr,
      assignedBy: currentUser.name || 'LMS Admin',
      invitationStatus: 'accepted'
    };

    this.plans.update(list => list.map(p => {
      if (p.id === planId) {
        return {
          ...p,
          owner: updatedOwner,
          updatedDate: todayStr
        };
      }
      return p;
    }));

    this.logAction(
      'Plan Owner Assigned',
      `Assigned "${updatedOwner.name}" (${updatedOwner.email}) as Plan Owner for "${plan.name}" (${plan.planCode})`,
      'success'
    );

    this.showToast(
      `Plan Owner "${updatedOwner.name}" assigned successfully.`,
      'success',
      4500,
      'Plan Owner Assigned',
      'OWNER ASSIGNED'
    );

    return { success: true };
  }

  // Edit / Update Plan details (§10)
  updatePlan(planId: string, changes: Partial<Plan>): { success: boolean; errors?: string[] } {
    const existing = this.getPlan(planId);
    if (!existing) {
      return { success: false, errors: ['Plan not found.'] };
    }

    // Archived plans are locked
    if (existing.status === 'Archived') {
      return { success: false, errors: ['Archived Plans are not editable through standard operations.'] };
    }

    const merged: Plan = {
      ...existing,
      ...changes,
      // Immutable properties
      id: existing.id,
      planCode: existing.planCode,
      lmsId: existing.lmsId,
      organizationId: existing.organizationId,
      createdDate: existing.createdDate,
      createdBy: existing.createdBy,
      status: existing.status
    };

    // Validate integrity and date constraints
    const validation = validatePlanAndPhases(merged, changes.phases || existing.phases);
    if (!validation.isValid) {
      return { success: false, errors: validation.errors };
    }

    const todayStr = formatDateDDMMYYYY(new Date());
    merged.updatedDate = todayStr;
    merged.phaseCount = merged.phases ? merged.phases.length : existing.phaseCount;

    this.plans.update(list => list.map(p => p.id === planId ? merged : p));

    this.logAction(
      'Plan Updated',
      `Updated plan details for "${merged.name}" (${merged.planCode})`,
      'info'
    );

    this.showToast(
      'Plan details updated successfully.',
      'success',
      4500,
      'Plan Updated',
      'SAVED'
    );

    return { success: true };
  }

  // Activate Plan (§11: Published -> Active)
  activatePlan(planId: string): { success: boolean; errors?: string[] } {
    const plan = this.getPlan(planId);
    if (!plan) {
      return { success: false, errors: ['Plan not found.'] };
    }

    if (plan.status !== 'Published') {
      return { success: false, errors: [`Plan must be in "Published" status to activate. Current status: ${plan.status}.`] };
    }

    const errors: string[] = [];

    if (!plan.owner || !plan.owner.name || !plan.owner.email) {
      errors.push('Plan must have an assigned Plan Owner before activation.');
    }

    const phases = plan.phases || [];
    if (phases.length === 0) {
      errors.push('Required Phase structure is missing. A Plan must have at least one Phase before activation.');
    }

    const integrity = validatePlanAndPhases(plan, phases);
    if (!integrity.isValid) {
      errors.push(...integrity.errors);
    }

    if (errors.length > 0) {
      this.showToast(
        'Cannot activate Plan. Critical validation conditions are incomplete.',
        'error',
        5000,
        'Activation Blocked'
      );
      return { success: false, errors };
    }

    const todayStr = formatDateDDMMYYYY(new Date());

    this.plans.update(list => list.map(p => {
      if (p.id === planId) {
        return {
          ...p,
          status: 'Active',
          updatedDate: todayStr,
          capabilities: {
            ...p.capabilities,
            canEdit: true,
            canAssignOwner: true,
            canActivate: false,
            canArchive: true,
            protectedFields: ['startDate', 'endDate', 'durationType']
          }
        };
      }
      return p;
    }));

    this.logAction(
      'Plan Activated',
      `Activated Plan "${plan.name}" (${plan.planCode}) for LMS ${plan.lmsId}`,
      'success'
    );

    this.showToast(
      `${plan.name} is activated`,
      'success',
      4500,
      'Plan Activated',
      'ACTIVE'
    );

    return { success: true };
  }

  // Archive Plan (§12)
  archivePlan(planId: string): { success: boolean; error?: string } {
    const plan = this.getPlan(planId);
    if (!plan) {
      return { success: false, error: 'Plan not found.' };
    }

    if (plan.status === 'Archived') {
      return { success: false, error: 'Plan is already archived.' };
    }

    const todayStr = formatDateDDMMYYYY(new Date());

    this.plans.update(list => list.map(p => {
      if (p.id === planId) {
        return {
          ...p,
          status: 'Archived',
          updatedDate: todayStr,
          capabilities: {
            canEdit: false,
            canAssignOwner: false,
            canActivate: false,
            canArchive: false,
            protectedFields: ['*']
          }
        };
      }
      return p;
    }));

    this.logAction(
      'Plan Archived',
      `Archived Plan "${plan.name}" (${plan.planCode})`,
      'warning'
    );

    this.showToast(
      'Plan archived successfully.',
      'info',
      4500,
      'Plan Archived',
      'ARCHIVED'
    );

    return { success: true };
  }

  // =========================================================================
  // PHASE MANAGEMENT & PHASE CREATION FLOW (§0 - §13 OneLMS Phase Spec)
  // =========================================================================
  phaseDrafts = signal<Record<string, any>>({});

  savePhaseDraft(draft: any) {
    this.phaseDrafts.update(m => ({ ...m, [draft.id]: draft }));
    this.logAction('Phase Draft Saved', `Saved draft for Phase "${draft.basicInfo?.name || draft.id}"`, 'info');
  }

  getPhaseDraft(id: string): any {
    return this.phaseDrafts()[id];
  }

  // Add new Phase to a Plan
  addPhaseToPlan(planId: string, phaseData: Partial<Phase>, silent = false): { success: boolean; phase?: Phase; error?: string } {
    const plan = this.getPlan(planId);
    if (!plan) {
      return { success: false, error: 'Parent Plan not found.' };
    }

    const currentPhases = plan.phases || [];
    const newSeq = phaseData.sequence || (currentPhases.length + 1);
    const newId = phaseData.id || `PHASE-${plan.planCode || 'PLAN'}-${String(newSeq).padStart(2, '0')}`;

    const newPhase: Phase = {
      id: newId,
      planId: plan.id,
      name: phaseData.name || `Phase ${newSeq}`,
      sequence: newSeq,
      startDate: phaseData.startDate || plan.startDate,
      endDate: phaseData.endDate || plan.endDate,
      status: phaseData.status || 'Draft',
      courseCount: phaseData.assignedCourses ? phaseData.assignedCourses.length : (phaseData.courseCount || 0),
      taskCount: phaseData.taskCount || 0,
      deliveryClassCount: phaseData.deliveryClassCount || 0,
      prerequisiteStatus: phaseData.prerequisiteStatus || 'None',
      certificateBadgeStatus: phaseData.certificateBadgeStatus || 'None',
      description: phaseData.description || '',
      assignedCourses: phaseData.assignedCourses || []
    };

    const updatedPhases = [...currentPhases, newPhase].sort((a, b) => a.sequence - b.sequence);
    const todayStr = formatDateDDMMYYYY(new Date());

    this.plans.update(list => list.map(p => {
      if (p.id === planId) {
        return {
          ...p,
          phases: updatedPhases,
          phaseCount: updatedPhases.length,
          updatedDate: todayStr
        };
      }
      return p;
    }));

    this.logAction(
      'Phase Created',
      `Created Phase "${newPhase.name}" (#${newPhase.sequence}) under Plan "${plan.name}"`,
      'success'
    );

    if (!silent) {
      this.showToast(
        `Phase "${newPhase.name}" created successfully.`,
        'success',
        4500,
        'Phase Created',
        'SAVED'
      );
    }

    return { success: true, phase: newPhase };
  }

  // Update existing Phase in Plan
  updatePhaseInPlan(planId: string, phaseId: string, phaseData: Partial<Phase>, silent = false): { success: boolean; phase?: Phase; error?: string } {
    const plan = this.getPlan(planId);
    if (!plan) {
      return { success: false, error: 'Parent Plan not found.' };
    }

    const currentPhases = plan.phases || [];
    const existingIndex = currentPhases.findIndex(ph => ph.id === phaseId);
    if (existingIndex === -1) {
      return { success: false, error: 'Phase not found in this Plan.' };
    }

    const updatedPhase: Phase = {
      ...currentPhases[existingIndex],
      ...phaseData,
      id: phaseId,
      planId: plan.id
    };

    const updatedPhases = currentPhases.map(ph => ph.id === phaseId ? updatedPhase : ph).sort((a, b) => a.sequence - b.sequence);
    const todayStr = formatDateDDMMYYYY(new Date());

    this.plans.update(list => list.map(p => {
      if (p.id === planId) {
        return {
          ...p,
          phases: updatedPhases,
          updatedDate: todayStr
        };
      }
      return p;
    }));

    this.logAction(
      'Phase Updated',
      `Updated Phase "${updatedPhase.name}" (#${updatedPhase.sequence}) in Plan "${plan.name}"`,
      'info'
    );

    if (!silent) {
      this.showToast(
        `Phase "${updatedPhase.name}" updated successfully.`,
        'success',
        4500,
        'Phase Updated',
        'SAVED'
      );
    }

    return { success: true, phase: updatedPhase };
  }

  // Delete Phase from Plan
  deletePhaseFromPlan(planId: string, phaseId: string): { success: boolean; error?: string } {
    const plan = this.getPlan(planId);
    if (!plan) {
      return { success: false, error: 'Parent Plan not found.' };
    }

    const currentPhases = plan.phases || [];
    const target = currentPhases.find(ph => ph.id === phaseId);
    if (!target) {
      return { success: false, error: 'Phase not found in this Plan.' };
    }

    const remainingPhases = currentPhases.filter(ph => ph.id !== phaseId);
    const todayStr = formatDateDDMMYYYY(new Date());

    this.plans.update(list => list.map(p => {
      if (p.id === planId) {
        return {
          ...p,
          phases: remainingPhases,
          phaseCount: remainingPhases.length,
          updatedDate: todayStr
        };
      }
      return p;
    }));

    this.logAction(
      'Phase Deleted',
      `Deleted Phase "${target.name}" from Plan "${plan.name}"`,
      'warning'
    );

    this.showToast(
      `Phase "${target.name}" removed from ${plan.name}.`,
      'info',
      4000,
      'Phase Removed'
    );

    return { success: true };
  }

  // =========================================================================
  // CERTIFICATE TEMPLATES MANAGEMENT (§0 - §13 OneLMS Certificate Spec)
  // =========================================================================
  certificateTemplates = signal<CertificateTemplate[]>(INITIAL_CERTIFICATE_TEMPLATES);
  certificateMappings = signal<CertificateMapping[]>(INITIAL_CERTIFICATE_MAPPINGS);
  certificateDashboardLayout = signal<CertificateDashboardLayout>(JSON.parse(JSON.stringify(DEFAULT_CERTIFICATE_DASHBOARD_LAYOUT)));
  certificateActivities = signal<CertificateActivityEvent[]>(INITIAL_CERTIFICATE_ACTIVITIES);

  // Dynamic Permission Capability Object based on active user role (§0.1)
  certificateTemplatePermissions = computed<CertificateTemplatePermissions>(() => {
    const role = this.activeRole();
    const isSysAdmin = role === 'system_admin' || (role as any) === 'super_admin';
    const isOrgAdmin = role === 'tenant_admin';
    const isLmsAdmin = role === 'lms_admin';
    const isTrainer = role === 'instructor';
    const isLearner = role === 'learner';

    return {
      canViewFeature: true,
      canCreate: isSysAdmin || isOrgAdmin || isLmsAdmin || isTrainer,
      canEdit: isSysAdmin || isOrgAdmin || isLmsAdmin || isTrainer,
      canDuplicate: isSysAdmin || isOrgAdmin || isLmsAdmin || isTrainer,
      canDelete: isSysAdmin || isOrgAdmin || isLmsAdmin || isTrainer,
      canArchive: isSysAdmin || isOrgAdmin || isLmsAdmin,
      canPublish: isSysAdmin || isOrgAdmin || isLmsAdmin || isTrainer,
      canSetOrgWideSharing: isSysAdmin || isOrgAdmin,
      canManageDashboardStudio: isSysAdmin || isOrgAdmin || isLmsAdmin
    };
  });

  // CT-03: Template Visibility removed — every template is accessible to users with module role access
  scopedCertificateTemplates = computed<CertificateTemplate[]>(() => {
    return this.certificateTemplates();
  });

  // Published Certificate Templates (For Course, Phase, and Plan Output Selectors)
  publishedCertificateTemplates = computed<CertificateTemplate[]>(() => {
    return this.scopedCertificateTemplates().filter(t => t.status === 'published');
  });

  // Active Creation Drafts (Resumable)
  activeCertificateDrafts = computed<CertificateTemplate[]>(() => {
    return this.scopedCertificateTemplates().filter(t => t.status === 'draft');
  });

  // Certificate KPI Summary
  certificateKpis = computed(() => {
    const templates = this.scopedCertificateTemplates();
    const total = templates.length;
    const published = templates.filter(t => t.status === 'published').length;
    const draft = templates.filter(t => t.status === 'draft').length;
    const archived = templates.filter(t => t.status === 'archived').length;

    const curriculumMappings = this.certificateMappings().filter(
      m => m.targetType === 'course' || m.targetType === 'phase' || m.targetType === 'plan'
    );

    return {
      total,
      published,
      draft,
      archived,
      privateCount: 0,
      lmsCount: total,
      orgCount: 0,
      totalMappings: curriculumMappings.length,
      publishedPct: total > 0 ? Math.round((published / total) * 100) : 0,
      draftPct: total > 0 ? Math.round((draft / total) * 100) : 0,
      archivedPct: total > 0 ? Math.round((archived / total) * 100) : 0
    };
  });

  getCertificateTemplateById(id: string): CertificateTemplate | undefined {
    return this.certificateTemplates().find(t => t.id === id);
  }

  // Create new Certificate Template
  createCertificateTemplate(data: Partial<CertificateTemplate>): CertificateTemplate {
    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    const tenant = this.activeTenant();
    const user = this.activeUser();

    const numericId = Math.floor(1000 + Math.random() * 9000);
    const id = data.id || `CERT-TMP-${tenant.numericId || '1972'}-${numericId}`;

    const newTemplate: CertificateTemplate = {
      id,
      name: data.name || 'Untitled Certificate Template',
      description: data.description || '',
      orientation: data.orientation || 'landscape',
      paperSize: data.paperSize || 'A4',
      canvas: data.canvas || { widthPx: 3508, heightPx: 2480, referenceDpi: 300 },
      background: data.background || {
        fileUrl: '',
        fileName: ''
      },
      slotLayout: data.slotLayout,
      elements: data.elements || [],
      status: data.status || 'draft',
      version: 1,
      creationStatus: data.creationStatus || 'saved',
      lastCompletedStep: data.lastCompletedStep || 'background-details',
      createdBy: data.createdBy || user.name,
      createdById: data.createdById || user.id,
      createdAt: timestamp,
      updatedAt: timestamp,
      usageCount: 0,
      previewThumbnail: data.previewThumbnail ?? data.background?.fileUrl ?? ''
    };

    this.certificateTemplates.update(list => [newTemplate, ...list]);

    this.logCertificateActivity({
      templateId: newTemplate.id,
      templateName: newTemplate.name,
      eventType: newTemplate.status === 'published' ? 'published' : 'created',
      actorName: user.name,
      timestamp,
      message: newTemplate.status === 'published' 
        ? `${newTemplate.name} has been published successfully` 
        : `Created new certificate template "${newTemplate.name}"`
    });

    return newTemplate;
  }

  // Update existing Certificate Template
  updateCertificateTemplate(id: string, updates: Partial<CertificateTemplate>): boolean {
    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;
    const user = this.activeUser();

    let targetName = '';
    this.certificateTemplates.update(list => list.map(t => {
      if (t.id === id) {
        targetName = updates.name || t.name;
        return {
          ...t,
          ...updates,
          id: t.id, // Immutable ID
          updatedAt: timestamp
        };
      }
      return t;
    }));

    if (targetName) {
      this.logCertificateActivity({
        templateId: id,
        templateName: targetName,
        eventType: 'edited',
        actorName: user.name,
        timestamp,
        message: `${targetName} details have been updated successfully`
      });
      return true;
    }
    return false;
  }

  // Publish Certificate Template
  publishCertificateTemplate(id: string): boolean {
    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;
    const user = this.activeUser();

    let templateName = '';
    this.certificateTemplates.update(list => list.map(t => {
      if (t.id === id) {
        templateName = t.name;
        return {
          ...t,
          status: 'published',
          creationStatus: 'saved',
          lastCompletedStep: 'preview',
          updatedAt: timestamp
        };
      }
      return t;
    }));

    if (templateName) {
      this.logCertificateActivity({
        templateId: id,
        templateName,
        eventType: 'published',
        actorName: user.name,
        timestamp,
        message: `${templateName} has been published successfully`
      });

      this.showToast('Certificate template has been published successfully.', 'success', 4500, 'Template Published', 'PUBLISHED');
      return true;
    }
    return false;
  }

  // Archive Certificate Template (§7.5, §9)
  archiveCertificateTemplate(id: string): { success: boolean; error?: string } {
    const template = this.getCertificateTemplateById(id);
    if (!template) {
      return { success: false, error: 'Certificate template not found.' };
    }

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;
    const user = this.activeUser();

    this.certificateTemplates.update(list => list.map(t => {
      if (t.id === id) {
        return {
          ...t,
          status: 'archived',
          updatedAt: timestamp
        };
      }
      return t;
    }));

    this.logCertificateActivity({
      templateId: id,
      templateName: template.name,
      eventType: 'archived',
      actorName: user.name,
      timestamp,
      message: `${template.name} has been archived`
    });

    this.showToast(`${template.name} has been archived`, 'info', 4500, 'Template Archived', 'ARCHIVED');
    return { success: true };
  }

  // Delete Draft Certificate Template (§7.5)
  deleteCertificateTemplate(id: string): { success: boolean; error?: string } {
    const template = this.getCertificateTemplateById(id);
    if (!template) {
      return { success: false, error: 'Certificate template not found.' };
    }

    const activeMappings = this.certificateMappings().filter(m => m.templateId === id);
    if (activeMappings.length > 0) {
      this.showToast(`"${template.name}" is mapped to ${activeMappings.length} curriculum target(s) and cannot be deleted until detached.`, 'error', 4500, 'Delete Blocked');
      return { success: false, error: 'Cannot delete template with active curriculum mappings.' };
    }

    if (template.usageCount > 0) {
      this.showToast(`"${template.name}" is referenced by ${template.usageCount} target(s) and cannot be deleted. Archive it instead.`, 'error', 4500, 'Delete Blocked');
      return { success: false, error: 'Cannot delete template in active use.' };
    }

    if (template.status !== 'draft') {
      return { success: false, error: 'Only draft templates can be deleted.' };
    }

    this.certificateTemplates.update(list => list.filter(t => t.id !== id));

    this.showToast(`${template.name} has been deleted`, 'warning', 4500, 'Draft Deleted', 'DELETED');
    return { success: true };
  }

  // Duplicate Certificate Template (§7.5) -> creates new Draft copy
  duplicateCertificateTemplate(id: string): CertificateTemplate {
    const original = this.getCertificateTemplateById(id);
    const tenant = this.activeTenant();
    const user = this.activeUser();

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    const numericId = Math.floor(1000 + Math.random() * 9000);
    const newId = `CERT-TMP-${tenant.numericId || '1972'}-${numericId}`;

    const copy: CertificateTemplate = {
      ...(original ? JSON.parse(JSON.stringify(original)) : {}),
      id: newId,
      name: original ? `${original.name} (Copy)` : 'Certificate Template (Copy)',
      status: 'draft',
      version: 1,
      usageCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      createdBy: user.name,
      createdById: user.id,
      creationStatus: 'draft',
      lastCompletedStep: 'designer'
    };

    this.certificateTemplates.update(list => [copy, ...list]);

    this.logCertificateActivity({
      templateId: copy.id,
      templateName: copy.name,
      eventType: 'duplicated',
      actorName: user.name,
      timestamp,
      message: `Duplicated "${original?.name || id}" as new draft "${copy.name}"`
    });

    this.showToast(`Template duplicated as draft "${copy.name}".`, 'success', 4500, 'Template Duplicated', 'DRAFT');
    return copy;
  }

  // Log Certificate Activity
  private logCertificateActivity(event: Omit<CertificateActivityEvent, 'id'>) {
    const id = `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newEvent: CertificateActivityEvent = { id, ...event };
    this.certificateActivities.update(list => [newEvent, ...list.slice(0, 19)]);
  }

  // Reset Certificate Dashboard Studio to defaults
  resetCertificateDashboard(): CertificateDashboardLayout {
    const defaults: CertificateDashboardLayout = {
      isPublished: true,
      publishedAt: '2026-08-31 00:00:00',
      publishedBy: 'System Default',
      version: 1,
      widgets: JSON.parse(JSON.stringify(DEFAULT_CERTIFICATE_DASHBOARD_LAYOUT.widgets))
    };
    this.certificateDashboardLayout.set(defaults);
    return defaults;
  }

  // -------------------------------------------------------------
  // CERTIFICATE POLYMORPHIC MAPPING MANAGEMENT
  // -------------------------------------------------------------

  mapCertificateToElement(templateId: string, targetType: CertificateTargetType, targetId: string, targetName?: string, achievementRule?: string): void {
    const template = this.getCertificateTemplateById(templateId);
    if (!template) return;

    if (template.status === 'archived') {
      this.showToast(`Cannot map archived certificate template "${template.name}". Restore or republish it first.`, 'error', 3500, 'Mapping Failed');
      return;
    }

    const existing = this.certificateMappings().find(m => m.templateId === templateId && m.targetType === targetType && m.targetId === targetId);
    if (existing) {
      this.showToast(`Certificate "${template.name}" is already mapped to this ${targetType}.`, 'info', 3000, 'Already Mapped');
      return;
    }

    const today = formatDateDDMMYYYY(new Date());
    const user = this.activeUser();
    const lmsName = this.activeLms()?.basicInfo?.lmsName || 'Main LMS Workspace';

    const newMapping: CertificateMapping = {
      mappingId: `cert-map-${Date.now()}`,
      templateId,
      templateName: template.name,
      targetType,
      targetId,
      targetName: targetName || `${targetType.toUpperCase()} #${targetId}`,
      lmsName,
      achievementRule: achievementRule || `Award upon ${targetType} completion`,
      mappedBy: user?.name || 'LMS Admin',
      mappedAt: today
    };

    this.certificateMappings.update(list => [newMapping, ...list]);

    // Recalculate certificate usageCount and mappedElementCount
    this.certificateTemplates.update(list => list.map(t =>
      t.id === templateId ? {
        ...t,
        usageCount: (t.usageCount || 0) + 1,
        mappedElementCount: ((t.mappedElementCount || t.usageCount || 0) + 1)
      } : t
    ));

    this.showToast(`Certificate "${template.name}" successfully mapped to ${targetName || targetType}.`, 'success', 3000, 'Certificate Mapped');
  }

  unmapCertificateFromElement(templateId: string, targetType: CertificateTargetType, targetId: string): void {
    const existing = this.certificateMappings().find(m => m.templateId === templateId && m.targetType === targetType && m.targetId === targetId);
    if (!existing) return;

    this.certificateMappings.update(list => list.filter(m => m.mappingId !== existing.mappingId));

    // Recalculate certificate usageCount and mappedElementCount
    this.certificateTemplates.update(list => list.map(t =>
      t.id === templateId ? {
        ...t,
        usageCount: Math.max(0, (t.usageCount || 1) - 1),
        mappedElementCount: Math.max(0, ((t.mappedElementCount || t.usageCount || 1) - 1))
      } : t
    ));

    this.showToast(`Unmapped certificate from ${existing.targetName || targetType}.`, 'info', 3000, 'Certificate Unmapped');
  }

  getCertificateMappingsForElement(targetType: CertificateTargetType, targetId: string): CertificateMapping[] {
    return this.certificateMappings().filter(m => m.targetType === targetType && m.targetId === targetId);
  }

  getElementsMappedToCertificate(templateId: string): CertificateMapping[] {
    return this.certificateMappings().filter(m => m.templateId === templateId);
  }

  // =========================================================================
  // COURSE TEMPLATES MANAGEMENT (BRD §4.6 - Course Template Manager)
  // =========================================================================
  courseTemplates = signal<CourseTemplate[]>(INITIAL_COURSE_TEMPLATES);

  // Dynamic Permission Capability Object based on BRD §4.6 & §0.1
  courseTemplatePermissions = computed<CourseTemplatePermissions>(() => {
    const role = this.activeRole();
    const isSysAdmin = role === 'system_admin' || (role as any) === 'super_admin';
    const isOrgAdmin = role === 'tenant_admin';
    const isLmsAdmin = role === 'lms_admin';
    const isCourseOwnerOrTrainer = role === 'instructor';

    return {
      canViewFeature: true,
      canCreateTemplate: isSysAdmin || isOrgAdmin || isLmsAdmin || isCourseOwnerOrTrainer,
      canEditTemplate: isSysAdmin || isOrgAdmin || isLmsAdmin || isCourseOwnerOrTrainer,
      canDeactivateTemplate: isSysAdmin || isOrgAdmin || isLmsAdmin,
      canManageVisibility: isSysAdmin || isOrgAdmin || isLmsAdmin,
      canUseTemplate: isSysAdmin || isOrgAdmin || isLmsAdmin || isCourseOwnerOrTrainer,
      canManageDashboardStudio: isSysAdmin || isOrgAdmin || isLmsAdmin
    };
  });

  // Scoped course templates (LMS by default, Org sharing future)
  scopedCourseTemplates = computed<CourseTemplate[]>(() => {
    const all = this.courseTemplates();
    const role = this.activeRole();
    const lmsId = this.activeLmsId();
    const tenantId = this.activeTenantId();
    const user = this.activeUser();

    if (role === 'system_admin' || (role as any) === 'super_admin') {
      return all;
    }

    return all.filter(t => {
      // Check org match
      if (t.organizationId && t.organizationId !== tenantId) {
        return false;
      }
      // Check LMS scope or org scope
      if (t.scope === 'lms' && t.lmsId && t.lmsId !== lmsId) {
        return false;
      }
      // Check restricted visibility
      if (t.visibility?.mode === 'restricted') {
        const isAllowed = t.createdById === user.id || 
          (t.visibility.allowedUserIds && t.visibility.allowedUserIds.includes(user.id)) ||
          role === 'lms_admin' || role === 'tenant_admin';
        if (!isAllowed) return false;
      }
      return true;
    });
  });

  // Summary stats for Course Templates Grid KPI row
  courseTemplateStats = computed<CourseTemplateSummaryStats>(() => {
    const templates = this.scopedCourseTemplates();
    const totalTemplates = templates.length;
    const activeTemplates = templates.filter(t => t.status === 'active').length;
    const inactiveTemplates = templates.filter(t => t.status === 'inactive').length;
    const draftTemplates = templates.filter(t => t.status === 'draft').length;
    const totalCoursesSpawned = templates.reduce((acc, t) => acc + (t.usedCount || 0), 0);

    return {
      totalTemplates,
      activeTemplates,
      inactiveTemplates,
      draftTemplates,
      totalCoursesSpawned
    };
  });

  getCourseTemplates(lmsId?: string): CourseTemplate[] {
    const targetLmsId = lmsId || this.activeLmsId();
    return this.courseTemplates().filter(t => !t.lmsId || t.lmsId === targetLmsId);
  }

  getCourseTemplateById(id: string): CourseTemplate | undefined {
    return this.courseTemplates().find(t => t.id === id);
  }

  // Path 2: Dedicated Template Builder Create (§4)
  createCourseTemplate(templateData: Partial<CourseTemplate>): CourseTemplate {
    const tenant = this.activeTenant();
    const lms = this.activeLms();
    const user = this.activeUser();

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    const numericRand = Math.floor(1000 + Math.random() * 9000);
    const newId = `CTMP-${tenant.numericId || '1972'}-${numericRand}`;
    const newCode = templateData.code?.trim() || `TMP-MOD-${numericRand}`;

    const defaultStructure: CourseTemplateStructure = {
      modules: templateData.structure?.modules && templateData.structure.modules.length > 0 
        ? deepCopyTemplateStructure(templateData.structure).modules 
        : [
            {
              moduleId: `m-01`,
              order: 1,
              title: 'Module 1: Foundational Framework & Core Principles',
              description: 'Introductory concepts and regulatory baseline.',
              contentSlots: [
                { slotId: 's-01', order: 1, title: 'Orientation & Overview Video', type: 'video', required: true, estimatedMinutes: 15 },
                { slotId: 's-02', order: 2, title: 'Foundational Knowledge Article', type: 'article', required: true, estimatedMinutes: 10 },
                { slotId: 's-03', order: 3, title: 'Knowledge Check Quiz', type: 'quiz', required: true, estimatedMinutes: 15 }
              ]
            }
          ],
      requiredComponents: templateData.structure?.requiredComponents || JSON.parse(JSON.stringify(DEFAULT_REQUIRED_COMPONENTS)),
      structuralDefaults: templateData.structure?.structuralDefaults || {
        passingScorePercent: 80,
        completionTracking: 'all_slots',
        sequentialUnlock: true,
        certificateEnabled: true,
        allowRetakes: true,
        maxRetakeAttempts: 3,
        pace: 'cohort_scheduled'
      }
    };

    const newTemplate: CourseTemplate = {
      id: newId,
      code: newCode,
      name: templateData.name?.trim() || 'Untitled Course Template',
      description: templateData.description?.trim() || '',
      categoryTags: templateData.categoryTags && templateData.categoryTags.length > 0 ? templateData.categoryTags : ['General'],
      scope: templateData.scope || 'lms',
      lmsId: templateData.lmsId || lms.id,
      lmsName: lms.basicInfo?.lmsName || 'Current LMS Workspace',
      organizationId: tenant.id,
      organizationName: tenant.name,
      version: 1,
      structure: defaultStructure,
      status: templateData.status || 'active',
      usedCount: 0,
      visibility: templateData.visibility || { mode: 'all_lms_instructors' },
      createdBy: user.name,
      createdById: user.id,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    this.courseTemplates.update(list => [newTemplate, ...list]);

    this.logAction(
      'Template Created',
      `Created course template "${newTemplate.name}" (${newTemplate.code})`,
      'success'
    );

    this.showToast('Template has been created.', 'success', 4500, 'Template Created', 'SUCCESS');
    return newTemplate;
  }

  // Path 1: Save Course Structure as Template (§3)
  saveCourseStructureAsTemplate(courseId: string, metadata: { name: string; code?: string; description?: string; categoryTags?: string[]; scope?: CourseTemplateScope }): { success: boolean; template?: CourseTemplate; error?: string } {
    const courseEntity = this.getCourseEntityById(courseId);
    const legacyCourse = this.courses().find(c => c.id === courseId);
    
    if (!courseEntity && !legacyCourse) {
      return { success: false, error: 'Course not found.' };
    }

    const tenant = this.activeTenant();
    const lms = this.activeLms();
    const user = this.activeUser();

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    const title = courseEntity?.title || legacyCourse?.title || 'Extracted Course';
    const category = courseEntity?.category || legacyCourse?.category || 'General';
    const numericRand = Math.floor(1000 + Math.random() * 9000);
    const newId = `CTMP-${tenant.numericId || '1972'}-${numericRand}`;
    const newCode = metadata.code?.trim() || `TMP-${category.slice(0, 3).toUpperCase()}-${numericRand}`;

    // Extract structural blueprint from CourseEntity or legacy Course
    let extractedModules: CourseTemplateModule[] = [];

    if (courseEntity) {
      extractedModules = courseEntity.structure.map((node, mIdx) => {
        const slots: CourseTemplateSlot[] = [];
        function collectSlots(n: CourseStructureNode) {
          if (n.content && n.content.length > 0) {
            for (const item of n.content) {
              let slotType: CourseSlotType = 'reading';
              if (item.family === 'learning') {
                if (item.learning?.subtype === 'video') slotType = 'video';
                else if (item.learning?.subtype === 'interactive') slotType = 'interactive_lab';
                else slotType = 'reading';
              } else if (item.family === 'assessment') {
                slotType = 'quiz';
              }

              slots.push({
                slotId: `s-${mIdx + 1}-${slots.length + 1}`,
                order: slots.length + 1,
                title: item.title,
                type: slotType,
                required: true,
                estimatedMinutes: item.learning?.durationMinutes || item.assessment?.durationMinutes || 15,
                description: `Standard slot extracted from "${title}"`
              });
            }
          }
          if (n.children && n.children.length > 0) {
            for (const child of n.children) {
              collectSlots(child);
            }
          }
        }
        collectSlots(node);

        return {
          moduleId: `m-${String(mIdx + 1).padStart(2, '0')}`,
          order: mIdx + 1,
          title: node.title,
          description: `Extracted from ${title}`,
          contentSlots: slots.length > 0 ? slots : [
            { slotId: `s-${mIdx + 1}-01`, order: 1, title: 'Instructional Lesson', type: 'video', required: true, estimatedMinutes: 15 }
          ]
        };
      });
    } else if (legacyCourse) {
      extractedModules = (legacyCourse.modules || []).map((m, mIdx) => ({
        moduleId: `m-${String(mIdx + 1).padStart(2, '0')}`,
        order: mIdx + 1,
        title: m.title || `Module ${mIdx + 1}`,
        description: `Structural blueprint extracted from ${legacyCourse.title}`,
        contentSlots: (m.lessons || []).map((l, lIdx) => ({
          slotId: `s-${String(mIdx + 1)}-${String(lIdx + 1)}`,
          order: lIdx + 1,
          title: l.title || `Lesson ${lIdx + 1}`,
          type: (l.type === 'interactive_lab' ? 'interactive_lab' : l.type === 'quiz' ? 'quiz' : l.type === 'video' ? 'video' : 'article') as CourseSlotType,
          required: true,
          estimatedMinutes: l.durationMinutes || 15,
          description: `Content placeholder extracted from lesson layout.`
        }))
      }));
    }

    if (extractedModules.length === 0) {
      extractedModules.push({
        moduleId: 'm-01',
        order: 1,
        title: 'Module 1: General Instruction',
        contentSlots: [
          { slotId: 's-01', order: 1, title: 'Introduction Video Slot', type: 'video', required: true, estimatedMinutes: 15 }
        ]
      });
    }

    const extractedStructure: CourseTemplateStructure = {
      modules: extractedModules,
      requiredComponents: JSON.parse(JSON.stringify(DEFAULT_REQUIRED_COMPONENTS)),
      structuralDefaults: {
        passingScorePercent: 80,
        completionTracking: 'all_slots',
        sequentialUnlock: true,
        certificateEnabled: true,
        allowRetakes: true,
        maxRetakeAttempts: 3,
        pace: 'cohort_scheduled'
      }
    };

    const newTemplate: CourseTemplate = {
      id: newId,
      code: newCode,
      name: metadata.name.trim(),
      description: metadata.description?.trim() || `Reusable course blueprint extracted from course "${title}".`,
      categoryTags: metadata.categoryTags && metadata.categoryTags.length > 0 ? metadata.categoryTags : [category, 'Extracted Blueprint'],
      scope: metadata.scope || 'lms',
      lmsId: lms.id,
      lmsName: lms.basicInfo?.lmsName || 'Current LMS Workspace',
      organizationId: tenant.id,
      organizationName: tenant.name,
      version: 1,
      structure: extractedStructure,
      status: 'active',
      sourceCourseId: courseId,
      sourceCourseName: title,
      usedCount: 0,
      visibility: { mode: 'all_lms_instructors' },
      createdBy: user.name,
      createdById: user.id,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    this.courseTemplates.update(list => [newTemplate, ...list]);

    this.logAction(
      'Course Saved as Template',
      `Saved structure of "${title}" as template "${newTemplate.name}"`,
      'success'
    );

    this.showToast('Template has been created and saved to blueprint catalog.', 'success', 4500, 'Template Created', 'SUCCESS');
    return { success: true, template: newTemplate };
  }

  // Update Template (THE RULE: Updating a template must NOT change existing courses created from it - §5.2)
  updateCourseTemplate(id: string, updates: Partial<CourseTemplate>): { success: boolean; template?: CourseTemplate; error?: string } {
    const existing = this.getCourseTemplateById(id);
    if (!existing) {
      return { success: false, error: 'Course template not found.' };
    }

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    let updatedTemplate: CourseTemplate = existing;

    this.courseTemplates.update(list => list.map(t => {
      if (t.id === id) {
        updatedTemplate = {
          ...t,
          ...updates,
          structure: updates.structure ? deepCopyTemplateStructure(updates.structure) : t.structure,
          version: t.version + 1,
          updatedAt: timestamp
        };
        return updatedTemplate;
      }
      return t;
    }));

    this.logAction(
      'Template Updated',
      `Updated course template "${updatedTemplate.name}" (Existing courses remain decoupled & untouched)`,
      'info'
    );

    this.showToast(`Template "${updatedTemplate.name}" has been updated.`, 'success', 4500, 'Template Updated', 'SUCCESS');
    return { success: true, template: updatedTemplate };
  }

  // Duplicate Course Template (§8.4)
  duplicateCourseTemplate(id: string): CourseTemplate {
    const original = this.getCourseTemplateById(id);
    const tenant = this.activeTenant();
    const lms = this.activeLms();
    const user = this.activeUser();

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    const numericRand = Math.floor(1000 + Math.random() * 9000);
    const newId = `CTMP-${tenant.numericId || '1972'}-${numericRand}`;

    const copy: CourseTemplate = {
      ...(original ? JSON.parse(JSON.stringify(original)) : {}),
      id: newId,
      code: `TMP-COPY-${numericRand}`,
      name: original ? `${original.name} (Copy)` : 'Course Template (Copy)',
      status: 'draft',
      version: 1,
      usedCount: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
      createdBy: user.name,
      createdById: user.id
    };

    this.courseTemplates.update(list => [copy, ...list]);

    this.logAction(
      'Template Duplicated',
      `Duplicated template "${original?.name || id}" as draft "${copy.name}"`,
      'info'
    );

    this.showToast(`Template duplicated as draft "${copy.name}".`, 'success', 4500, 'Template Duplicated', 'DRAFT');
    return copy;
  }

  // Deactivate Course Template (§8.4)
  deactivateCourseTemplate(id: string): { success: boolean; error?: string } {
    const template = this.getCourseTemplateById(id);
    if (!template) {
      return { success: false, error: 'Course template not found.' };
    }

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    this.courseTemplates.update(list => list.map(t => {
      if (t.id === id) {
        return {
          ...t,
          status: 'inactive',
          updatedAt: timestamp
        };
      }
      return t;
    }));

    this.logAction(
      'Template Deactivated',
      `Deactivated course template "${template.name}". Spawned courses remain unaffected.`,
      'warning'
    );

    this.showToast(`${template.name} has been deactivated`, 'error', 4500, 'Template Deactivated', 'INACTIVE');
    return { success: true };
  }

  // Reactivate Course Template (§8.4)
  reactivateCourseTemplate(id: string): { success: boolean; error?: string } {
    const template = this.getCourseTemplateById(id);
    if (!template) {
      return { success: false, error: 'Course template not found.' };
    }

    const today = new Date();
    const dateStr = formatDateDDMMYYYY(today);
    const timeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:${String(today.getSeconds()).padStart(2, '0')}`;
    const timestamp = `${dateStr} ${timeStr}`;

    this.courseTemplates.update(list => list.map(t => {
      if (t.id === id) {
        return {
          ...t,
          status: 'active',
          updatedAt: timestamp
        };
      }
      return t;
    }));

    this.logAction(
      'Template Reactivated',
      `Reactivated course template "${template.name}"`,
      'success'
    );

    this.showToast(`${template.name} has been reactivated`, 'success', 4500, 'Template Reactivated', 'ACTIVE');
    return { success: true };
  }

  // Delete Course Template (§8.4)
  deleteCourseTemplate(id: string): { success: boolean; error?: string } {
    const template = this.getCourseTemplateById(id);
    if (!template) {
      return { success: false, error: 'Course template not found.' };
    }

    this.courseTemplates.update(list => list.filter(t => t.id !== id));

    this.logAction(
      'Template Deleted',
      `Deleted course template "${template.name}"`,
      'warning'
    );

    this.showToast(`Template "${template.name}" has been deleted.`, 'warning', 4500, 'Template Deleted', 'DELETED');
    return { success: true };
  }

  // Manage Template Visibility (§7 & §8.4)
  updateTemplateVisibility(id: string, visibility: CourseTemplateVisibility): { success: boolean; error?: string } {
    const template = this.getCourseTemplateById(id);
    if (!template) {
      return { success: false, error: 'Course template not found.' };
    }

    this.courseTemplates.update(list => list.map(t => {
      if (t.id === id) {
        return {
          ...t,
          visibility
        };
      }
      return t;
    }));

    this.showToast(`Visibility settings updated for "${template.name}".`, 'info', 3500, 'Visibility Updated');
    return { success: true };
  }

  // Consumer Flow: Create Course From Template (Snapshot Deep Copy - §6)
  createCourseFromTemplate(
    templateId: string,
    courseMetadata: {
      title: string;
      subtitle?: string;
      description?: string;
      category: any;
      level: any;
      instructorName?: string;
      durationMinutes?: number;
      isMandatory?: boolean;
      coverImage?: string;
    }
  ): { success: boolean; course?: Course; error?: string } {
    const template = this.getCourseTemplateById(templateId);
    if (!template) {
      return { success: false, error: 'Template not found.' };
    }

    if (template.status !== 'active') {
      return { success: false, error: 'A course can only be created from an Active template.' };
    }

    const tenant = this.activeTenant();
    const user = this.activeUser();
    const now = new Date();
    const courseId = `course-from-tpl-${Date.now()}`;

    // Deep copy the blueprint structure into concrete course modules and lessons (§6.3)
    const clonedStructure = deepCopyTemplateStructure(template.structure);
    let calculatedTotalDuration = 0;

    const generatedModules = clonedStructure.modules.map((m, mIdx) => {
      let modDuration = 0;
      const generatedLessons = m.contentSlots.map((slot, sIdx) => {
        const slotDuration = slot.estimatedMinutes || 15;
        modDuration += slotDuration;

        let lessonType: any = 'article';
        if (slot.type === 'video') lessonType = 'video';
        else if (slot.type === 'quiz') lessonType = 'quiz';
        else if (slot.type === 'interactive_lab' || slot.type === 'simulation' || slot.type === 'scorm') lessonType = 'interactive_lab';

        return {
          id: `les-${courseId}-${mIdx + 1}-${sIdx + 1}`,
          title: slot.title,
          type: lessonType,
          durationMinutes: slotDuration,
          summary: slot.description || `Instructional content slot for "${slot.title}" created from blueprint layout.`,
          contentHtml: `<div class="p-6">
            <h3 class="text-xl font-bold mb-3">${slot.title}</h3>
            <p class="text-slate-600 dark:text-slate-300 mb-4">
              This instructional lesson was initialized from template blueprint <strong>${template.name}</strong>.
            </p>
            <div class="p-4 bg-primary/5 rounded-xl border border-primary/20 text-sm">
              <span class="font-semibold text-primary">Required Component:</span> ${slot.required ? 'Yes (Mandatory for completion)' : 'Optional Supplementary Material'}
            </div>
          </div>`,
          videoUrl: slot.type === 'video' ? 'https://www.w3schools.com/html/mov_bbb.mp4' : undefined
        };
      });

      calculatedTotalDuration += modDuration;

      return {
        id: `mod-${courseId}-${mIdx + 1}`,
        title: m.title,
        durationMinutes: modDuration,
        lessons: generatedLessons
      };
    });

    const newCourse: Course = {
      id: courseId,
      tenantId: tenant.id,
      title: courseMetadata.title.trim(),
      subtitle: courseMetadata.subtitle?.trim() || `Course blueprint generated from ${template.name}`,
      description: courseMetadata.description?.trim() || template.description || 'Instructional curriculum course created from standardized organizational blueprint.',
      coverImage: courseMetadata.coverImage || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
      category: courseMetadata.category || 'Compliance & Security',
      level: courseMetadata.level || 'Intermediate',
      durationMinutes: courseMetadata.durationMinutes || calculatedTotalDuration || 60,
      isMandatory: courseMetadata.isMandatory ?? false,
      instructorName: courseMetadata.instructorName?.trim() || user.name,
      instructorTitle: 'Course Owner & Certified Trainer',
      instructorAvatar: user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      rating: 5.0,
      reviewCount: 0,
      enrolledCount: 0,
      modules: generatedModules,
      certificateEnabled: template.structure.structuralDefaults?.certificateEnabled ?? true,
      status: 'Published',
      tags: [...(template.categoryTags || []), 'Template Blueprint'],
      createdAt: now.toISOString().split('T')[0],
      createdFromTemplateId: template.id,
      createdFromTemplateVersion: template.version,
      templateProvenanceName: template.name
    };

    // Add generated course to catalog
    this.courses.update(list => [newCourse, ...list]);

    // Increment template adoption count (§8.3)
    this.courseTemplates.update(list => list.map(t => {
      if (t.id === templateId) {
        return {
          ...t,
          usedCount: (t.usedCount || 0) + 1
        };
      }
      return t;
    }));

    this.logAction(
      'Course Created from Template',
      `Spawned new independent course "${newCourse.title}" from template "${template.name}" (Snapshot Decoupled)`,
      'success'
    );

    this.showToast(
      'A new course has been created from the template. Add your content to finish.',
      'success',
      5500,
      'Course Created',
      'SUCCESS'
    );

    return { success: true, course: newCourse };
  }

  // =========================================================================
  // COURSE MANAGEMENT DOMAIN OPERATIONS (BRD §4.4)
  // =========================================================================

  getCourseEntityById(id: string): CourseEntity | undefined {
    return this.courseEntities().find(c => c.courseId === id);
  }

  generateCourseCode(title: string, category: string): string {
    const catPrefix = category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'CRS');
    const titlePart = title
      .split(' ')
      .slice(0, 2)
      .map(w => w.slice(0, 3).toUpperCase())
      .join('-')
      .replace(/[^A-Z-]/g, '');
    const randNum = Math.floor(10 + Math.random() * 90);
    return `CRS-${catPrefix}-${titlePart || 'COR'}-${randNum}`;
  }

  // Shared Course Batches Store (C-13: reusable across courses)
  courseBatches = signal<import('../models/course.model').CourseBatch[]>([
    {
      id: 'crs-batch-cohort-a',
      name: 'FY26 Microfinance Induction — Cohort A',
      createdAt: '12/01/2026',
      members: [
        { userId: 'usr-brac-tanvir', name: 'Tanvir Hossain', email: 'tanvir.hossain@brac.net', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80', source: 'manual_tag' },
        { userId: 'usr-brac-nusrat', name: 'Nusrat Jahan', email: 'nusrat.jahan@brac.net', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', source: 'manual_tag' }
      ]
    },
    {
      id: 'crs-batch-field-ops',
      name: 'Regional Field Operations Supervisors',
      createdAt: '05/02/2026',
      members: [
        { userId: 'usr-brac-farhana', name: 'Farhana Ahmed', email: 'farhana.ahmed@brac.net', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80', source: 'manual_tag' },
        { userId: 'usr-brac-shakil', name: 'Shakil Anwar', email: 'shakil.anwar@brac.net', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80', source: 'bulk_upload' },
        { userId: 'usr-brac-sadia', name: 'Sadia Rahman', email: 'sadia.rahman@brac.net', avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80', source: 'bulk_upload' }
      ]
    }
  ]);

  upsertCourseBatch(batch: import('../models/course.model').CourseBatch): void {
    this.courseBatches.update(list => {
      const idx = list.findIndex(b => b.id === batch.id);
      if (idx >= 0) {
        const next = [...list];
        next[idx] = batch;
        return next;
      }
      return [batch, ...list];
    });
  }

  deleteCourseBatch(batchId: string): void {
    this.courseBatches.update(list => list.filter(b => b.id !== batchId));
  }

  addCourseEntity(courseData: Partial<CourseEntity>): CourseEntity {
    const activeTenant = this.activeTenant();
    const activeLms = this.activeLms();
    const user = this.activeUser();
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    const newId = `crs-${Date.now()}`;
    const code = courseData.code?.trim() || this.generateCourseCode(courseData.title || 'New Course', courseData.category || 'General');

    const newCourse: CourseEntity = {
      courseId: newId,
      code,
      title: courseData.title?.trim() || 'Untitled Course',
      description: courseData.description?.trim() || '',
      ownerId: courseData.ownerId || user.id,
      ownerName: courseData.ownerName || user.name,
      ownerEmail: courseData.ownerEmail || user.email,
      ownerAvatar: courseData.ownerAvatar || user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      category: courseData.category || 'Compliance & Security',
      tags: courseData.tags && courseData.tags.length > 0 ? courseData.tags : ['Curriculum'],
      difficulty: courseData.difficulty || 'Intermediate',
      durationMinutes: courseData.durationMinutes || 60,
      coverImage: courseData.coverImage ?? '',
      lmsId: activeLms?.id || 'LMS-1972-01',
      lmsName: activeLms?.basicInfo?.lmsName || activeTenant.name + ' Academy',
      tenantId: activeTenant.id,
      structureConfig: courseData.structureConfig || {
        layerCount: 3,
        layerLabels: ['Chapter', 'Topic', 'Lesson']
      },
      structure: courseData.structure || [],
      reviewsConfig: courseData.reviewsConfig || {
        contentReviewsEnabled: true,
        instructorReviewsEnabled: true,
        scale: '5-star-likert'
      },
      gradingPolicy: courseData.gradingPolicy || { sectionProgression: 'sequential' },
      passingRule: courseData.passingRule || { completeAllContent: true, passAssessment: false, combinator: 'AND' },
      courseInstructors: courseData.courseInstructors || [],
      courseAuthors: courseData.courseAuthors || [],
      userTagging: courseData.userTagging || { accessType: '', taggedUserIds: [], batchIds: [] },
      courseBatches: courseData.courseBatches || [],
      publishFrom: courseData.publishFrom || '',
      publishUntil: courseData.publishUntil || '',
      skills: courseData.skills || [],
      badgeTemplateId: courseData.badgeTemplateId || '',
      badgeTemplateName: courseData.badgeTemplateName || '',
      certificateTemplateId: courseData.certificateTemplateId || '',
      certificateTemplateName: courseData.certificateTemplateName || '',
      version: {
        versionNumber: 1,
        label: 'v1.0-draft',
        state: 'draft',
        lockedInPhasesCount: 0
      },
      versionHistory: [],
      status: 'draft',
      usedInPlansCount: 0,
      usedInPhasesCount: 0,
      createdFromTemplateId: courseData.createdFromTemplateId,
      createdFromTemplateName: courseData.createdFromTemplateName,
      createdBy: user.name,
      createdById: user.id,
      createdAt: formattedDate,
      updatedAt: formattedDate
    };

    this.courseEntities.update(list => [newCourse, ...list]);

    this.logAction(
      'Course Created',
      `New course "${newCourse.title}" created by ${user.name}`,
      'info'
    );

    this.showToast(`Course "${newCourse.title}" saved.`, 'success', 3500, 'Course Saved');
    return newCourse;
  }

  updateCourseEntity(courseId: string, updates: Partial<CourseEntity>, isStructuralEdit = false): CourseEntity {
    const existing = this.getCourseEntityById(courseId);
    if (!existing) {
      throw new Error(`Course with ID ${courseId} not found.`);
    }

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    // If published course undergoes structural change, spawn a new draft version (§Rule Engine #4)
    if (existing.status === 'published' && isStructuralEdit) {
      return this.createNewCourseVersion(courseId, 'Structural edit on published course created new draft version.');
    }

    const updated: CourseEntity = {
      ...existing,
      ...updates,
      updatedAt: formattedDate
    };

    this.courseEntities.update(list => list.map(c => c.courseId === courseId ? updated : c));

    this.logAction(
      'Course Updated',
      `Course "${updated.title}" (${updated.code}) details updated.`,
      'info'
    );

    this.showToast(`Course "${updated.title}" updated successfully.`, 'success', 3000, 'Course Saved');
    return updated;
  }

  publishCourseEntity(courseId: string): { success: boolean; errors?: string[] } {
    const course = this.getCourseEntityById(courseId);
    if (!course) {
      return { success: false, errors: ['Course not found.'] };
    }

    // Run Rule Engines 1, 2, 3 validation
    const validation = validateCourseEntity(course);
    if (!validation.publishable) {
      const errorList = [
        ...validation.missingMandatoryFields.map(f => `Missing required field: ${f}`),
        ...validation.warnings
      ];
      this.showToast(errorList[0] || 'Course failed validation gates.', 'error', 5000, 'Publish Blocked');
      return { success: false, errors: errorList };
    }

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const timestampStr = `${formattedDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const user = this.activeUser();

    const newVersionNumber = course.version.versionNumber || 1;
    const newVersionLabel = `v${newVersionNumber}.0`;

    const snapshot: CourseVersionSnapshot = {
      versionNumber: newVersionNumber,
      label: newVersionLabel,
      publishedAt: timestampStr,
      publishedBy: user.name,
      changeSummary: course.version.changeSummary || 'Published release.',
      structureConfig: JSON.parse(JSON.stringify(course.structureConfig)),
      structure: JSON.parse(JSON.stringify(course.structure)),
      lockedInPhases: []
    };

    const updated: CourseEntity = {
      ...course,
      status: 'published',
      version: {
        versionNumber: newVersionNumber,
        label: newVersionLabel,
        state: 'published-current',
        publishedAt: timestampStr,
        publishedBy: user.name,
        changeSummary: course.version.changeSummary || 'Published release.',
        lockedInPhasesCount: course.version.lockedInPhasesCount || 0,
        lockedPhaseNames: course.version.lockedPhaseNames || []
      },
      versionHistory: [snapshot, ...course.versionHistory],
      updatedAt: formattedDate
    };

    this.courseEntities.update(list => list.map(c => c.courseId === courseId ? updated : c));

    this.logAction(
      'Course Published',
      `Course "${updated.title}" published as version ${newVersionLabel} by ${user.name}`,
      'success'
    );

    this.showToast(`Course "${updated.title}" (${newVersionLabel}) is now live and published!`, 'success', 4500, 'Published Successfully');
    return { success: true };
  }

  createNewCourseVersion(courseId: string, changeSummary = 'New version draft'): CourseEntity {
    const course = this.getCourseEntityById(courseId);
    if (!course) {
      throw new Error(`Course ${courseId} not found.`);
    }

    const nextVerNum = (course.version.versionNumber || 1) + 1;
    const nextVerLabel = `v${nextVerNum}.0-draft`;
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    const updated: CourseEntity = {
      ...course,
      status: 'draft',
      version: {
        versionNumber: nextVerNum,
        label: nextVerLabel,
        state: 'draft',
        changeSummary,
        lockedInPhasesCount: 0,
        lockedPhaseNames: []
      },
      updatedAt: formattedDate
    };

    this.courseEntities.update(list => list.map(c => c.courseId === courseId ? updated : c));

    this.logAction(
      'Course Version Created',
      `Initialized new draft version ${nextVerLabel} for course "${course.title}". Running phases stay pinned to earlier version.`,
      'info'
    );

    this.showToast(`New draft version ${nextVerLabel} created for "${course.title}".`, 'info', 4000, 'New Version Initialized');
    return updated;
  }

  deactivateCourseEntity(courseId: string): void {
    const course = this.getCourseEntityById(courseId);
    if (!course) return;

    this.courseEntities.update(list => list.map(c => {
      if (c.courseId === courseId) {
        return {
          ...c,
          status: 'inactive'
        };
      }
      return c;
    }));

    this.logAction('Course Deactivated', `Course "${course.title}" was set to Inactive. Existing locked phase usages continue safely.`, 'warning');
    this.showToast(`Course "${course.title}" deactivated. Locked usages remain intact.`, 'warning', 4000, 'Course Deactivated');
  }

  reactivateCourseEntity(courseId: string): void {
    const course = this.getCourseEntityById(courseId);
    if (!course) return;

    this.courseEntities.update(list => list.map(c => {
      if (c.courseId === courseId) {
        return {
          ...c,
          status: 'published'
        };
      }
      return c;
    }));

    this.logAction('Course Reactivated', `Course "${course.title}" reactivated to Published status.`, 'success');
    this.showToast(`Course "${course.title}" is now reactivated and published.`, 'success', 3500, 'Course Reactivated');
  }

  duplicateCourseEntity(courseId: string): CourseEntity {
    const course = this.getCourseEntityById(courseId);
    if (!course) {
      throw new Error(`Course ${courseId} not found.`);
    }

    const user = this.activeUser();
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const duplicatedTitle = `${course.title} (Copy)`;
    const newCode = this.generateCourseCode(duplicatedTitle, course.category);

    const duplicated: CourseEntity = {
      ...JSON.parse(JSON.stringify(course)),
      courseId: `crs-${Date.now()}`,
      code: newCode,
      title: duplicatedTitle,
      status: 'draft',
      version: {
        versionNumber: 1,
        label: 'v1.0-draft',
        state: 'draft',
        lockedInPhasesCount: 0,
        lockedPhaseNames: []
      },
      versionHistory: [],
      usedInPlansCount: 0,
      usedInPhasesCount: 0,
      createdBy: user.name,
      createdById: user.id,
      createdAt: formattedDate,
      updatedAt: formattedDate
    };

    this.courseEntities.update(list => [duplicated, ...list]);

    this.logAction('Course Duplicated', `Duplicated "${course.title}" into new independent draft "${duplicated.title}"`, 'info');
    this.showToast(`Course duplicated into "${duplicated.title}".`, 'success', 3500, 'Course Duplicated');
    return duplicated;
  }

  /**
   * C-24: Resolves a full pre-filled CourseEntity for a CourseTemplate so clicking Edit
   * in Course Templates opens the exact same course creation stepper pre-populated.
   */
  resolveCourseEntityForTemplate(templateId: string): CourseEntity | undefined {
    const template = this.getCourseTemplateById(templateId);
    if (!template) return undefined;

    // 1. Prefer live linked CourseEntity if present
    if (template.sourceCourseId) {
      const linked = this.getCourseEntityById(template.sourceCourseId);
      if (linked) {
        return JSON.parse(JSON.stringify(linked));
      }
    }

    // 2. Prefer saved full CourseEntity snapshot on the template
    if (template.courseSnapshot) {
      return JSON.parse(JSON.stringify(template.courseSnapshot));
    }

    // 3. Hydrate a complete CourseEntity from legacy blueprint CourseTemplate fields
    const user = this.activeUser();
    const tenant = this.activeTenant();
    const lms = this.activeLms();
    const today = formatDateDDMMYYYY(new Date());
    const defaults = template.structure.structuralDefaults;
    let totalDuration = 0;

    const structureNodes: CourseStructureNode[] = (template.structure.modules || []).map((mod, mIdx) => {
      const contentItems: CourseContentItem[] = (mod.contentSlots || []).map((slot, sIdx) => {
        const mins = slot.estimatedMinutes || 15;
        totalDuration += mins;
        const isAssessment = slot.type === 'quiz' || slot.type === 'assignment';
        const learningSubtype: 'video' | 'reading' | 'audio' | 'document' | 'interactive' =
          slot.type === 'video' ? 'video' :
          slot.type === 'interactive_lab' || slot.type === 'simulation' || slot.type === 'scorm' ? 'interactive' :
          'reading';

        return {
          contentId: `cnt-${template.id}-${mIdx + 1}-${sIdx + 1}`,
          title: slot.title,
          family: isAssessment ? 'assessment' : 'learning',
          contentSource: 'repository',
          learning: isAssessment ? null : {
            subtype: learningSubtype,
            durationMinutes: mins,
            summary: slot.description || `Core learning material for ${slot.title}.`,
            mediaUrl: slot.type === 'video' ? 'https://www.w3schools.com/html/mov_bbb.mp4' : undefined,
            contentHtml: slot.type !== 'video' ? `<p>${slot.description || `Study guide and reference material for ${slot.title}.`}</p>` : undefined,
            downloadable: true
          },
          assessment: isAssessment ? {
            subtype: slot.type === 'assignment' ? 'assignment' : 'quiz',
            gradingMode: slot.type === 'assignment' ? 'manual' : 'auto',
            passingScorePercent: defaults?.passingScorePercent || 80,
            durationMinutes: mins,
            instructions: slot.description || `Complete the assessment for ${slot.title}.`,
            questions: slot.type === 'quiz' ? [
              {
                id: `q-${mIdx + 1}-${sIdx + 1}-1`,
                question: `Which practice best aligns with "${slot.title}"?`,
                options: [
                  'Following verified organizational standards and documented procedures',
                  'Skipping compliance validation steps to save time',
                  'Relying solely on informal verbal guidance',
                  'Deferring review until after program closure'
                ],
                correctAnswerIndex: 0,
                points: 100
              }
            ] : undefined
          } : null,
          authors: [],
          order: sIdx + 1
        };
      });

      return {
        nodeId: `node-${template.id}-${mIdx + 1}`,
        layer: 1,
        title: mod.title,
        description: mod.description,
        order: mIdx + 1,
        instructorTags: [],
        content: contentItems
      };
    });

    const hasAssessment = structureNodes.some(n => (n.content || []).some(c => c.family === 'assessment'));
    const hasManualAssessment = structureNodes.some(n => (n.content || []).some(c => c.family === 'assessment' && c.assessment?.gradingMode === 'manual'));

    return {
      courseId: template.sourceCourseId || `crs-tpl-${template.id}`,
      code: template.code,
      title: template.name,
      description: (template.description || `Standardized curriculum course derived from ${template.name}.`).slice(0, 500),
      ownerId: template.createdById || user.id,
      ownerName: template.createdBy || user.name,
      ownerEmail: user.email,
      ownerAvatar: user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
      category: template.categoryTags?.[0] || 'Compliance & Security',
      tags: template.categoryTags?.length ? [...template.categoryTags] : ['Template'],
      difficulty: 'Intermediate',
      durationMinutes: totalDuration || 60,
      coverImage: '',
      lmsId: template.lmsId || lms?.id || 'LMS-1972-01',
      lmsName: template.lmsName || lms?.basicInfo?.lmsName || `${tenant.name} Academy`,
      tenantId: template.organizationId || tenant.id,
      structureConfig: {
        layerCount: 1,
        layerLabels: ['Module']
      },
      structure: structureNodes,
      reviewsConfig: {
        contentReviewsEnabled: true,
        instructorReviewsEnabled: true,
        scale: '5-star-likert',
        allowComments: true
      },
      gradingPolicy: {
        sectionProgression: defaults?.sequentialUnlock === false ? 'free' : 'sequential'
      },
      passingRule: {
        completeAllContent: defaults?.completionTracking !== 'assessment_only' && defaults?.completionTracking !== 'final_assessment_only',
        passAssessment: hasAssessment,
        combinator: 'AND'
      },
      courseInstructors: hasManualAssessment ? [this.courseEntities()[0]?.courseInstructors?.[0] || {
        id: 'inst-tanvir',
        name: 'Tanvir Hossain',
        email: 'tanvir.hossain@brac.net',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
        title: 'Lead Program Instructor',
        department: 'Learning & Development',
        specialization: ['Field Operations', 'Microfinance Governance']
      }] : [],
      courseAuthors: [],
      userTagging: { accessType: 'open_to_all', taggedUserIds: [], batchIds: [] },
      courseBatches: [],
      publishFrom: template.createdAt ? template.createdAt.split(' ')[0] : today,
      publishUntil: '',
      skills: ['skl-001'],
      badgeTemplateId: '',
      badgeTemplateName: '',
      certificateTemplateId: '',
      certificateTemplateName: '',
      version: {
        versionNumber: template.version || 1,
        label: `v${template.version || 1}.0`,
        state: template.status === 'active' ? 'published-current' : 'draft',
        publishedAt: template.updatedAt || today,
        publishedBy: template.createdBy || user.name,
        changeSummary: 'Loaded from course template library.',
        lockedInPhasesCount: 0,
        lockedPhaseNames: []
      },
      versionHistory: [],
      status: template.status === 'active' ? 'published' : template.status === 'inactive' ? 'inactive' : 'draft',
      usedInPlansCount: 0,
      usedInPhasesCount: 0,
      createdFromTemplateId: template.id,
      createdFromTemplateName: template.name,
      createdBy: template.createdBy || user.name,
      createdById: template.createdById || user.id,
      createdAt: template.createdAt ? template.createdAt.split(' ')[0] : today,
      updatedAt: template.updatedAt ? template.updatedAt.split(' ')[0] : today
    };
  }

  /**
   * Helper to extract CourseTemplateModule[] from CourseStructureNode[] for template syncing
   */
  private extractTemplateModulesFromCourse(course: CourseEntity): CourseTemplateModule[] {
    const extracted: CourseTemplateModule[] = (course.structure || []).map((node, mIdx) => {
      const slots: CourseTemplateSlot[] = [];
      const collectSlots = (n: CourseStructureNode) => {
        if (n.content && n.content.length > 0) {
          for (const item of n.content) {
            let slotType: CourseSlotType = 'reading';
            if (item.family === 'learning') {
              if (item.learning?.subtype === 'video') slotType = 'video';
              else if (item.learning?.subtype === 'interactive') slotType = 'interactive_lab';
              else slotType = 'reading';
            } else if (item.family === 'assessment') {
              slotType = item.assessment?.subtype === 'assignment' ? 'assignment' : 'quiz';
            }
            slots.push({
              slotId: `s-${mIdx + 1}-${slots.length + 1}`,
              order: slots.length + 1,
              title: item.title,
              type: slotType,
              required: true,
              estimatedMinutes: item.learning?.durationMinutes || item.assessment?.durationMinutes || 15,
              description: item.learning?.summary || item.assessment?.instructions || `Extracted from "${course.title}"`
            });
          }
        }
        if (n.children && n.children.length > 0) {
          for (const child of n.children) {
            collectSlots(child);
          }
        }
      };
      collectSlots(node);

      return {
        moduleId: `m-${String(mIdx + 1).padStart(2, '0')}`,
        order: mIdx + 1,
        title: node.title || `Section ${mIdx + 1}`,
        description: node.description || `Extracted from ${course.title}`,
        contentSlots: slots.length > 0 ? slots : [
          { slotId: `s-${mIdx + 1}-01`, order: 1, title: 'Instructional Content', type: 'reading', required: true, estimatedMinutes: 15 }
        ]
      };
    });

    if (extracted.length === 0) {
      extracted.push({
        moduleId: 'm-01',
        order: 1,
        title: 'Section 1',
        contentSlots: [
          { slotId: 's-01', order: 1, title: 'Overview', type: 'reading', required: true, estimatedMinutes: 15 }
        ]
      });
    }
    return extracted;
  }

  /**
   * C-22 & C-24: Unified save operation for the final step of CourseCreateComponent.
   * - In create mode (C-22): saves & publishes the course entity AND saves it to Course Templates.
   * - In edit mode (C-24): creates a new version (bumping version number & snapshotting history)
   *   and updates both the CourseEntity and linked CourseTemplate safely.
   */
  saveCourseAndSyncTemplate(
    coursePayload: Partial<CourseEntity>,
    options: {
      existingCourseId?: string | null;
      existingTemplateId?: string | null;
      isEditMode?: boolean;
      changeSummary?: string;
    } = {}
  ): { success: boolean; course?: CourseEntity; template?: CourseTemplate; versionLabel?: string; errors?: string[] } {
    const now = new Date();
    const formattedDate = formatDateDDMMYYYY(now);
    const timestampStr = `${formattedDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const user = this.activeUser();
    const tenant = this.activeTenant();
    const lms = this.activeLms();

    let savedCourse: CourseEntity;

    const existingCourse = options.existingCourseId ? this.getCourseEntityById(options.existingCourseId) : undefined;

    if (options.isEditMode && existingCourse) {
      // C-24 (Open Item 2 recommendation): Create a new version while preserving previous history
      const prevVersionNum = existingCourse.version?.versionNumber || 1;
      const nextVersionNum = prevVersionNum + 1;
      const nextVersionLabel = `v${nextVersionNum}.0`;

      const previousSnapshot: CourseVersionSnapshot = {
        versionNumber: prevVersionNum,
        label: existingCourse.version?.label || `v${prevVersionNum}.0`,
        publishedAt: existingCourse.version?.publishedAt || existingCourse.updatedAt || formattedDate,
        publishedBy: existingCourse.version?.publishedBy || existingCourse.createdBy || user.name,
        changeSummary: existingCourse.version?.changeSummary || 'Previous version before edit.',
        structureConfig: JSON.parse(JSON.stringify(existingCourse.structureConfig)),
        structure: JSON.parse(JSON.stringify(existingCourse.structure)),
        lockedInPhases: existingCourse.versionHistory?.[0]?.lockedInPhases || []
      };

      const hasPrevInHistory = (existingCourse.versionHistory || []).some(v => v.versionNumber === prevVersionNum);

      savedCourse = {
        ...existingCourse,
        ...coursePayload,
        courseId: existingCourse.courseId,
        status: 'published',
        version: {
          versionNumber: nextVersionNum,
          label: nextVersionLabel,
          state: 'published-current',
          publishedAt: timestampStr,
          publishedBy: user.name,
          changeSummary: options.changeSummary || `Updated via course editor (${nextVersionLabel}).`,
          lockedInPhasesCount: existingCourse.version?.lockedInPhasesCount || 0,
          lockedPhaseNames: existingCourse.version?.lockedPhaseNames || []
        },
        versionHistory: hasPrevInHistory
          ? existingCourse.versionHistory
          : [previousSnapshot, ...(existingCourse.versionHistory || [])],
        updatedAt: formattedDate
      };

      this.courseEntities.update(list => list.map(c => c.courseId === savedCourse.courseId ? savedCourse : c));
    } else if (existingCourse) {
      // Updating an existing draft from create/resume mode -> publish v1.0
      const verNum = existingCourse.version?.versionNumber || 1;
      const verLabel = `v${verNum}.0`;
      const snapshot: CourseVersionSnapshot = {
        versionNumber: verNum,
        label: verLabel,
        publishedAt: timestampStr,
        publishedBy: user.name,
        changeSummary: options.changeSummary || 'Saved as course template.',
        structureConfig: JSON.parse(JSON.stringify(coursePayload.structureConfig || existingCourse.structureConfig)),
        structure: JSON.parse(JSON.stringify(coursePayload.structure || existingCourse.structure)),
        lockedInPhases: []
      };

      savedCourse = {
        ...existingCourse,
        ...coursePayload,
        status: 'published',
        version: {
          versionNumber: verNum,
          label: verLabel,
          state: 'published-current',
          publishedAt: timestampStr,
          publishedBy: user.name,
          changeSummary: options.changeSummary || 'Saved as course template.',
          lockedInPhasesCount: existingCourse.version?.lockedInPhasesCount || 0,
          lockedPhaseNames: existingCourse.version?.lockedPhaseNames || []
        },
        versionHistory: [snapshot, ...(existingCourse.versionHistory || [])],
        updatedAt: formattedDate
      };

      this.courseEntities.update(list => list.map(c => c.courseId === savedCourse.courseId ? savedCourse : c));
    } else {
      // Brand new course created via C-22 (or hydrated from a legacy template on first edit)
      const created = this.addCourseEntity(coursePayload);
      const verNum = options.isEditMode ? 2 : 1;
      const verLabel = `v${verNum}.0`;
      const snapshot: CourseVersionSnapshot = {
        versionNumber: verNum,
        label: verLabel,
        publishedAt: timestampStr,
        publishedBy: user.name,
        changeSummary: options.isEditMode ? `Edited template and saved ${verLabel}.` : 'Initial course template release.',
        structureConfig: JSON.parse(JSON.stringify(created.structureConfig)),
        structure: JSON.parse(JSON.stringify(created.structure)),
        lockedInPhases: []
      };

      savedCourse = {
        ...created,
        status: 'published',
        version: {
          versionNumber: verNum,
          label: verLabel,
          state: 'published-current',
          publishedAt: timestampStr,
          publishedBy: user.name,
          changeSummary: snapshot.changeSummary,
          lockedInPhasesCount: 0,
          lockedPhaseNames: []
        },
        versionHistory: [snapshot],
        updatedAt: formattedDate
      };

      this.courseEntities.update(list => list.map(c => c.courseId === savedCourse.courseId ? savedCourse : c));
    }

    // Sync or create linked CourseTemplate
    const extractedModules = this.extractTemplateModulesFromCourse(savedCourse);
    const existingTemplate =
      (options.existingTemplateId ? this.getCourseTemplateById(options.existingTemplateId) : undefined) ||
      this.courseTemplates().find(t => t.sourceCourseId === savedCourse.courseId);

    let savedTemplate: CourseTemplate;
    if (existingTemplate) {
      savedTemplate = {
        ...existingTemplate,
        name: savedCourse.title,
        description: savedCourse.description,
        categoryTags: savedCourse.tags?.length ? [...savedCourse.tags] : [savedCourse.category],
        version: (existingTemplate.version || 1) + 1,
        sourceCourseId: savedCourse.courseId,
        sourceCourseName: savedCourse.title,
        courseSnapshot: JSON.parse(JSON.stringify(savedCourse)),
        structure: {
          ...existingTemplate.structure,
          modules: extractedModules,
          structuralDefaults: {
            ...existingTemplate.structure.structuralDefaults,
            sequentialUnlock: savedCourse.gradingPolicy?.sectionProgression !== 'free',
            certificateEnabled: !!savedCourse.certificateTemplateId
          }
        },
        status: 'active',
        updatedAt: timestampStr
      };
      this.courseTemplates.update(list => list.map(t => t.id === savedTemplate.id ? savedTemplate : t));
    } else {
      const numericRand = Math.floor(1000 + Math.random() * 9000);
      savedTemplate = {
        id: `CTMP-${tenant.numericId || '1972'}-${numericRand}`,
        code: savedCourse.code || `TMP-${savedCourse.category.slice(0, 3).toUpperCase()}-${numericRand}`,
        name: savedCourse.title,
        description: savedCourse.description,
        categoryTags: savedCourse.tags?.length ? [...savedCourse.tags] : [savedCourse.category],
        scope: 'lms',
        lmsId: lms?.id || savedCourse.lmsId || 'LMS-1972-01',
        lmsName: lms?.basicInfo?.lmsName || savedCourse.lmsName || 'Current LMS Workspace',
        organizationId: tenant.id,
        organizationName: tenant.name,
        version: savedCourse.version.versionNumber || 1,
        structure: {
          modules: extractedModules,
          requiredComponents: JSON.parse(JSON.stringify(DEFAULT_REQUIRED_COMPONENTS)),
          structuralDefaults: {
            passingScorePercent: 80,
            completionTracking: savedCourse.passingRule?.passAssessment && !savedCourse.passingRule?.completeAllContent ? 'assessment_only' : 'all_slots',
            sequentialUnlock: savedCourse.gradingPolicy?.sectionProgression !== 'free',
            certificateEnabled: !!savedCourse.certificateTemplateId,
            allowRetakes: true,
            maxRetakeAttempts: 3,
            pace: 'self_paced'
          }
        },
        status: 'active',
        sourceCourseId: savedCourse.courseId,
        sourceCourseName: savedCourse.title,
        courseSnapshot: JSON.parse(JSON.stringify(savedCourse)),
        usedCount: 0,
        visibility: { mode: 'all_lms_instructors' },
        createdBy: user.name,
        createdById: user.id,
        createdAt: timestampStr,
        updatedAt: timestampStr
      };
      this.courseTemplates.update(list => [savedTemplate, ...list]);
    }

    const versionLabel = savedCourse.version.label;
    if (options.isEditMode) {
      this.logAction('Course Version Saved', `Saved changes to "${savedCourse.title}" as new version ${versionLabel}.`, 'success');
      this.showToast(`Changes saved to "${savedCourse.title}" (${versionLabel}).`, 'success', 4500, 'Changes Saved');
    } else {
      this.logAction('Course Saved as Template', `Saved "${savedCourse.title}" (${versionLabel}) to Course Catalog & Templates.`, 'success');
      this.showToast(`"${savedCourse.title}" has been saved as a course template.`, 'success', 4500, 'Course Saved');
    }

    return { success: true, course: savedCourse, template: savedTemplate, versionLabel };
  }

  // -------------------------------------------------------------
  // ENGAGEMENT MODULE: RATINGS, FEEDBACK FORMS & FORUMS
  // -------------------------------------------------------------

  ratings = signal<RatingSubmission[]>(INITIAL_RATINGS);
  feedbackForms = signal<FeedbackForm[]>(INITIAL_FEEDBACK_FORMS);
  feedbackResponses = signal<FeedbackResponse[]>(INITIAL_FEEDBACK_RESPONSES);
  discussionForums = signal<DiscussionForum[]>(INITIAL_DISCUSSION_FORUMS);
  contentRepoAssets = signal<ContentRepoAsset[]>(INITIAL_CONTENT_REPO_ASSETS);
  questionnaires = signal<Questionnaire[]>(INITIAL_QUESTIONNAIRES);
  testResponses = signal<TestResponse[]>(INITIAL_TEST_RESPONSES);
  privacyPolicy = signal<PrivacyPolicyConfig>(DEFAULT_PRIVACY_POLICY);
  transcripts = signal<TranscriptRecord[]>(INITIAL_TRANSCRIPTS);
  transcriptExportJobs = signal<TranscriptExportJob[]>([]);

  getRatingsForPlan(planId: string): RatingSubmission[] {
    return this.ratings().filter(r => r.planId === planId);
  }

  getRatingSummary(planId: string, level?: RatingLevel, entityId?: string): RatingSummary {
    let list = this.ratings().filter(r => r.planId === planId);
    if (level === 'phase' && entityId) {
      list = list.filter(r => r.phaseId === entityId);
    } else if (level === 'course' && entityId) {
      list = list.filter(r => r.courseId === entityId);
    }

    const totalCount = list.length;
    if (totalCount === 0) {
      return {
        level: level || 'plan',
        entityId: entityId || planId,
        entityName: 'Training Plan',
        averageValue: 0,
        totalCount: 0,
        scale: 'star5',
        dimensionAverages: { overall: 0, content: 0, instructor: 0 },
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        recentComments: []
      };
    }

    const sum = list.reduce((acc, curr) => acc + curr.value, 0);
    const averageValue = Number((sum / totalCount).toFixed(2));

    const overallList = list.filter(r => r.dimension === 'overall');
    const contentList = list.filter(r => r.dimension === 'content');
    const instructorList = list.filter(r => r.dimension === 'instructor');

    const dimensionAverages = {
      overall: overallList.length ? Number((overallList.reduce((a, b) => a + b.value, 0) / overallList.length).toFixed(1)) : averageValue,
      content: contentList.length ? Number((contentList.reduce((a, b) => a + b.value, 0) / contentList.length).toFixed(1)) : averageValue,
      instructor: instructorList.length ? Number((instructorList.reduce((a, b) => a + b.value, 0) / instructorList.length).toFixed(1)) : averageValue
    };

    const distribution: { [score: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    list.forEach(r => {
      const v = Math.round(r.value);
      distribution[v] = (distribution[v] || 0) + 1;
    });

    const recentComments = list
      .filter(r => !!r.comment)
      .map(r => ({
        userId: r.userId,
        userName: r.userName,
        userAvatar: r.userAvatar,
        value: r.value,
        comment: r.comment || '',
        dimension: r.dimension,
        submittedAt: r.submittedAt
      }))
      .slice(0, 10);

    return {
      level: level || 'plan',
      entityId: entityId || planId,
      entityName: 'Training Plan',
      averageValue,
      totalCount,
      scale: 'star5',
      dimensionAverages,
      distribution,
      recentComments
    };
  }

  submitRating(submission: Omit<RatingSubmission, 'id' | 'submittedAt'>): RatingSubmission {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}:${String(now.getMonth() + 1).padStart(2, '0')}:${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newSub: RatingSubmission = {
      ...submission,
      id: `rat-${Date.now()}`,
      submittedAt: formatted
    };

    this.ratings.update(list => [newSub, ...list]);
    this.logAction('Rating Submitted', `Rating (${submission.value}/5) submitted for ${submission.level}`, 'info');
    this.showToast('Your rating and feedback have been submitted successfully.', 'success', 3500, 'Rating Recorded');
    return newSub;
  }

  // --- Feedback Forms ---

  getFeedbackFormForPlan(planId: string): FeedbackForm | undefined {
    let form = this.feedbackForms().find(f => f.planId === planId);
    if (!form) {
      // Auto-initialize standard plan feedback form if none exists yet
      const plan = this.plans().find(p => p.id === planId);
      const planName = plan?.name || 'Training Plan';
      const createdDate = plan?.createdDate || '15/01/2026';

      const initialVer: FeedbackFormVersion = {
        versionId: `fb-ver-${planId}-v1`,
        feedbackFormId: `fb-form-${planId}`,
        versionLabel: 'v1',
        state: 'published-current',
        publishedAt: `${createdDate} 09:00:00`,
        publishedBy: 'Academic Coordinator',
        changeSummary: 'Baseline curriculum & delivery evaluation questionnaire',
        responseCount: 0,
        questions: [
          {
            questionId: 'q1',
            type: 'singleSelect',
            text: 'How relevant was this curriculum to your operational domain and job responsibilities?',
            required: true,
            order: 1,
            options: [
              { optionId: 'o1', text: 'Highly Relevant — applied immediately to field work' },
              { optionId: 'o2', text: 'Moderately Relevant — reinforced existing core concepts' },
              { optionId: 'o3', text: 'Slightly Relevant — needed more contextual case studies' },
              { optionId: 'o4', text: 'Not Relevant' }
            ]
          },
          {
            questionId: 'q2',
            type: 'multiSelect',
            text: 'Which instructional components delivered the highest practical learning impact?',
            required: true,
            order: 2,
            options: [
              { optionId: 'c1', text: 'Hands-on Simulation Labs & Interactive Tasks' },
              { optionId: 'c2', text: 'Instructor Video Lessons & Demonstrations' },
              { optionId: 'c3', text: 'Accredited Compliance Assessments & Quizzes' },
              { optionId: 'c4', text: 'Discussion Forum Collaboration & Q&A' }
            ]
          },
          {
            questionId: 'q3',
            type: 'text',
            text: 'What suggestions do you have for improving future iterations of this learning plan?',
            required: false,
            placeholder: 'Share your feedback, topic requests, or procedural observations...',
            order: 3
          }
        ]
      };

      form = {
        feedbackFormId: `fb-form-${planId}`,
        planId,
        planName,
        title: `${planName} - Feedback Questionnaire`,
        description: 'Comprehensive learner feedback instrument assessing curriculum quality, instructional delivery, and operational readiness.',
        enabled: true,
        currentVersionId: initialVer.versionId,
        associatedPhaseIds: plan?.phases?.map(p => p.id) || [],
        releaseTiming: 'after_plan_completion',
        anonymous: false,
        status: 'published',
        createdAt: createdDate,
        updatedAt: createdDate,
        versions: [initialVer]
      };

      this.feedbackForms.update(list => [form!, ...list]);
    }
    return form;
  }

  getFeedbackResponsesForPlan(planId: string, formId?: string, versionId?: string): FeedbackResponse[] {
    let list = this.feedbackResponses().filter(r => r.planId === planId);
    if (formId) {
      list = list.filter(r => r.feedbackFormId === formId);
    }
    if (versionId) {
      list = list.filter(r => r.feedbackFormVersionId === versionId);
    }
    return list;
  }

  saveOrUpdateFeedbackForm(updatedForm: FeedbackForm): void {
    this.feedbackForms.update(list => {
      const idx = list.findIndex(f => f.feedbackFormId === updatedForm.feedbackFormId);
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = updatedForm;
        return copy;
      }
      return [updatedForm, ...list];
    });
    this.showToast('Feedback form configuration saved successfully.', 'success', 3500, 'Form Updated');
  }

  forkNewFeedbackFormVersion(
    formId: string,
    questions: FeedbackQuestion[],
    changeSummary: string,
    publishImmediately = true
  ): FeedbackFormVersion {
    const form = this.feedbackForms().find(f => f.feedbackFormId === formId);
    if (!form) throw new Error('Feedback form not found');

    const nextVerNumber = form.versions.length + 1;
    const versionLabel = `v${nextVerNumber}`;
    const versionId = `fb-ver-${form.planId}-${versionLabel}-${Date.now()}`;
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}:${String(now.getMonth() + 1).padStart(2, '0')}:${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newVersion: FeedbackFormVersion = {
      versionId,
      feedbackFormId: formId,
      versionLabel,
      state: publishImmediately ? 'published-current' : 'draft',
      publishedAt: publishImmediately ? formatted : undefined,
      publishedBy: this.activeUser().name,
      changeSummary: changeSummary || `Version ${versionLabel} updates`,
      responseCount: 0,
      questions: JSON.parse(JSON.stringify(questions))
    };

    const updatedVersions = form.versions.map(v => {
      if (publishImmediately && v.state === 'published-current') {
        return { ...v, state: 'published-superseded' as const };
      }
      return v;
    });

    updatedVersions.push(newVersion);

    const updatedForm: FeedbackForm = {
      ...form,
      currentVersionId: publishImmediately ? versionId : form.currentVersionId,
      versions: updatedVersions,
      updatedAt: `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`
    };

    this.saveOrUpdateFeedbackForm(updatedForm);
    this.logAction('Feedback Form Version Forked', `Forked ${versionLabel} for form "${form.title}" with copy-on-edit protection.`, 'success');
    this.showToast(`New version ${versionLabel} created and published. Prior versions remain intact for historical responses.`, 'success', 4000, 'Version Forked');
    return newVersion;
  }

  submitFeedbackResponse(response: Omit<FeedbackResponse, 'responseId' | 'submittedAt'>): FeedbackResponse {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}:${String(now.getMonth() + 1).padStart(2, '0')}:${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newResp: FeedbackResponse = {
      ...response,
      responseId: `resp-${Date.now()}`,
      submittedAt: formatted
    };

    this.feedbackResponses.update(list => [newResp, ...list]);

    // Increment version response count
    this.feedbackForms.update(forms => forms.map(f => {
      if (f.feedbackFormId === response.feedbackFormId) {
        return {
          ...f,
          versions: f.versions.map(v => {
            if (v.versionId === response.feedbackFormVersionId) {
              return { ...v, responseCount: v.responseCount + 1 };
            }
            return v;
          })
        };
      }
      return f;
    }));

    this.logAction('Feedback Response Received', `Response recorded for form version ${response.versionLabel}`, 'info');
    this.showToast('Thank you for your feedback! Your submission has been securely recorded.', 'success', 3500, 'Feedback Submitted');
    return newResp;
  }

  // --- Discussion Forums ---

  getForumForPlan(planId: string): DiscussionForum {
    let forum = this.discussionForums().find(f => f.planId === planId);
    if (!forum) {
      // Auto initialize forum for this plan
      forum = {
        forumId: `forum-${planId}`,
        planId,
        enabled: true,
        topicCreationPermission: 'instructorsAndTrainees',
        moderationPermission: 'instructorsAndAdmins',
        visibilityScope: 'allUsers',
        selectedBatchIds: [],
        allowedPostFormats: {
          text: true,
          attachmentsFromContentRepository: true,
          directUpload: true,
          allowedTypes: ['video', 'audio', 'file'],
          maxAttachmentSizeMb: 50
        },
        topics: [
          {
            topicId: `top-${planId}-welcome`,
            forumId: `forum-${planId}`,
            planId,
            title: '👋 Welcome & Plan Cohort Orientation Discussion',
            description: 'Introduce yourself, connect with fellow participants, and ask questions regarding schedule milestones.',
            categoryTag: 'General Discussion',
            createdBy: this.activeUser().name,
            createdById: this.activeUser().id,
            createdByRole: 'instructor',
            createdByAvatar: this.activeUser().avatar,
            createdAt: '15/01/2026 09:00:00',
            postPermission: 'instructorsAndTrainees',
            locked: false,
            pinned: true,
            postCount: 1,
            lastActivityAt: '15/01/2026 09:00:00',
            posts: [
              {
                postId: `post-${planId}-welcome-1`,
                topicId: `top-${planId}-welcome`,
                authorId: this.activeUser().id,
                authorName: this.activeUser().name,
                authorEmail: this.activeUser().email,
                authorRole: 'instructor',
                authorAvatar: this.activeUser().avatar,
                text: 'Welcome to this learning plan discussion forum! Feel free to post questions, share insights, and discuss operational assignments with your peers.',
                attachments: [],
                createdAt: '15/01/2026 09:00:00',
                hidden: false,
                likesCount: 5,
                likedByCurrentUser: false
              }
            ]
          }
        ]
      };
      this.discussionForums.update(list => [forum!, ...list]);
    }
    return forum;
  }

  createForumTopic(
    planId: string,
    topicData: {
      title: string;
      description?: string;
      categoryTag?: string;
      postPermission: 'instructorsOnly' | 'instructorsAndTrainees';
      pinned?: boolean;
      locked?: boolean;
    },
    initialPostText: string,
    initialAttachments: ForumAttachment[] = []
  ): ForumTopic {
    const forum = this.getForumForPlan(planId);
    const user = this.activeUser();
    const userRole = user.role.includes('admin') ? 'admin' : (user.role === 'instructor' ? 'instructor' : 'trainee');

    // Topic creation permission check
    if (forum.topicCreationPermission === 'instructorsOnly' && userRole === 'trainee') {
      throw new Error("You don't have permission to create a topic here.");
    }

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}:${String(now.getMonth() + 1).padStart(2, '0')}:${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const topicId = `top-${Date.now()}`;
    const firstPostId = `post-${Date.now()}-1`;

    const initialPost: ForumPost = {
      postId: firstPostId,
      topicId,
      authorId: user.id,
      authorName: user.name,
      authorEmail: user.email,
      authorRole: userRole,
      authorAvatar: user.avatar,
      text: initialPostText,
      attachments: initialAttachments,
      createdAt: formatted,
      hidden: false,
      likesCount: 0,
      likedByCurrentUser: false
    };

    const newTopic: ForumTopic = {
      topicId,
      forumId: forum.forumId,
      planId,
      title: topicData.title,
      description: topicData.description,
      categoryTag: topicData.categoryTag || 'General',
      createdBy: user.name,
      createdById: user.id,
      createdByRole: userRole,
      createdByAvatar: user.avatar,
      createdAt: formatted,
      postPermission: topicData.postPermission,
      locked: topicData.locked ?? false,
      pinned: topicData.pinned ?? false,
      postCount: 1,
      lastActivityAt: formatted,
      posts: [initialPost]
    };

    this.discussionForums.update(forums => forums.map(f => {
      if (f.forumId === forum.forumId) {
        return {
          ...f,
          topics: [newTopic, ...f.topics]
        };
      }
      return f;
    }));

    this.logAction('Forum Topic Created', `Created topic "${newTopic.title}" in forum for plan ${planId}`, 'info');
    this.showToast(`Topic "${newTopic.title}" created successfully.`, 'success', 3500, 'Topic Published');
    return newTopic;
  }

  createForumPost(
    topicId: string,
    postText: string,
    attachments: ForumAttachment[] = [],
    parentPostId?: string | null
  ): ForumPost {
    const user = this.activeUser();
    const userRole = user.role.includes('admin') ? 'admin' : (user.role === 'instructor' ? 'instructor' : 'trainee');

    // Find topic
    let foundTopic: ForumTopic | null = null;
    let foundForumId: string | null = null;
    for (const f of this.discussionForums()) {
      const t = f.topics.find(top => top.topicId === topicId);
      if (t) {
        foundTopic = t;
        foundForumId = f.forumId;
        break;
      }
    }

    if (!foundTopic) throw new Error('Topic not found');
    if (foundTopic.locked) throw new Error('This topic is locked. New posts are not permitted.');
    if (foundTopic.postPermission === 'instructorsOnly' && userRole === 'trainee') {
      throw new Error('Only instructors are permitted to post in this topic.');
    }

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}:${String(now.getMonth() + 1).padStart(2, '0')}:${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newPost: ForumPost = {
      postId: `post-${Date.now()}`,
      topicId,
      parentPostId: parentPostId || null,
      authorId: user.id,
      authorName: user.name,
      authorEmail: user.email,
      authorRole: userRole,
      authorAvatar: user.avatar,
      text: postText,
      attachments,
      createdAt: formatted,
      hidden: false,
      likesCount: 0,
      likedByCurrentUser: false
    };

    this.discussionForums.update(forums => forums.map(f => {
      if (f.forumId === foundForumId) {
        return {
          ...f,
          topics: f.topics.map(t => {
            if (t.topicId === topicId) {
              return {
                ...t,
                postCount: t.postCount + 1,
                lastActivityAt: formatted,
                posts: [...t.posts, newPost]
              };
            }
            return t;
          })
        };
      }
      return f;
    }));

    this.logAction('Forum Post Created', `Replied to topic "${foundTopic.title}"`, 'info');
    this.showToast('Your message has been posted to the discussion thread.', 'success', 3000, 'Post Added');
    return newPost;
  }

  toggleTopicPin(topicId: string): void {
    this.discussionForums.update(forums => forums.map(f => ({
      ...f,
      topics: f.topics.map(t => t.topicId === topicId ? { ...t, pinned: !t.pinned } : t)
    })));
  }

  toggleTopicLock(topicId: string): void {
    this.discussionForums.update(forums => forums.map(f => ({
      ...f,
      topics: f.topics.map(t => t.topicId === topicId ? { ...t, locked: !t.locked } : t)
    })));
    this.showToast('Topic lock state toggled.', 'info', 2500, 'Topic Status Updated');
  }

  deleteOrHidePost(postId: string, permanentDelete = false): void {
    this.discussionForums.update(forums => forums.map(f => ({
      ...f,
      topics: f.topics.map(t => {
        if (t.posts.some(p => p.postId === postId)) {
          if (permanentDelete) {
            return {
              ...t,
              postCount: Math.max(0, t.postCount - 1),
              posts: t.posts.filter(p => p.postId !== postId)
            };
          } else {
            return {
              ...t,
              posts: t.posts.map(p => p.postId === postId ? { ...p, hidden: !p.hidden } : p)
            };
          }
        }
        return t;
      })
    })));
    this.showToast(permanentDelete ? 'Post permanently deleted.' : 'Post visibility updated.', 'info', 3000, 'Moderation Action');
  }

  togglePostLike(postId: string): void {
    this.discussionForums.update(forums => forums.map(f => ({
      ...f,
      topics: f.topics.map(t => ({
        ...t,
        posts: t.posts.map(p => {
          if (p.postId === postId) {
            const liked = !p.likedByCurrentUser;
            return {
              ...p,
              likedByCurrentUser: liked,
              likesCount: Math.max(0, (p.likesCount || 0) + (liked ? 1 : -1))
            };
          }
          return p;
        })
      }))
    })));
  }

  // -------------------------------------------------------------
  // PRE-TEST / POST-TEST QUESTIONNAIRE METHODS
  // -------------------------------------------------------------

  getQuestionnaires(): Questionnaire[] {
    return this.questionnaires();
  }

  getQuestionnaireById(id: string): Questionnaire | undefined {
    return this.questionnaires().find(q => (q.id || q.questionnaireId) === id);
  }

  saveQuestionnaire(questionnaire: Questionnaire): Questionnaire {
    const qId = questionnaire.id || questionnaire.questionnaireId;
    const existing = this.questionnaires().find(q => (q.id || q.questionnaireId) === qId);
    if (existing) {
      this.questionnaires.update(list => list.map(q => (q.id || q.questionnaireId) === qId ? questionnaire : q));
      this.showToast(`Questionnaire "${questionnaire.title}" saved.`, 'success', 3000, 'Questionnaire Updated');
    } else {
      this.questionnaires.update(list => [questionnaire, ...list]);
      this.showToast(`New questionnaire "${questionnaire.title}" created.`, 'success', 3000, 'Questionnaire Created');
    }
    return questionnaire;
  }

  publishQuestionnaireVersion(questionnaireId: string, versionId: string): void {
    this.questionnaires.update(list => list.map(q => {
      if ((q.id || q.questionnaireId) === questionnaireId) {
        return {
          ...q,
          versions: q.versions.map(v => ({
            ...v,
            state: v.versionId === versionId ? 'published-current' : 'archived'
          }))
        };
      }
      return q;
    }));
    this.showToast('Questionnaire version published and set as current.', 'success', 3000, 'Version Published');
  }

  forkQuestionnaireVersion(questionnaireId: string, changeSummary: string): QuestionnaireVersion | null {
    const q = this.getQuestionnaireById(questionnaireId);
    if (!q) return null;

    const currentPublished = q.versions.find(v => v.state === 'published-current') || q.versions[0];
    const nextVerNum = q.versions.length + 1;
    const nextLabel = `v${nextVerNum}`;
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newVersion: QuestionnaireVersion = {
      versionId: `qv-${questionnaireId}-v${nextVerNum}`,
      questionnaireId,
      versionLabel: nextLabel,
      state: 'draft',
      publishedAt: formatted,
      publishedBy: this.currentUser().name,
      changeSummary: changeSummary || `Draft iteration ${nextLabel} based on ${currentPublished?.versionLabel || 'v1'}`,
      responseCount: 0,
      questions: JSON.parse(JSON.stringify(currentPublished?.questions || []))
    };

    this.questionnaires.update(list => list.map(item => {
      if ((item.id || item.questionnaireId) === questionnaireId) {
        return {
          ...item,
          versions: [newVersion, ...item.versions]
        };
      }
      return item;
    }));

    this.showToast(`New draft version ${nextLabel} created for "${q.title}". Historical responses remain immutable.`, 'info', 4000, 'Copy-on-Edit Forked');
    return newVersion;
  }

  getTestResponses(filter?: { questionnaireId?: string; testType?: TestType; planId?: string }): TestResponse[] {
    let list = this.testResponses();
    if (filter?.questionnaireId) list = list.filter(r => r.questionnaireId === filter.questionnaireId);
    if (filter?.testType) list = list.filter(r => r.testType === filter.testType);
    if (filter?.planId) list = list.filter(r => r.planId === filter.planId);
    return list;
  }

  submitTestResponse(response: Omit<TestResponse, 'responseId' | 'submittedAt'>): TestResponse {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newResp: TestResponse = {
      ...response,
      responseId: `tresp-${Date.now()}`,
      submittedAt: formatted
    };

    this.testResponses.update(list => [newResp, ...list]);
    this.showToast(`${(response.testType === 'pre_test' || (response.testType as string) === 'preTest') ? 'Pre-Test' : 'Post-Test'} submitted successfully!`, 'success', 3500, 'Assessment Completed');
    return newResp;
  }

  updatePrivacyPolicy(policy: Partial<PrivacyPolicyConfig>): void {
    this.privacyPolicy.update(curr => ({ ...curr, ...policy }));
    this.showToast('Engagement privacy policy updated.', 'info', 2500, 'Privacy Policy Updated');
  }

  // -------------------------------------------------------------
  // TRANSCRIPTS MANAGEMENT ENGINE & LIFECYCLE
  // -------------------------------------------------------------

  getTranscripts(filter?: {
    level?: TranscriptLevel[];
    status?: TranscriptStatus[];
    releaseState?: TranscriptReleaseState[];
    planId?: string;
    phaseId?: string;
    searchTerm?: string;
  }): TranscriptRecord[] {
    let list = this.transcripts();

    if (filter) {
      if (filter.level && filter.level.length > 0) {
        list = list.filter(t => filter.level!.includes(t.level));
      }
      if (filter.status && filter.status.length > 0) {
        list = list.filter(t => filter.status!.includes(t.content.status));
      }
      if (filter.releaseState && filter.releaseState.length > 0) {
        list = list.filter(t => filter.releaseState!.includes(t.releaseState));
      }
      if (filter.planId) {
        list = list.filter(t => t.planId === filter.planId);
      }
      if (filter.phaseId) {
        list = list.filter(t => t.phaseId === filter.phaseId);
      }
      if (filter.searchTerm && filter.searchTerm.trim()) {
        const q = filter.searchTerm.toLowerCase().trim();
        list = list.filter(t =>
          t.traineeName.toLowerCase().includes(q) ||
          t.traineeEmail.toLowerCase().includes(q) ||
          t.content.traineeId.toLowerCase().includes(q) ||
          t.scopeName.toLowerCase().includes(q) ||
          t.planName.toLowerCase().includes(q) ||
          t.transcriptId.toLowerCase().includes(q) ||
          t.content.serialNumber.toLowerCase().includes(q)
        );
      }
    }

    return list;
  }

  getTraineeTranscripts(traineeId: string): TranscriptRecord[] {
    // Return released transcripts for this learner + pending placeholders
    return this.transcripts().filter(t => t.traineeId === traineeId);
  }

  getTranscriptById(transcriptId: string): TranscriptRecord | undefined {
    return this.transcripts().find(t => t.transcriptId === transcriptId);
  }

  releaseTranscript(transcriptId: string): void {
    const t = this.getTranscriptById(transcriptId);
    if (!t) return;

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.transcripts.update(list => list.map(item => {
      if (item.transcriptId === transcriptId) {
        return {
          ...item,
          releaseState: 'released',
          releasedAt: formatted,
          downloadEnabled: true,
          content: {
            ...item.content,
            releasedAt: formatted
          },
          updatedAt: formatted
        };
      }
      return item;
    }));

    this.logAction(
      'Transcript Released',
      `Manual release of ${t.level.toUpperCase()} transcript [${t.content.serialNumber}] for trainee ${t.traineeName}.`,
      'success'
    );
    this.showToast(`Transcript ${t.content.serialNumber} released to trainee.`, 'success', 3500, 'Transcript Released');
  }

  revokeTranscript(transcriptId: string, reason = 'Administrative audit revocation'): void {
    const t = this.getTranscriptById(transcriptId);
    if (!t) return;

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.transcripts.update(list => list.map(item => {
      if (item.transcriptId === transcriptId) {
        return {
          ...item,
          releaseState: 'revoked',
          revocationReason: reason,
          downloadEnabled: false,
          updatedAt: formatted
        };
      }
      return item;
    }));

    this.logAction(
      'Transcript Revoked',
      `Revoked transcript [${t.content.serialNumber}] for trainee ${t.traineeName}. Reason: ${reason}`,
      'danger'
    );
    this.showToast(`Transcript ${t.content.serialNumber} has been revoked.`, 'warning', 3500, 'Transcript Revoked');
  }

  reIssueTranscript(transcriptId: string, updatedScores?: Partial<TranscriptRecord['content']>): TranscriptRecord | null {
    const t = this.getTranscriptById(transcriptId);
    if (!t) return null;

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const formattedTime = `${formattedDate} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const nextVer = (t.version || 1) + 1;

    const updated: TranscriptRecord = {
      ...t,
      version: nextVer,
      content: {
        ...t.content,
        ...updatedScores,
        issuedDate: formattedDate,
        releasedAt: formattedTime
      },
      updatedAt: formattedTime
    };

    this.transcripts.update(list => list.map(item => item.transcriptId === transcriptId ? updated : item));

    this.logAction(
      'Transcript Re-issued',
      `Re-issued version v${nextVer} of transcript [${t.content.serialNumber}] after score adjustment.`,
      'info'
    );
    this.showToast(`Transcript re-issued as version v${nextVer}.`, 'info', 3500, 'Transcript Re-issued');
    return updated;
  }

  createBulkExportJob(
    filter: any,
    selectedIds: string[],
    format: 'pdfZip' | 'csv' | 'both',
    includeUnreleased: boolean
  ): TranscriptExportJob {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    let targetTranscripts: TranscriptRecord[] = [];
    if (selectedIds && selectedIds.length > 0) {
      targetTranscripts = this.transcripts().filter(t => selectedIds.includes(t.transcriptId));
    } else {
      targetTranscripts = this.getTranscripts(filter);
    }

    if (!includeUnreleased) {
      targetTranscripts = targetTranscripts.filter(t => t.releaseState === 'released');
    }

    const job: TranscriptExportJob = {
      jobId: `EXP-JOB-${Date.now()}`,
      requestedBy: this.currentUser().name,
      requesterRole: this.activeRole(),
      filter,
      selectedTranscriptIds: targetTranscripts.map(t => t.transcriptId),
      format,
      includeUnreleased,
      status: 'ready',
      totalRecords: targetTranscripts.length,
      progressPercent: 100,
      resultUrl: `#export-${Date.now()}`,
      requestedAt: formatted,
      completedAt: formatted
    };

    this.transcriptExportJobs.update(jobs => [job, ...jobs]);

    // If CSV or both, automatically generate and trigger the CSV summary download!
    if (format === 'csv' || format === 'both') {
      const csvData = this.generateTranscriptCsv(targetTranscripts);
      this.downloadCsv(csvData, `OneLMS_Transcripts_Export_${Date.now()}.csv`);
    }

    this.logAction(
      'Transcripts Bulk Export',
      `Exported ${targetTranscripts.length} transcripts in ${format} format.`,
      'info'
    );
    this.showToast(`Export of ${targetTranscripts.length} transcripts is ready.`, 'success', 4000, 'Export Completed');

    return job;
  }

  generateTranscriptCsv(transcriptsToExport: TranscriptRecord[]): string {
    const headers = [
      'Transcript ID',
      'Serial Number',
      'Trainee Name',
      'Trainee ID',
      'Trainee Email',
      'Level',
      'Scope Name',
      'Plan Name',
      'Score / Result',
      'Percentage',
      'CGPA',
      'Status',
      'Release State',
      'Completion Date',
      'Issued Date',
      'Verification Code',
      'Plan Closed Gate',
      'Download Enabled',
      'Version'
    ];

    const rows = transcriptsToExport.map(t => [
      `"${t.transcriptId}"`,
      `"${t.content.serialNumber}"`,
      `"${t.traineeName}"`,
      `"${t.content.traineeId}"`,
      `"${t.traineeEmail}"`,
      `"${t.level.toUpperCase()}"`,
      `"${t.scopeName.replace(/"/g, '""')}"`,
      `"${t.planName.replace(/"/g, '""')}"`,
      `"${t.content.result}"`,
      `"${t.content.percentage ?? ''}"`,
      `"${t.content.cgpa ?? ''}"`,
      `"${t.content.status.toUpperCase()}"`,
      `"${t.releaseState.toUpperCase()}"`,
      `"${t.content.completionDate}"`,
      `"${t.content.issuedDate}"`,
      `"${t.content.verificationCode}"`,
      `"${t.planClosed ? 'YES' : 'NO'}"`,
      `"${t.downloadEnabled ? 'YES' : 'NO'}"`,
      `"v${t.version}"`
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }

  downloadCsv(csvContent: string, filename: string): void {
    if (typeof window === 'undefined') return;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // -------------------------------------------------------------
  // TRANSCRIPT DRAG-AND-DROP TEMPLATE STUDIO & REGISTRY
  // -------------------------------------------------------------

  getTranscriptTemplates(): TranscriptTemplate[] {
    return this.transcriptTemplates();
  }

  getTranscriptTemplateById(id: string): TranscriptTemplate | undefined {
    return this.transcriptTemplates().find(t => t.id === id);
  }

  saveTranscriptTemplate(template: TranscriptTemplate): TranscriptTemplate {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const user = this.activeUser();

    const existing = this.transcriptTemplates().find(t => t.id === template.id);

    if (existing) {
      const updated: TranscriptTemplate = {
        ...template,
        updatedAt: formatted
      };

      this.transcriptTemplates.update(list => list.map(t => t.id === template.id ? updated : t));
      this.showToast(`Transcript template "${updated.name}" successfully updated.`, 'success', 3500, 'Template Updated');
      this.logAction('Transcript Template Saved', `Updated template ${updated.name} (ID: ${updated.id})`, 'info');
      return updated;
    } else {
      const newTemplate: TranscriptTemplate = {
        ...template,
        id: template.id || `tpl-transcript-${Date.now()}`,
        createdBy: user.name,
        createdAt: formatted,
        updatedAt: formatted,
        usageCount: 0
      };

      this.transcriptTemplates.update(list => [newTemplate, ...list]);
      this.showToast(`New transcript template "${newTemplate.name}" created.`, 'success', 3500, 'Template Created');
      this.logAction('Transcript Template Created', `Created drag-and-drop template ${newTemplate.name}`, 'success');
      return newTemplate;
    }
  }

  deleteTranscriptTemplate(id: string): boolean {
    const target = this.transcriptTemplates().find(t => t.id === id);
    if (!target) return false;

    if (target.isDefault) {
      this.showToast('Cannot delete the default active transcript template.', 'error', 3500, 'Action Blocked');
      return false;
    }

    this.transcriptTemplates.update(list => list.filter(t => t.id !== id));
    this.showToast(`Transcript template "${target.name}" removed.`, 'info', 3000, 'Template Deleted');
    this.logAction('Transcript Template Deleted', `Deleted template ${target.name} (ID: ${id})`, 'warning');
    return true;
  }

  duplicateTranscriptTemplate(id: string): TranscriptTemplate | null {
    const target = this.transcriptTemplates().find(t => t.id === id);
    if (!target) return null;

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const user = this.activeUser();

    const clone: TranscriptTemplate = {
      ...JSON.parse(JSON.stringify(target)),
      id: `tpl-transcript-${Date.now()}`,
      name: `${target.name} (Copy)`,
      isDefault: false,
      createdBy: user.name,
      createdAt: formatted,
      updatedAt: formatted,
      usageCount: 0
    };

    this.transcriptTemplates.update(list => [clone, ...list]);
    this.showToast(`Duplicated template "${target.name}" as a new draft.`, 'success', 3500, 'Template Duplicated');
    return clone;
  }

  setDefaultTranscriptTemplate(id: string): void {
    this.transcriptTemplates.update(list => list.map(t => ({
      ...t,
      isDefault: t.id === id
    })));
    this.activeTranscriptTemplateId.set(id);
    this.showToast('Default transcript template updated.', 'success', 3000, 'Default Set');
  }

  // --------------------------------------------------------------------------
  // SKILL MAPPING MODULE METHODS (BRD §4.10)
  // --------------------------------------------------------------------------

  saveSkill(skillData: Partial<Skill>): Skill {
    const today = new Date().toLocaleDateString('en-GB'); // DD/MM/YYYY
    const user = this.activeUser();
    const cluster = this.skillClusters().find(c => c.clusterId === skillData.clusterId);

    if (skillData.skillId) {
      // Edit existing skill
      let updatedSkill: Skill | undefined;
      let changedFields: string[] = [];
      let previousMapCount = 0;

      this.skills.update(list => list.map(s => {
        if (s.skillId === skillData.skillId) {
          if (s.name !== skillData.name) changedFields.push('name');
          if (s.description !== skillData.description) changedFields.push('description');
          if (s.category !== skillData.category) changedFields.push('category');
          if (s.clusterId !== skillData.clusterId) changedFields.push('cluster');

          previousMapCount = s.mappedElementCount;
          updatedSkill = {
            ...s,
            ...skillData,
            clusterName: cluster?.name || skillData.clusterName || undefined,
            updatedAt: today
          } as Skill;
          return updatedSkill;
        }
        return s;
      }));

      // Log propagation event (§6.5)
      if (updatedSkill && changedFields.length > 0) {
        const logEntry: SkillChangeLog = {
          logId: `log-${Date.now()}`,
          skillId: updatedSkill.skillId,
          skillName: updatedSkill.name,
          changedBy: user.name || 'LMS Admin',
          changedAt: `${today} ${new Date().toLocaleTimeString('en-GB')}`,
          changedFields,
          propagatedTargetCount: previousMapCount,
          summary: `Updated skill fields (${changedFields.join(', ')}). Propagated automatically to ${previousMapCount} mapped elements.`
        };
        this.skillChangeLogs.update(logs => [logEntry, ...logs]);
      }

      this.showToast(`Skill "${skillData.name}" has been saved successfully. Changes propagated to all mapped learning elements.`, 'success', 3500, 'Skill Updated');
      return updatedSkill!;
    } else {
      // Create new skill - guard uniqueness
      const trimmedName = (skillData.name || '').trim();
      const existing = this.skills().find(s => s.name.trim().toLowerCase() === trimmedName.toLowerCase());
      if (existing) {
        this.showToast('Skill name must be unique.', 'error', 4000, 'Duplicate Skill Name');
        return existing;
      }

      const newId = `skl-${Date.now()}`;
      const codeIndex = String(this.skills().length + 1).padStart(4, '0');
      const newSkill: Skill = {
        skillId: newId,
        skillCode: skillData.skillCode || `SKL-${codeIndex}`,
        name: trimmedName || 'New Skill',
        description: skillData.description || '',
        category: skillData.category || 'Technical',
        clusterId: skillData.clusterId,
        clusterName: cluster?.name,
        levels: skillData.levels || ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
        status: skillData.status || 'active',
        mappedElementCount: 0,
        learnersAcquiredCount: 0,
        createdBy: user.name || 'LMS Admin',
        createdAt: today,
        updatedAt: today
      };

      this.skills.update(list => [newSkill, ...list]);

      // If cluster assigned, update cluster skill count
      if (skillData.clusterId) {
        this.skillClusters.update(clusters => clusters.map(c => 
          c.clusterId === skillData.clusterId ? { ...c, skillCount: (c.skillCount || 0) + 1 } : c
        ));
      }

      this.showToast(`Skill "${newSkill.name}" has been saved successfully.`, 'success', 3500, 'Skill Created');
      return newSkill;
    }
  }

  deactivateSkill(skillId: string): boolean {
    const target = this.skills().find(s => s.skillId === skillId);
    if (!target) return false;

    this.skills.update(list => list.map(s => 
      s.skillId === skillId ? { ...s, status: 'inactive', updatedAt: new Date().toLocaleDateString('en-GB') } : s
    ));

    this.showToast(`${target.name} has been deactivated. It cannot be newly mapped to elements.`, 'warning', 3500, 'Skill Deactivated');
    return true;
  }

  reactivateSkill(skillId: string): boolean {
    const target = this.skills().find(s => s.skillId === skillId);
    if (!target) return false;

    this.skills.update(list => list.map(s => 
      s.skillId === skillId ? { ...s, status: 'active', updatedAt: new Date().toLocaleDateString('en-GB') } : s
    ));

    this.showToast(`${target.name} has been reactivated.`, 'success', 3500, 'Skill Reactivated');
    return true;
  }

  deleteSkill(skillId: string): { success: boolean; error?: string } {
    const target = this.skills().find(s => s.skillId === skillId);
    if (!target) return { success: false, error: 'Skill not found' };

    // Check if skill is mapped (§9.2)
    const mappings = this.skillMappings().filter(m => m.skillId === skillId);
    if (mappings.length > 0) {
      const errorMsg = `This skill is mapped to ${mappings.length} element(s) and cannot be deleted. Unmap or deactivate it first.`;
      this.showToast(errorMsg, 'error', 4500, 'Deletion Blocked');
      return { success: false, error: errorMsg };
    }

    this.skills.update(list => list.filter(s => s.skillId !== skillId));

    // Update cluster count if mapped to a cluster
    if (target.clusterId) {
      this.skillClusters.update(clusters => clusters.map(c => 
        c.clusterId === target.clusterId ? { ...c, skillCount: Math.max(0, (c.skillCount || 1) - 1) } : c
      ));
    }

    this.showToast(`${target.name} has been deleted.`, 'info', 3000, 'Skill Deleted');
    return { success: true };
  }

  saveCluster(clusterData: Partial<SkillCluster>): SkillCluster {
    const today = new Date().toLocaleDateString('en-GB');
    const user = this.activeUser();

    if (clusterData.clusterId) {
      let updated: SkillCluster | undefined;
      this.skillClusters.update(list => list.map(c => {
        if (c.clusterId === clusterData.clusterId) {
          updated = { ...c, ...clusterData, updatedAt: today } as SkillCluster;
          return updated;
        }
        return c;
      }));
      this.showToast(`Cluster "${clusterData.name}" saved.`, 'success', 3000, 'Cluster Updated');
      return updated!;
    } else {
      const codeIdx = String(this.skillClusters().length + 1).padStart(2, '0');
      const newCluster: SkillCluster = {
        clusterId: `cls-${Date.now()}`,
        clusterCode: clusterData.clusterCode || `CLS-COMP-${codeIdx}`,
        name: clusterData.name || 'New Competency Cluster',
        description: clusterData.description || '',
        status: clusterData.status || 'active',
        skillCount: 0,
        createdBy: user.name || 'LMS Admin',
        createdAt: today,
        updatedAt: today
      };
      this.skillClusters.update(list => [newCluster, ...list]);
      this.showToast(`Cluster "${newCluster.name}" created successfully.`, 'success', 3000, 'Cluster Created');
      return newCluster;
    }
  }

  deleteCluster(clusterId: string): void {
    const target = this.skillClusters().find(c => c.clusterId === clusterId);
    if (!target) return;

    // Detach skills to uncategorized (§5.1)
    const affectedSkills = this.skills().filter(s => s.clusterId === clusterId);
    this.skills.update(list => list.map(s => 
      s.clusterId === clusterId ? { ...s, clusterId: undefined, clusterName: undefined } : s
    ));

    this.skillClusters.update(list => list.filter(c => c.clusterId !== clusterId));

    if (affectedSkills.length > 0) {
      this.showToast(`This cluster contained ${affectedSkills.length} skill(s). Deleting it left them uncategorized.`, 'warning', 4500, 'Cluster Deleted');
    } else {
      this.showToast(`Cluster "${target.name}" deleted.`, 'info', 3000, 'Cluster Deleted');
    }
  }

  mapSkillToElement(skillId: string, targetType: SkillTargetType, targetId: string, targetName?: string, achievementRule?: string): void {
    const skill = this.skills().find(s => s.skillId === skillId);
    if (!skill) return;

    if (skill.status === 'inactive') {
      this.showToast(`Cannot map inactive skill "${skill.name}". Reactivate it first.`, 'error', 3500, 'Mapping Failed');
      return;
    }

    const existing = this.skillMappings().find(m => m.skillId === skillId && m.targetType === targetType && m.targetId === targetId);
    if (existing) {
      this.showToast(`Skill "${skill.name}" is already mapped to this ${targetType}.`, 'info', 3000, 'Already Mapped');
      return;
    }

    const today = new Date().toLocaleDateString('en-GB');
    const user = this.activeUser();

    const newMapping: SkillMapping = {
      mappingId: `map-${Date.now()}`,
      skillId,
      skillName: skill.name,
      targetType,
      targetId,
      targetName: targetName || `${targetType.toUpperCase()} #${targetId}`,
      achievementRule: achievementRule || `Complete ${targetType} requirements`,
      mappedBy: user.name || 'LMS Admin',
      mappedAt: today
    };

    this.skillMappings.update(list => [newMapping, ...list]);

    // Recalculate skill mappedElementCount
    this.skills.update(list => list.map(s => 
      s.skillId === skillId ? { ...s, mappedElementCount: s.mappedElementCount + 1 } : s
    ));

    this.showToast(`Skill "${skill.name}" successfully mapped to ${targetName || targetType}.`, 'success', 3000, 'Skill Mapped');
  }

  unmapSkillFromElement(skillId: string, targetType: SkillTargetType, targetId: string): void {
    const existing = this.skillMappings().find(m => m.skillId === skillId && m.targetType === targetType && m.targetId === targetId);
    if (!existing) return;

    this.skillMappings.update(list => list.filter(m => m.mappingId !== existing.mappingId));

    // Recalculate skill mappedElementCount
    this.skills.update(list => list.map(s => 
      s.skillId === skillId ? { ...s, mappedElementCount: Math.max(0, s.mappedElementCount - 1) } : s
    ));

    this.showToast(`Unmapped skill from ${existing.targetName || targetType}.`, 'info', 3000, 'Skill Unmapped');
  }

  getSkillMappingsForElement(targetType: SkillTargetType, targetId: string): SkillMapping[] {
    return this.skillMappings().filter(m => m.targetType === targetType && m.targetId === targetId);
  }

  getElementsMappedToSkill(skillId: string): SkillMapping[] {
    return this.skillMappings().filter(m => m.skillId === skillId);
  }

  // -------------------------------------------------------------
  // SIGNATORY MANAGEMENT REPOSITORY & PROPAGATION ENGINE (§4.8.1)
  // -------------------------------------------------------------

  signatories = signal<Signatory[]>(INITIAL_SIGNATORIES);
  signatoryLinks = signal<SignatoryTemplateLink[]>(INITIAL_SIGNATORY_LINKS);
  signatoryChangeLogs = signal<SignatoryChangeLog[]>(INITIAL_SIGNATORY_CHANGE_LOGS);

  createSignatory(data: { name: string; designation: string; department?: string; signatureImage: any; status?: SignatoryStatus; sharing?: any }): Signatory {
    const user = this.activeUser();
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newSignatory: Signatory = {
      signatoryId: `SIG-${Date.now().toString().slice(-5)}`,
      name: data.name,
      designation: data.designation,
      department: data.department || '',
      signatureImage: data.signatureImage,
      status: data.status || 'active',
      sharing: data.sharing || { level: 'lms', lmsName: 'Global Corporate LMS' },
      linkedTemplateCount: 0,
      createdBy: user?.name || 'LMS Admin',
      createdAt: formattedDate,
      updatedAt: formattedDate
    };

    this.signatories.update(list => [newSignatory, ...list]);

    // Log action & change log
    const changeLog: SignatoryChangeLog = {
      id: `LOG-${Date.now()}`,
      signatoryId: newSignatory.signatoryId,
      signatoryName: newSignatory.name,
      changedBy: user?.name || 'LMS Admin',
      changedAt: formattedDate,
      changedFields: ['created'],
      propagatedTemplateIds: [],
      propagatedTemplateCount: 0,
      actionSummary: `Signatory profile "${newSignatory.name}" created.`
    };
    this.signatoryChangeLogs.update(logs => [changeLog, ...logs]);

    this.showToast('Signatory has been saved successfully.', 'success', 3500, 'Signatory Created');
    return newSignatory;
  }

  updateSignatory(signatoryId: string, updates: Partial<Signatory>): Signatory | null {
    const existing = this.signatories().find(s => s.signatoryId === signatoryId);
    if (!existing) return null;

    const user = this.activeUser();
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const changedFields: string[] = [];
    if (updates.name && updates.name !== existing.name) changedFields.push('name');
    if (updates.designation && updates.designation !== existing.designation) changedFields.push('designation');
    if (updates.department !== undefined && updates.department !== existing.department) changedFields.push('department');
    if (updates.signatureImage && updates.signatureImage.fileUrl !== existing.signatureImage.fileUrl) changedFields.push('signatureImage');
    if (updates.status && updates.status !== existing.status) changedFields.push('status');

    const updatedSignatory: Signatory = {
      ...existing,
      ...updates,
      updatedAt: formattedDate
    };

    this.signatories.update(list => list.map(s => s.signatoryId === signatoryId ? updatedSignatory : s));

    // Find linked templates for centralized propagation
    const linkedTemplates = this.signatoryLinks().filter(l => l.signatoryId === signatoryId);
    const propagatedTemplateIds = Array.from(new Set(linkedTemplates.map(l => l.certificateTemplateId)));
    const propagatedCount = propagatedTemplateIds.length;

    // Record change log
    const changeLog: SignatoryChangeLog = {
      id: `LOG-${Date.now()}`,
      signatoryId,
      signatoryName: updatedSignatory.name,
      changedBy: user?.name || 'LMS Admin',
      changedAt: formattedDate,
      changedFields: changedFields.length ? changedFields : ['updated'],
      propagatedTemplateIds,
      propagatedTemplateCount: propagatedCount,
      actionSummary: propagatedCount > 0 
        ? `Updated ${changedFields.join(', ') || 'profile'}. Propagated automatically to ${propagatedCount} certificate template(s).`
        : `Updated ${changedFields.join(', ') || 'profile'}. No templates currently linked.`
    };
    this.signatoryChangeLogs.update(logs => [changeLog, ...logs]);

    if (propagatedCount > 0) {
      this.showToast(`Signatory updated — changes automatically propagated to ${propagatedCount} linked certificate template(s).`, 'success', 4000, 'Centralized Propagation');
    } else {
      this.showToast('Signatory has been saved successfully.', 'success', 3500, 'Signatory Saved');
    }

    return updatedSignatory;
  }

  deactivateSignatory(signatoryId: string): void {
    const signatory = this.signatories().find(s => s.signatoryId === signatoryId);
    if (!signatory) return;

    this.updateSignatory(signatoryId, { status: 'inactive' });
    this.showToast(`${signatory.name} has been deactivated`, 'info', 3500, 'Signatory Deactivated');
  }

  reactivateSignatory(signatoryId: string): void {
    const signatory = this.signatories().find(s => s.signatoryId === signatoryId);
    if (!signatory) return;

    this.updateSignatory(signatoryId, { status: 'active' });
    this.showToast(`${signatory.name} has been reactivated`, 'success', 3500, 'Signatory Reactivated');
  }

  deleteSignatory(signatoryId: string): boolean {
    const signatory = this.signatories().find(s => s.signatoryId === signatoryId);
    if (!signatory) return false;

    // Safety check: Block delete if linked to any template (§9.2)
    const links = this.getLinkedTemplatesForSignatory(signatoryId);
    if (links.length > 0) {
      this.showToast(`This signatory is linked to ${links.length} certificate template(s) and cannot be deleted. Unlink or deactivate it first.`, 'error', 5000, 'Deletion Blocked');
      return false;
    }

    this.signatories.update(list => list.filter(s => s.signatoryId !== signatoryId));
    this.showToast(`${signatory.name} has been deleted`, 'success', 3500, 'Signatory Deleted');
    return true;
  }

  getLinkedTemplatesForSignatory(signatoryId: string): SignatoryTemplateLink[] {
    return this.signatoryLinks().filter(l => l.signatoryId === signatoryId);
  }

  linkSignatoryToTemplate(signatoryId: string, certificateTemplateId: string, slotLabel?: string, slotRequired = false): boolean {
    const signatory = this.signatories().find(s => s.signatoryId === signatoryId);
    if (!signatory) return false;

    if (signatory.status !== 'active') {
      this.showToast(`Cannot link inactive signatory "${signatory.name}". Reactivate it first.`, 'error', 3500, 'Link Failed');
      return false;
    }

    const existing = this.signatoryLinks().find(l => l.signatoryId === signatoryId && l.certificateTemplateId === certificateTemplateId);
    if (existing) {
      this.showToast(`Signatory "${signatory.name}" is already linked to this template.`, 'info', 3000, 'Already Linked');
      return false;
    }

    const certTemplate = this.certificateTemplates().find(c => c.id === certificateTemplateId);
    const certName = certTemplate ? certTemplate.name : `Certificate #${certificateTemplateId}`;

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newLink: SignatoryTemplateLink = {
      id: `LINK-${Date.now()}`,
      signatoryId,
      certificateTemplateId,
      certificateTemplateName: certName,
      slotId: `sig_slot_${Date.now()}`,
      slotLabel: slotLabel || signatory.designation,
      slotRequired,
      order: this.getLinkedTemplatesForSignatory(signatoryId).length + 1,
      linkedAt: formattedDate
    };

    this.signatoryLinks.update(list => [newLink, ...list]);

    // Recalculate derived link count
    this.signatories.update(list => list.map(s => 
      s.signatoryId === signatoryId ? { ...s, linkedTemplateCount: s.linkedTemplateCount + 1 } : s
    ));

    this.showToast(`Signatory "${signatory.name}" successfully linked to "${certName}".`, 'success', 3500, 'Signatory Linked');
    return true;
  }

  unlinkSignatoryFromTemplate(signatoryId: string, certificateTemplateId: string): void {
    const existing = this.signatoryLinks().find(l => l.signatoryId === signatoryId && l.certificateTemplateId === certificateTemplateId);
    if (!existing) return;

    this.signatoryLinks.update(list => list.filter(l => l.id !== existing.id));

    // Recalculate derived link count
    this.signatories.update(list => list.map(s => 
      s.signatoryId === signatoryId ? { ...s, linkedTemplateCount: Math.max(0, s.linkedTemplateCount - 1) } : s
    ));

    this.showToast(`Unlinked signatory from "${existing.certificateTemplateName || certificateTemplateId}".`, 'info', 3000, 'Signatory Unlinked');
  }

  // Badge Template CRUD Operations
  createBadgeTemplate(badge: BadgeTemplate): BadgeTemplate {
    this.badgeTemplates.update(list => [badge, ...list]);
    this.showToast(`Badge template "${badge.name}" saved.`, 'success', 3500, 'Badge Created');
    return badge;
  }

  updateBadgeTemplate(id: string, updates: Partial<BadgeTemplate>): BadgeTemplate | null {
    const existing = this.badgeTemplates().find(b => b.templateId === id);
    if (!existing) return null;

    const updated: BadgeTemplate = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.badgeTemplates.update(list => list.map(b => b.templateId === id ? updated : b));
    return updated;
  }

  publishBadgeTemplate(id: string): boolean {
    const badge = this.badgeTemplates().find(b => b.templateId === id);
    if (!badge) return false;

    this.updateBadgeTemplate(id, {
      status: 'published',
      creationStatus: 'saved',
      lastCompletedStep: 'preview'
    });
    this.showToast(`Badge has been published successfully.`, 'success', 3500, 'Badge Published');
    return true;
  }

  archiveBadgeTemplate(id: string): boolean {
    const badge = this.badgeTemplates().find(b => b.templateId === id);
    if (!badge) return false;

    this.updateBadgeTemplate(id, { status: 'archived' });
    this.showToast(`${badge.name} has been archived`, 'info', 3500, 'Badge Archived');
    return true;
  }

  deleteBadgeTemplate(id: string): boolean {
    const badge = this.badgeTemplates().find(b => b.templateId === id);
    if (!badge) return false;

    const activeMappings = this.badgeMappings().filter(m => m.templateId === id);
    if (activeMappings.length > 0) {
      this.showToast(`"${badge.name}" is mapped to ${activeMappings.length} element(s) and cannot be deleted until unmapped.`, 'error', 4500, 'Delete Blocked');
      return false;
    }

    if (badge.status === 'published' && badge.usageCount > 0) {
      this.showToast(`"${badge.name}" is referenced by ${badge.usageCount} Phase(s)/Plan(s) and cannot be deleted. Archive it instead.`, 'error', 4500, 'Delete Blocked');
      return false;
    }

    this.badgeTemplates.update(list => list.filter(b => b.templateId !== id));
    this.showToast(`${badge.name} has been deleted`, 'success', 3500, 'Badge Deleted');
    return true;
  }

  duplicateBadgeTemplate(id: string): BadgeTemplate | null {
    const source = this.badgeTemplates().find(b => b.templateId === id);
    if (!source) return null;

    const today = new Date().toLocaleDateString('en-GB');
    const user = this.activeUser();

    const copy: BadgeTemplate = {
      ...JSON.parse(JSON.stringify(source)),
      templateId: `BDG-${Math.floor(1000 + Math.random() * 9000)}`,
      name: `${source.name} (Copy)`,
      status: 'draft',
      creationStatus: 'draft',
      version: 1,
      usageCount: 0,
      mappedElementCount: 0,
      createdBy: user?.name || 'LMS Admin',
      createdAt: today,
      updatedAt: `${today} ${new Date().toLocaleTimeString('en-GB')}`
    };

    this.badgeTemplates.update(list => [copy, ...list]);
    this.showToast(`Duplicated badge as "${copy.name}".`, 'success', 3500, 'Badge Duplicated');
    return copy;
  }

  // -------------------------------------------------------------
  // BADGE POLYMORPHIC MAPPING MANAGEMENT
  // -------------------------------------------------------------

  mapBadgeToElement(templateId: string, targetType: BadgeTargetType, targetId: string, targetName?: string, achievementRule?: string): void {
    const badge = this.badgeTemplates().find(b => b.templateId === templateId);
    if (!badge) return;

    if (badge.status === 'archived') {
      this.showToast(`Cannot map archived badge "${badge.name}". Restore or republish it first.`, 'error', 3500, 'Mapping Failed');
      return;
    }

    const existing = this.badgeMappings().find(m => m.templateId === templateId && m.targetType === targetType && m.targetId === targetId);
    if (existing) {
      this.showToast(`Badge "${badge.name}" is already mapped to this ${targetType}.`, 'info', 3000, 'Already Mapped');
      return;
    }

    const today = new Date().toLocaleDateString('en-GB');
    const user = this.activeUser();

    const newMapping: BadgeMapping = {
      mappingId: `bdg-map-${Date.now()}`,
      templateId,
      badgeName: badge.name,
      targetType,
      targetId,
      targetName: targetName || `${targetType.toUpperCase()} #${targetId}`,
      achievementRule: achievementRule || `Award upon ${targetType} completion`,
      mappedBy: user?.name || 'LMS Admin',
      mappedAt: today
    };

    this.badgeMappings.update(list => [newMapping, ...list]);

    // Recalculate badge usageCount and mappedElementCount
    this.badgeTemplates.update(list => list.map(b => 
      b.templateId === templateId ? { 
        ...b, 
        usageCount: (b.usageCount || 0) + 1,
        mappedElementCount: ((b.mappedElementCount || b.usageCount || 0) + 1)
      } : b
    ));

    this.showToast(`Badge "${badge.name}" successfully mapped to ${targetName || targetType}.`, 'success', 3000, 'Badge Mapped');
  }

  unmapBadgeFromElement(templateId: string, targetType: BadgeTargetType, targetId: string): void {
    const existing = this.badgeMappings().find(m => m.templateId === templateId && m.targetType === targetType && m.targetId === targetId);
    if (!existing) return;

    this.badgeMappings.update(list => list.filter(m => m.mappingId !== existing.mappingId));

    // Recalculate badge usageCount and mappedElementCount
    this.badgeTemplates.update(list => list.map(b => 
      b.templateId === templateId ? { 
        ...b, 
        usageCount: Math.max(0, (b.usageCount || 1) - 1),
        mappedElementCount: Math.max(0, ((b.mappedElementCount || b.usageCount || 1) - 1))
      } : b
    ));

    this.showToast(`Unmapped badge from ${existing.targetName || targetType}.`, 'info', 3000, 'Badge Unmapped');
  }

  getBadgeMappingsForElement(targetType: BadgeTargetType, targetId: string): BadgeMapping[] {
    return this.badgeMappings().filter(m => m.targetType === targetType && m.targetId === targetId);
  }

  getElementsMappedToBadge(templateId: string): BadgeMapping[] {
    return this.badgeMappings().filter(m => m.templateId === templateId);
  }

  // =========================================================================
  // TRAINEE BADGES & LMS PROVENANCE
  // =========================================================================
  getTraineeBadgesForUser(userId: string): EarnedBadge[] {
    return this.traineeBadges().filter(b => b.userId === userId);
  }

  getTraineeBadgesForLms(lmsId: string, userId?: string): EarnedBadge[] {
    const list = userId ? this.getTraineeBadgesForUser(userId) : this.activeUserEarnedBadges();
    return list.filter(b => b.lmsId === lmsId);
  }

  awardBadgeToTrainee(newBadge: Omit<EarnedBadge, 'id' | 'serialNumber' | 'verified' | 'status'> & { id?: string; serialNumber?: string }): EarnedBadge {
    const id = newBadge.id || `EB-${Date.now().toString().slice(-6)}`;
    const serial = newBadge.serialNumber || `BDG-${(newBadge.lmsId || 'SYS').replace(/[^a-zA-Z0-9]/g, '')}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    
    const completeBadge: EarnedBadge = {
      ...newBadge,
      id,
      serialNumber: serial,
      status: 'active',
      verified: true
    };

    this.traineeBadges.update(list => [completeBadge, ...list]);
    this.showToast(`Awarded "${completeBadge.name}" from ${completeBadge.lmsName}!`, 'success', 3500, 'Badge Awarded');
    return completeBadge;
  }

  // =========================================================================
  // LOGIN BRANDING MANAGEMENT (System Admin Scope)
  // =========================================================================
  updateLoginBranding(changes: Partial<LoginBrandingConfig>): void {
    const draft = {
      ...this.loginBranding(),
      ...changes,
      status: 'Draft' as const,
      lastUpdatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    LocalPersistenceRepository.saveDraftLoginBranding(draft);
  }

  publishLoginBranding(updatedConfig: LoginBrandingConfig): void {
    const newVersion = Math.round((this.loginBranding().version + 0.1) * 10) / 10;
    const author = this.activeUser()?.name || 'System Admin';
    const finalConfig: LoginBrandingConfig = {
      ...updatedConfig,
      status: 'Published',
      version: newVersion,
      lastUpdatedBy: author,
      lastUpdatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };

    LocalPersistenceRepository.savePublishedLoginBranding(finalConfig);
    LocalPersistenceRepository.saveDraftLoginBranding(finalConfig);
    this.loginBranding.set(finalConfig);
    this.logAction('Login Branding Published', `Published Login Branding configuration v${newVersion} by ${author}`, 'success');
    this.showToast(`Login Branding v${newVersion} published successfully!`, 'success', 3500, 'Branding Published');
  }

  resetLoginBrandingToDefault(): void {
    const currentTenant = this.activeTenant();
    const defaultBrac: LoginBrandingConfig = {
      ...DEFAULT_LOGIN_BRANDING,
      status: 'Published',
      tenantId: currentTenant?.id || 'tenant-brac',
      logoUrlLight: currentTenant?.branding?.logoUrl || DEFAULT_LOGIN_BRANDING.logoUrlLight,
      primaryColor: currentTenant?.branding?.primaryColor || DEFAULT_LOGIN_BRANDING.primaryColor,
      accentColor: currentTenant?.branding?.accentColor || DEFAULT_LOGIN_BRANDING.accentColor,
      headline: `Welcome to ${currentTenant?.name || 'BRAC'} Learning Portal`,
      tagline: currentTenant?.branding?.tagline || DEFAULT_LOGIN_BRANDING.tagline,
      lastUpdatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      lastUpdatedBy: this.activeUser()?.name || 'System Admin'
    };
    LocalPersistenceRepository.savePublishedLoginBranding(defaultBrac);
    LocalPersistenceRepository.saveDraftLoginBranding(defaultBrac);
    this.loginBranding.set(defaultBrac);
    this.showToast('Login branding reset to organization standard defaults.', 'info', 3000, 'Reset Complete');
  }

  // =========================================================================
  // AUTHOR PROFILE MANAGEMENT (Per-LMS Scoped Author Pool)
  // =========================================================================

  getAuthorById(authorId: string): AuthorProfile | undefined {
    return this.authors().find(a => a.id === authorId || a.personId === authorId);
  }

  getAuthorByEmail(email: string, lmsId?: string): AuthorProfile | undefined {
    if (!email) return undefined;
    const clean = email.trim().toLowerCase();
    const targetLmsId = lmsId || this.activeLmsId();
    return this.authors().find(a => a.lmsId === targetLmsId && a.email.trim().toLowerCase() === clean);
  }

  getAuthorshipHistory(authorId: string): AuthorshipRecord[] {
    const targetAuthor = this.getAuthorById(authorId);
    if (!targetAuthor) return [];
    return this.authorshipRecords().filter(r => r.authorId === targetAuthor.id || r.authorEmail.toLowerCase() === targetAuthor.email.toLowerCase());
  }

  findExistingPerson(email: string, lmsId?: string): { found: boolean; name?: string; email?: string; avatar?: string; isInstructor?: boolean; instructorId?: string; isUser?: boolean; isAuthor?: boolean; authorId?: string } {
    if (!email) return { found: false };
    const clean = email.trim().toLowerCase();
    const targetLmsId = lmsId || this.activeLmsId();

    // Check existing authors in current LMS
    const existingAuthor = this.authors().find(a => a.lmsId === targetLmsId && a.email.trim().toLowerCase() === clean);
    if (existingAuthor) {
      return {
        found: true,
        name: existingAuthor.name,
        email: existingAuthor.email,
        avatar: existingAuthor.avatar,
        isInstructor: existingAuthor.isInstructor,
        instructorId: existingAuthor.instructorId,
        isAuthor: true,
        authorId: existingAuthor.id
      };
    }

    // Check existing instructors in current LMS
    const existingInstructor = this.instructors().find(i => i.lmsId === targetLmsId && i.email.trim().toLowerCase() === clean);
    if (existingInstructor) {
      return {
        found: true,
        name: existingInstructor.name,
        email: existingInstructor.email,
        avatar: existingInstructor.avatar,
        isInstructor: true,
        instructorId: existingInstructor.id,
        isAuthor: existingInstructor.isAuthor,
        authorId: existingInstructor.authorId
      };
    }

    // Check users
    const existingUser = this.users().find(u => u.email.trim().toLowerCase() === clean);
    if (existingUser) {
      return {
        found: true,
        name: existingUser.name,
        email: existingUser.email,
        avatar: existingUser.avatar,
        isInstructor: existingUser.role === 'instructor',
        isAuthor: false
      };
    }

    return { found: false };
  }

  addAuthor(formData: AuthorCreateForm): { success: boolean; author: AuthorProfile; isExistingPersonLinked: boolean } {
    const cleanEmail = formData.email.trim();
    const cleanName = formData.name.trim();
    const targetLmsId = formData.lmsId || this.activeLmsId();
    const lmsInstance = this.lmsInstances().find(l => l.id === targetLmsId);
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    // Duplicate guard check: strictly within target LMS
    const existingAuthor = this.getAuthorByEmail(cleanEmail, targetLmsId);
    if (existingAuthor) {
      this.showToast(`An Author profile with email "${cleanEmail}" already exists in ${lmsInstance?.basicInfo?.lmsName || targetLmsId}.`, 'error', 4000, 'Duplicate Author');
      return { success: false, author: existingAuthor, isExistingPersonLinked: false };
    }

    // Check if Person exists as Instructor in this LMS or as Platform User
    const existingPerson = this.findExistingPerson(cleanEmail, targetLmsId);
    const isExistingLinked = existingPerson.found;
    const authorId = `auth-${Date.now().toString().slice(-6)}`;
    const personId = isExistingLinked ? (existingPerson.instructorId ? `person-${existingPerson.instructorId}` : `person-${Date.now()}`) : `person-${authorId}`;

    const isComplete = !formData.isQuickAdd && Boolean(formData.bio && formData.contactNumber && formData.specialization);

    const newAuthor: AuthorProfile = {
      id: authorId,
      personId,
      name: cleanName,
      email: cleanEmail,
      contactNumber: formData.contactNumber?.trim() || undefined,
      bio: formData.bio?.trim() || undefined,
      specialization: formData.specialization?.trim() || 'General Learning Content',
      avatar: formData.avatar || existingPerson.avatar || `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 999999)}?auto=format&fit=crop&w=200&q=80`,
      status: formData.status || 'Active',
      isInstructor: existingPerson.isInstructor || false,
      instructorId: existingPerson.instructorId,
      organizationId: this.activeTenantId() || 'tenant-brac',
      lmsId: targetLmsId,
      lmsName: lmsInstance?.basicInfo?.lmsName || 'OneLMS Portal',
      createdAt: formattedDate,
      authoredItemsCount: 0,
      isProfileComplete: isComplete,
      incompleteReason: isComplete ? undefined : 'Incomplete profile: Missing bio, contact details, or specialization credentials',
      attachments: formData.attachments || []
    };

    this.authors.update(list => [newAuthor, ...list]);

    // Ensure synchronized with platform users directory
    const existingUser = this.users().find(u => u.email.trim().toLowerCase() === cleanEmail.toLowerCase());
    if (existingUser) {
      this.users.update(list => list.map(u => {
        if (u.email.trim().toLowerCase() === cleanEmail.toLowerCase()) {
          return {
            ...u,
            name: cleanName,
            authorId,
            phone: formData.contactNumber || u.phone,
            bio: formData.bio || u.bio,
            isProfileComplete: isComplete,
            incompleteReason: isComplete ? undefined : 'Incomplete profile: Missing bio, contact details, or specialization credentials'
          };
        }
        return u;
      }));
    } else {
      const newUser: User = {
        id: `usr-${Date.now().toString().slice(-6)}`,
        tenantId: this.activeTenantId() || 'tenant-brac',
        name: cleanName,
        email: cleanEmail,
        avatar: newAuthor.avatar,
        role: newAuthor.isInstructor ? 'instructor' : 'learner',
        department: 'Content Creation & Instructional Design',
        enrolledCourses: [],
        completedCourses: [],
        earnedCertificates: [],
        points: 0,
        badges: [],
        lastActive: 'Just now',
        status: 'Active',
        complianceStatus: 'Compliant',
        phone: formData.contactNumber,
        bio: formData.bio,
        authorId,
        isProfileComplete: isComplete,
        incompleteReason: isComplete ? undefined : 'Quick-added from Course Creator: Missing bio, contact details, or specialization credentials'
      };
      this.users.update(list => [newUser, ...list]);
    }

    // If linked to an instructor in this same LMS, also mark that instructor as isAuthor: true
    if (existingPerson.instructorId) {
      this.instructors.update(list => list.map(inst => {
        if (inst.lmsId === targetLmsId && (inst.id === existingPerson.instructorId || inst.email.toLowerCase() === cleanEmail.toLowerCase())) {
          return { ...inst, isAuthor: true, authorId };
        }
        return inst;
      }));
    }

    if (isExistingLinked) {
      this.showToast(`Author role added to ${cleanName}'s profile in ${newAuthor.lmsName}.`, 'success', 3500, 'Profile Linked');
      this.logAction('Author Role Added', `Added Author role to person ${cleanName} (${cleanEmail}) in LMS ${targetLmsId}`, 'info');
    } else {
      this.showToast(`${cleanName} has been added as an Author in ${newAuthor.lmsName}.`, 'success', 3500, 'Author Created');
      this.logAction('Author Created', `Created new Author profile for ${cleanName} (${cleanEmail}) in LMS ${targetLmsId}`, 'success');
    }

    return { success: true, author: newAuthor, isExistingPersonLinked: isExistingLinked };
  }

  updateAuthor(authorId: string, updates: Partial<AuthorProfile>): boolean {
    const existing = this.getAuthorById(authorId);
    if (!existing) {
      this.showToast('Author profile not found.', 'error', 3000, 'Update Failed');
      return false;
    }

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    this.authors.update(list => list.map(a => {
      if (a.id === authorId || a.personId === authorId) {
        return {
          ...a,
          ...updates,
          isProfileComplete: true,
          incompleteReason: undefined,
          updatedAt: formattedDate
        };
      }
      return a;
    }));

    // Synchronize users directory and mark profile as complete
    this.users.update(list => list.map(u => {
      if (u.email.trim().toLowerCase() === existing.email.toLowerCase() || u.authorId === authorId) {
        return {
          ...u,
          name: updates.name || u.name,
          phone: updates.contactNumber || u.phone,
          bio: updates.bio || u.bio,
          isProfileComplete: true,
          incompleteReason: undefined
        };
      }
      return u;
    }));

    // Also update authorship records name if name changed
    if (updates.name) {
      this.authorshipRecords.update(recs => recs.map(r => {
        if (r.authorId === authorId || r.authorEmail.toLowerCase() === existing.email.toLowerCase()) {
          return { ...r, authorName: updates.name! };
        }
        return r;
      }));
    }

    this.showToast(`Author profile for ${updates.name || existing.name} updated successfully.`, 'success', 3000, 'Profile Updated');
    return true;
  }

  checkAuthorDeactivationBlocked(authorId: string): { isBlocked: boolean; activeCreditsCount: number; activeRecords: AuthorshipRecord[] } {
    const targetAuthor = this.getAuthorById(authorId);
    if (!targetAuthor) return { isBlocked: false, activeCreditsCount: 0, activeRecords: [] };

    const records = this.authorshipRecords().filter(r => 
      (r.authorId === targetAuthor.id || r.authorEmail.toLowerCase() === targetAuthor.email.toLowerCase()) &&
      (r.courseStatus === 'Published' || r.courseStatus.toLowerCase() === 'published')
    );

    return {
      isBlocked: records.length > 0,
      activeCreditsCount: records.length,
      activeRecords: records
    };
  }

  resolveAuthorCredit(resolution: DeactivationBlockResolution): void {
    const { contentItemId, courseId, action, replacementAuthorId } = resolution;
    
    if (action === 'remove') {
      this.authorshipRecords.update(list => list.filter(r => !(r.contentItemId === contentItemId && r.courseId === courseId)));
      this.showToast('Authorship credit removed from content item.', 'info', 2500, 'Credit Removed');
    } else if (action === 'reassign' && replacementAuthorId) {
      const replacement = this.getAuthorById(replacementAuthorId);
      if (!replacement) return;

      this.authorshipRecords.update(list => list.map(r => {
        if (r.contentItemId === contentItemId && r.courseId === courseId) {
          return {
            ...r,
            authorId: replacement.id,
            authorName: replacement.name,
            authorEmail: replacement.email
          };
        }
        return r;
      }));
      this.showToast(`Authorship credit reassigned to ${replacement.name}.`, 'success', 2500, 'Credit Reassigned');
    }

    // Refresh authored items counts
    this.refreshAuthorsCounts();
  }

  addAuthorshipCredit(credit: Omit<AuthorshipRecord, 'id'>): void {
    const newRecord: AuthorshipRecord = {
      id: `rec-${Date.now()}-${Math.floor(Math.random()*1000)}`,
      ...credit
    };
    this.authorshipRecords.update(list => [newRecord, ...list]);
    this.refreshAuthorsCounts();
  }

  private refreshAuthorsCounts(): void {
    const records = this.authorshipRecords();
    this.authors.update(authorsList => authorsList.map(auth => {
      const count = records.filter(r => r.authorId === auth.id || r.authorEmail.toLowerCase() === auth.email.toLowerCase()).length;
      return { ...auth, authoredItemsCount: count };
    }));
  }

  deactivateAuthor(authorId: string, force?: boolean): { success: boolean; message: string; blockedRecords?: AuthorshipRecord[] } {
    const author = this.getAuthorById(authorId);
    if (!author) {
      return { success: false, message: 'Author not found.' };
    }

    const check = this.checkAuthorDeactivationBlocked(authorId);
    if (check.isBlocked && !force) {
      return {
        success: false,
        message: `${author.name} is credited on ${check.activeCreditsCount} content item(s) in active course(s). Reassign or remove these credits before deactivating.`,
        blockedRecords: check.activeRecords
      };
    }

    this.authors.update(list => list.map(a => a.id === authorId ? { ...a, status: 'Inactive' } : a));
    this.showToast(`${author.name} has been deactivated.`, 'info', 3000, 'Author Deactivated');
    this.logAction('Author Deactivated', `Deactivated Author profile for ${author.name}`, 'warning');
    return { success: true, message: `${author.name} has been deactivated.` };
  }

  activateAuthor(authorId: string): void {
    const author = this.getAuthorById(authorId);
    if (!author) return;

    this.authors.update(list => list.map(a => a.id === authorId ? { ...a, status: 'Active' } : a));
    this.showToast(`${author.name} has been activated.`, 'success', 3000, 'Author Activated');
    this.logAction('Author Activated', `Activated Author profile for ${author.name}`, 'info');
  }

  // =========================================================================
  // INSTRUCTOR PROFILE MANAGEMENT (Per-LMS Scoped Instructor Pool)
  // =========================================================================

  getInstructorById(instructorId: string): InstructorProfile | undefined {
    return this.instructors().find(i => i.id === instructorId || i.personId === instructorId);
  }

  getInstructorByEmail(email: string, lmsId?: string): InstructorProfile | undefined {
    if (!email) return undefined;
    const clean = email.trim().toLowerCase();
    const targetLmsId = lmsId || this.activeLmsId();
    return this.instructors().find(i => i.lmsId === targetLmsId && i.email.trim().toLowerCase() === clean);
  }

  getInstructorAssignments(instructorId: string): InstructorAssignmentRecord[] {
    const target = this.getInstructorById(instructorId);
    if (!target) return [];
    return this.instructorAssignments().filter(a => a.instructorId === target.id || a.instructorEmail.toLowerCase() === target.email.toLowerCase());
  }

  addInstructor(formData: InstructorCreateForm): { success: boolean; instructor: InstructorProfile; isExistingPersonLinked: boolean } {
    const cleanEmail = formData.email.trim();
    const cleanName = formData.name.trim();
    const targetLmsId = formData.lmsId || this.activeLmsId();
    const lmsInstance = this.lmsInstances().find(l => l.id === targetLmsId);
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    // Duplicate guard check: strictly within target LMS
    const existingInst = this.getInstructorByEmail(cleanEmail, targetLmsId);
    if (existingInst) {
      this.showToast(`An Instructor profile with email "${cleanEmail}" already exists in ${lmsInstance?.basicInfo?.lmsName || targetLmsId}.`, 'error', 4000, 'Duplicate Instructor');
      return { success: false, instructor: existingInst, isExistingPersonLinked: false };
    }

    // Check if Person exists as Author in this LMS or as Platform User
    const existingPerson = this.findExistingPerson(cleanEmail, targetLmsId);
    const isExistingLinked = existingPerson.found;
    const instructorId = `inst-${Date.now().toString().slice(-6)}`;
    const personId = isExistingLinked ? (existingPerson.authorId ? `person-${existingPerson.authorId}` : `person-${Date.now()}`) : `person-${instructorId}`;

    const specs: string[] = typeof formData.specialization === 'string'
      ? formData.specialization.split(',').map(s => s.trim()).filter(Boolean)
      : (formData.specialization || ['General Pedagogy']);

    const isComplete = !formData.isQuickAdd && Boolean(formData.bio && formData.contactNumber && formData.title && formData.department && specs.length > 0);

    const newInstructor: InstructorProfile = {
      id: instructorId,
      personId,
      name: cleanName,
      email: cleanEmail,
      contactNumber: formData.contactNumber?.trim() || undefined,
      bio: formData.bio?.trim() || undefined,
      specialization: specs.length > 0 ? specs : ['General Pedagogy'],
      avatar: formData.avatar || existingPerson.avatar || `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 999999)}?auto=format&fit=crop&w=200&q=80`,
      status: formData.status || 'Active',
      isAuthor: existingPerson.isAuthor || false,
      authorId: existingPerson.authorId,
      department: formData.department?.trim() || 'Academic & Faculty Division',
      title: formData.title?.trim() || 'Senior Faculty Instructor',
      organizationId: this.activeTenantId() || 'tenant-brac',
      lmsId: targetLmsId,
      lmsName: lmsInstance?.basicInfo?.lmsName || 'OneLMS Portal',
      createdAt: formattedDate,
      assignmentsCount: 0,
      rating: 5.0,
      isProfileComplete: isComplete,
      incompleteReason: isComplete ? undefined : 'Incomplete profile: Missing faculty bio, academic credentials, or contact details',
      attachments: formData.attachments || []
    };

    this.instructors.update(list => [newInstructor, ...list]);

    // Ensure synchronized with platform users directory
    const existingUser = this.users().find(u => u.email.trim().toLowerCase() === cleanEmail.toLowerCase());
    if (existingUser) {
      this.users.update(list => list.map(u => {
        if (u.email.trim().toLowerCase() === cleanEmail.toLowerCase()) {
          return {
            ...u,
            name: cleanName,
            role: 'instructor',
            instructorId,
            phone: formData.contactNumber || u.phone,
            bio: formData.bio || u.bio,
            department: formData.department?.trim() || u.department,
            title: formData.title?.trim() || u.title,
            isProfileComplete: isComplete,
            incompleteReason: isComplete ? undefined : 'Incomplete profile: Missing faculty bio, academic credentials, or contact details'
          };
        }
        return u;
      }));
    } else {
      const newUser: User = {
        id: `usr-${Date.now().toString().slice(-6)}`,
        tenantId: this.activeTenantId() || 'tenant-brac',
        name: cleanName,
        email: cleanEmail,
        avatar: newInstructor.avatar,
        role: 'instructor',
        department: formData.department?.trim() || 'Academic & Faculty Division',
        title: formData.title?.trim() || 'Faculty Instructor',
        enrolledCourses: [],
        completedCourses: [],
        earnedCertificates: [],
        points: 0,
        badges: [],
        lastActive: 'Just now',
        status: 'Active',
        complianceStatus: 'Compliant',
        phone: formData.contactNumber,
        bio: formData.bio,
        instructorId,
        isProfileComplete: isComplete,
        incompleteReason: isComplete ? undefined : 'Quick-added from Course Creator: Missing faculty bio, academic credentials, or contact details'
      };
      this.users.update(list => [newUser, ...list]);
    }

    // If linked to an author in this same LMS, also mark that author as isInstructor: true
    if (existingPerson.authorId) {
      this.authors.update(list => list.map(auth => {
        if (auth.lmsId === targetLmsId && (auth.id === existingPerson.authorId || auth.email.toLowerCase() === cleanEmail.toLowerCase())) {
          return { ...auth, isInstructor: true, instructorId };
        }
        return auth;
      }));
    }

    if (isExistingLinked) {
      this.showToast(`Instructor role added to ${cleanName}'s profile in ${newInstructor.lmsName}.`, 'success', 3500, 'Profile Linked');
      this.logAction('Instructor Role Added', `Added Instructor role to person ${cleanName} (${cleanEmail}) in LMS ${targetLmsId}`, 'info');
    } else {
      this.showToast(`${cleanName} has been added as an Instructor in ${newInstructor.lmsName}.`, 'success', 3500, 'Instructor Created');
      this.logAction('Instructor Created', `Created new Instructor profile for ${cleanName} (${cleanEmail}) in LMS ${targetLmsId}`, 'success');
    }

    return { success: true, instructor: newInstructor, isExistingPersonLinked: isExistingLinked };
  }

  updateInstructor(instructorId: string, updates: Partial<InstructorProfile>): boolean {
    const existing = this.getInstructorById(instructorId);
    if (!existing) {
      this.showToast('Instructor profile not found.', 'error', 3000, 'Update Failed');
      return false;
    }

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

    this.instructors.update(list => list.map(i => {
      if (i.id === instructorId || i.personId === instructorId) {
        return {
          ...i,
          ...updates,
          isProfileComplete: true,
          incompleteReason: undefined,
          updatedAt: formattedDate
        };
      }
      return i;
    }));

    // Synchronize users directory and mark profile as complete
    this.users.update(list => list.map(u => {
      if (u.email.trim().toLowerCase() === existing.email.toLowerCase() || u.instructorId === instructorId) {
        return {
          ...u,
          name: updates.name || u.name,
          phone: updates.contactNumber || u.phone,
          bio: updates.bio || u.bio,
          department: updates.department || u.department,
          title: updates.title || u.title,
          isProfileComplete: true,
          incompleteReason: undefined
        };
      }
      return u;
    }));

    // Also update assignment records if name changed
    if (updates.name) {
      this.instructorAssignments.update(recs => recs.map(r => {
        if (r.instructorId === instructorId || r.instructorEmail.toLowerCase() === existing.email.toLowerCase()) {
          return { ...r, instructorName: updates.name! };
        }
        return r;
      }));
    }

    this.showToast(`Instructor profile for ${updates.name || existing.name} updated successfully.`, 'success', 3000, 'Profile Updated');
    return true;
  }

  checkInstructorDeactivationBlocked(instructorId: string): { isBlocked: boolean; activeCreditsCount: number; activeRecords: InstructorAssignmentRecord[] } {
    const target = this.getInstructorById(instructorId);
    if (!target) return { isBlocked: false, activeCreditsCount: 0, activeRecords: [] };

    const records = this.instructorAssignments().filter(r => 
      (r.instructorId === target.id || r.instructorEmail.toLowerCase() === target.email.toLowerCase()) &&
      (r.courseStatus === 'Published' || r.courseStatus.toLowerCase() === 'published')
    );

    return {
      isBlocked: records.length > 0,
      activeCreditsCount: records.length,
      activeRecords: records
    };
  }

  resolveInstructorAssignment(resolution: InstructorDeactivationResolution): void {
    const { assignmentId, action, replacementInstructorId } = resolution;

    if (action === 'remove') {
      this.instructorAssignments.update(list => list.filter(a => a.id !== assignmentId));
      this.showToast('Instructor assignment removed from course layer.', 'info', 2500, 'Assignment Removed');
    } else if (action === 'reassign' && replacementInstructorId) {
      const replacement = this.getInstructorById(replacementInstructorId);
      if (!replacement) return;

      this.instructorAssignments.update(list => list.map(a => {
        if (a.id === assignmentId) {
          return {
            ...a,
            instructorId: replacement.id,
            instructorName: replacement.name,
            instructorEmail: replacement.email
          };
        }
        return a;
      }));
      this.showToast(`Assignment reassigned to ${replacement.name}.`, 'success', 2500, 'Assignment Reassigned');
    }

    this.refreshInstructorsCounts();
  }

  addInstructorAssignment(assignment: Omit<InstructorAssignmentRecord, 'id'>): void {
    const newRecord: InstructorAssignmentRecord = {
      id: `inst-asg-${Date.now()}-${Math.floor(Math.random()*1000)}`,
      ...assignment
    };
    this.instructorAssignments.update(list => [newRecord, ...list]);
    this.refreshInstructorsCounts();
  }

  private refreshInstructorsCounts(): void {
    const records = this.instructorAssignments();
    this.instructors.update(instList => instList.map(inst => {
      const count = records.filter(r => r.instructorId === inst.id || r.instructorEmail.toLowerCase() === inst.email.toLowerCase()).length;
      return { ...inst, assignmentsCount: count };
    }));
  }

  deactivateInstructor(instructorId: string, force?: boolean): { success: boolean; message: string; blockedRecords?: InstructorAssignmentRecord[] } {
    const instructor = this.getInstructorById(instructorId);
    if (!instructor) {
      return { success: false, message: 'Instructor not found.' };
    }

    const check = this.checkInstructorDeactivationBlocked(instructorId);
    if (check.isBlocked && !force) {
      return {
        success: false,
        message: `${instructor.name} is currently tagged to ${check.activeCreditsCount} active course layer(s). Reassign or remove these before deactivating.`,
        blockedRecords: check.activeRecords
      };
    }

    this.instructors.update(list => list.map(i => i.id === instructorId ? { ...i, status: 'Inactive' } : i));
    this.showToast(`${instructor.name} has been deactivated.`, 'info', 3000, 'Instructor Deactivated');
    this.logAction('Instructor Deactivated', `Deactivated Instructor profile for ${instructor.name}`, 'warning');
    return { success: true, message: `${instructor.name} has been deactivated.` };
  }

  activateInstructor(instructorId: string): void {
    const instructor = this.getInstructorById(instructorId);
    if (!instructor) return;

    this.instructors.update(list => list.map(i => i.id === instructorId ? { ...i, status: 'Active' } : i));
    this.showToast(`${instructor.name} has been activated.`, 'success', 3000, 'Instructor Activated');
    this.logAction('Instructor Activated', `Activated Instructor profile for ${instructor.name}`, 'info');
  }

  // =========================================================================
  // DUAL-ROLE TAGGING & UNIFIED SYNC (Author <-> Instructor per LMS)
  // =========================================================================

  tagAuthorAsInstructor(authorId: string, customData?: { title?: string; department?: string; specialization?: string[] }): { success: boolean; instructor?: InstructorProfile } {
    const author = this.getAuthorById(authorId);
    if (!author) {
      this.showToast('Author profile not found.', 'error', 3000, 'Tagging Failed');
      return { success: false };
    }

    const targetLmsId = author.lmsId || this.activeLmsId();
    const lmsInstance = this.lmsInstances().find(l => l.id === targetLmsId);

    // Check if already an instructor in this same LMS
    const existingInstructor = this.instructors().find(i => i.lmsId === targetLmsId && (i.email.toLowerCase() === author.email.toLowerCase() || (author.instructorId && i.id === author.instructorId)));
    if (existingInstructor) {
      this.authors.update(list => list.map(a => a.id === authorId ? { ...a, isInstructor: true, instructorId: existingInstructor.id } : a));
      this.instructors.update(list => list.map(i => i.id === existingInstructor.id ? { ...i, isAuthor: true, authorId: author.id } : i));
      this.showToast(`${author.name} is already linked with Instructor profile "${existingInstructor.name}" in this LMS.`, 'info', 3500, 'Role Synced');
      return { success: true, instructor: existingInstructor };
    }

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const newInstId = `inst-${Date.now().toString().slice(-6)}`;

    const specs: string[] = customData?.specialization || (author.specialization ? [author.specialization] : ['General Pedagogy']);

    const newInstructor: InstructorProfile = {
      id: newInstId,
      personId: author.personId || `person-${author.id}`,
      name: author.name,
      email: author.email,
      contactNumber: author.contactNumber,
      bio: author.bio,
      specialization: specs,
      avatar: author.avatar,
      status: 'Active',
      isAuthor: true,
      authorId: author.id,
      department: customData?.department || 'Academic & Training Division',
      title: customData?.title || 'Lead Course Instructor',
      organizationId: author.organizationId || this.activeTenantId() || 'tenant-brac',
      lmsId: targetLmsId,
      lmsName: author.lmsName || lmsInstance?.basicInfo?.lmsName || 'OneLMS Portal',
      createdAt: formattedDate,
      assignmentsCount: 0,
      rating: 5.0,
      isProfileComplete: true,
      attachments: author.attachments || []
    };

    this.instructors.update(list => [newInstructor, ...list]);
    this.authors.update(list => list.map(a => a.id === authorId ? { ...a, isInstructor: true, instructorId: newInstId } : a));

    // Also update users directory
    this.users.update(list => list.map(u => {
      if (u.email.toLowerCase() === author.email.toLowerCase() || u.authorId === authorId) {
        return { ...u, instructorId: newInstId, role: 'instructor' };
      }
      return u;
    }));

    this.showToast(`${author.name} has been tagged as an Instructor in ${newInstructor.lmsName}. Dual-role credentials synchronized.`, 'success', 4000, 'Tagged as Instructor');
    this.logAction('Author Tagged as Instructor', `Tagged author ${author.name} (${author.email}) as Instructor in LMS ${targetLmsId}`, 'success');
    return { success: true, instructor: newInstructor };
  }

  tagInstructorAsAuthor(instructorId: string, customData?: { specialization?: string; bio?: string }): { success: boolean; author?: AuthorProfile } {
    const instructor = this.getInstructorById(instructorId);
    if (!instructor) {
      this.showToast('Instructor profile not found.', 'error', 3000, 'Tagging Failed');
      return { success: false };
    }

    const targetLmsId = instructor.lmsId || this.activeLmsId();
    const lmsInstance = this.lmsInstances().find(l => l.id === targetLmsId);

    // Check if already an author in this same LMS
    const existingAuthor = this.authors().find(a => a.lmsId === targetLmsId && (a.email.toLowerCase() === instructor.email.toLowerCase() || (instructor.authorId && a.id === instructor.authorId)));
    if (existingAuthor) {
      this.instructors.update(list => list.map(i => i.id === instructorId ? { ...i, isAuthor: true, authorId: existingAuthor.id } : i));
      this.authors.update(list => list.map(a => a.id === existingAuthor.id ? { ...a, isInstructor: true, instructorId: instructor.id } : a));
      this.showToast(`${instructor.name} is already linked with Author profile "${existingAuthor.name}" in this LMS.`, 'info', 3500, 'Role Synced');
      return { success: true, author: existingAuthor };
    }

    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const newAuthorId = `auth-${Date.now().toString().slice(-6)}`;

    const newAuthor: AuthorProfile = {
      id: newAuthorId,
      personId: instructor.personId || `person-${instructor.id}`,
      name: instructor.name,
      email: instructor.email,
      contactNumber: instructor.contactNumber,
      bio: customData?.bio || instructor.bio,
      specialization: customData?.specialization || instructor.specialization?.[0] || 'Curriculum & Instructional Design',
      avatar: instructor.avatar,
      status: 'Active',
      isInstructor: true,
      instructorId: instructor.id,
      organizationId: instructor.organizationId || this.activeTenantId() || 'tenant-brac',
      lmsId: targetLmsId,
      lmsName: instructor.lmsName || lmsInstance?.basicInfo?.lmsName || 'OneLMS Portal',
      createdAt: formattedDate,
      authoredItemsCount: 0,
      isProfileComplete: true,
      attachments: instructor.attachments || []
    };

    this.authors.update(list => [newAuthor, ...list]);
    this.instructors.update(list => list.map(i => i.id === instructorId ? { ...i, isAuthor: true, authorId: newAuthorId } : i));

    // Also update users directory
    this.users.update(list => list.map(u => {
      if (u.email.toLowerCase() === instructor.email.toLowerCase() || u.instructorId === instructorId) {
        return { ...u, authorId: newAuthorId };
      }
      return u;
    }));

    this.showToast(`${instructor.name} has been tagged as a Content Author in ${newAuthor.lmsName}. Dual-role credentials synchronized.`, 'success', 4000, 'Tagged as Author');
    this.logAction('Instructor Tagged as Author', `Tagged instructor ${instructor.name} (${instructor.email}) as Content Author in LMS ${targetLmsId}`, 'success');
    return { success: true, author: newAuthor };
  }

  /**
   * Duplicate detection algorithm scoped strictly to target LMS instance.
   */
  detectDuplicates(data: { name?: string; email?: string; contactNumber?: string; excludeId?: string; lmsId?: string }): {
    isDuplicate: boolean;
    reason?: 'exact_email' | 'exact_contact' | 'similar_name_contact' | 'exact_name';
    matchedPerson?: {
      name: string;
      email: string;
      contactNumber?: string;
      avatar?: string;
      isAuthor: boolean;
      isInstructor: boolean;
      authorId?: string;
      instructorId?: string;
      source: string;
    };
    similarityScore: number;
  } {
    const targetLmsId = data.lmsId || this.activeLmsId();
    const cleanEmail = data.email?.trim().toLowerCase();
    const cleanContact = data.contactNumber?.replace(/\D/g, '');
    const cleanName = data.name?.trim().toLowerCase();

    const scopedAuthors = this.authors().filter(a => a.lmsId === targetLmsId);
    const scopedInstructors = this.instructors().filter(i => i.lmsId === targetLmsId);

    // 1. Check exact email in LMS-scoped authors and instructors
    if (cleanEmail) {
      const authorMatch = scopedAuthors.find(a => a.id !== data.excludeId && a.email.trim().toLowerCase() === cleanEmail);
      if (authorMatch) {
        return {
          isDuplicate: true,
          reason: 'exact_email',
          matchedPerson: {
            name: authorMatch.name,
            email: authorMatch.email,
            contactNumber: authorMatch.contactNumber,
            avatar: authorMatch.avatar,
            isAuthor: true,
            isInstructor: authorMatch.isInstructor || false,
            authorId: authorMatch.id,
            instructorId: authorMatch.instructorId,
            source: 'Author Registry (Current LMS)'
          },
          similarityScore: 100
        };
      }

      const instMatch = scopedInstructors.find(i => i.id !== data.excludeId && i.email.trim().toLowerCase() === cleanEmail);
      if (instMatch) {
        return {
          isDuplicate: true,
          reason: 'exact_email',
          matchedPerson: {
            name: instMatch.name,
            email: instMatch.email,
            contactNumber: instMatch.contactNumber,
            avatar: instMatch.avatar,
            isAuthor: instMatch.isAuthor || false,
            isInstructor: true,
            authorId: instMatch.authorId,
            instructorId: instMatch.id,
            source: 'Instructor Registry (Current LMS)'
          },
          similarityScore: 100
        };
      }
    }

    // 2. Check exact phone/contact in LMS-scoped authors and instructors
    if (cleanContact && cleanContact.length >= 8) {
      const authorPhoneMatch = scopedAuthors.find(a => {
        if (a.id === data.excludeId || !a.contactNumber) return false;
        const norm = a.contactNumber.replace(/\D/g, '');
        return norm.endsWith(cleanContact) || cleanContact.endsWith(norm);
      });
      if (authorPhoneMatch) {
        return {
          isDuplicate: true,
          reason: 'exact_contact',
          matchedPerson: {
            name: authorPhoneMatch.name,
            email: authorPhoneMatch.email,
            contactNumber: authorPhoneMatch.contactNumber,
            avatar: authorPhoneMatch.avatar,
            isAuthor: true,
            isInstructor: authorPhoneMatch.isInstructor || false,
            authorId: authorPhoneMatch.id,
            instructorId: authorPhoneMatch.instructorId,
            source: 'Author Registry (Current LMS)'
          },
          similarityScore: 90
        };
      }

      const instPhoneMatch = scopedInstructors.find(i => {
        if (i.id === data.excludeId || !i.contactNumber) return false;
        const norm = i.contactNumber.replace(/\D/g, '');
        return norm.endsWith(cleanContact) || cleanContact.endsWith(norm);
      });
      if (instPhoneMatch) {
        return {
          isDuplicate: true,
          reason: 'exact_contact',
          matchedPerson: {
            name: instPhoneMatch.name,
            email: instPhoneMatch.email,
            contactNumber: instPhoneMatch.contactNumber,
            avatar: instPhoneMatch.avatar,
            isAuthor: instPhoneMatch.isAuthor || false,
            isInstructor: true,
            authorId: instPhoneMatch.authorId,
            instructorId: instPhoneMatch.id,
            source: 'Instructor Registry (Current LMS)'
          },
          similarityScore: 90
        };
      }
    }

    // 3. Name similarity check within current LMS
    if (cleanName && cleanName.length >= 3) {
      const allPeople = [
        ...scopedInstructors.map(i => ({ ...i, roleType: 'Instructor' as const })),
        ...scopedAuthors.map(a => ({ ...a, roleType: 'Author' as const }))
      ];

      for (const person of allPeople) {
        if (person.id === data.excludeId) continue;
        const pName = person.name.trim().toLowerCase();
        if (pName === cleanName) {
          return {
            isDuplicate: true,
            reason: 'exact_name',
            matchedPerson: {
              name: person.name,
              email: person.email,
              contactNumber: person.contactNumber,
              avatar: person.avatar,
              isAuthor: person.roleType === 'Author' || ('isAuthor' in person && !!person.isAuthor),
              isInstructor: person.roleType === 'Instructor' || ('isInstructor' in person && !!person.isInstructor),
              source: `${person.roleType} Registry (Current LMS)`
            },
            similarityScore: 85
          };
        }
      }
    }

    return { isDuplicate: false, similarityScore: 0 };
  }

  // =========================================================================
  // VENUE & ROOM MANAGEMENT (BRD §4.11)
  // =========================================================================
  getVenueById(venueId: string): Venue | undefined {
    return this.venues().find(v => v.venueId === venueId);
  }

  getRoomById(venueId: string, roomId: string): Room | undefined {
    const venue = this.getVenueById(venueId);
    if (!venue) return undefined;
    return venue.rooms.find(r => r.roomId === roomId);
  }

  createVenue(data: Partial<Venue>): Venue {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const code = data.code?.trim().toUpperCase() || `VEN-${Date.now().toString().slice(-4)}`;
    
    const newVenue: Venue = {
      venueId: `venue-${Date.now()}`,
      code,
      name: data.name?.trim() || 'New Physical Venue',
      type: 'physical',
      address: data.address || { line1: '', city: 'Dhaka', postcode: '', country: 'Bangladesh', formatted: '' },
      googleMapUrl: data.googleMapUrl || data.geo?.mapUrl || '',
      geo: data.geo || (data.googleMapUrl ? { lat: null, lng: null, mapUrl: data.googleMapUrl } : { lat: null, lng: null }),
      facilities: data.facilities || { internet: true, parking: true, accessibility: true, otherTags: [] },
      organizationId: data.organizationId || 'org-01',
      organizationName: data.organizationName || 'Grameenphone Corporate Academy',
      lmsId: data.lmsId || 'lms-01',
      lmsName: data.lmsName || 'Enterprise Leadership Portal',
      status: data.status || 'active',
      rooms: data.rooms || [],
      usedInClassesCount: 0,
      contactPerson: data.contactPerson,
      createdBy: this.activeRole(),
      createdAt: formatted,
      updatedAt: formatted
    };

    this.venues.update(list => [newVenue, ...list]);
    this.showToast('Venue has been saved successfully.', 'success', 3000, 'Venue Created');
    this.logAction('Venue Created', `Created physical venue ${newVenue.name} (${newVenue.code})`, 'info');
    return newVenue;
  }

  updateVenue(venueId: string, data: Partial<Venue>): void {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.venues.update(list => list.map(v => {
      if (v.venueId === venueId) {
        return {
          ...v,
          ...data,
          updatedAt: formatted
        };
      }
      return v;
    }));
    this.showToast('Venue has been updated successfully.', 'success', 3000, 'Venue Updated');
    this.logAction('Venue Updated', `Updated venue record ID ${venueId}`, 'info');
  }

  submitTraineeMarketEnrollment(application: {
    targetType: 'plan' | 'phase';
    targetId: string;
    targetName: string;
    planId?: string;
    formData: Record<string, any>;
  }): { success: boolean; applicantId: string; referenceNo: string; message: string } {
    const referenceNo = `APP-${Date.now().toString().slice(-6)}`;
    const applicantName = application.formData['fullName'] || application.formData['name'] || 'Learner';
    const applicantEmail = application.formData['email'] || 'learner@domain.com';

    this.showToast(
      `Enrollment application submitted for ${application.targetName} (Ref: ${referenceNo})`,
      'success',
      5000,
      'Enrollment Application Received',
      'ENROLLMENT'
    );
    this.logAction(
      'Public Trainee Application Submitted',
      `Trainee ${applicantName} (${applicantEmail}) applied for marketed ${application.targetType} "${application.targetName}" [Ref: ${referenceNo}]`,
      'info'
    );

    return {
      success: true,
      applicantId: `applicant-${Date.now()}`,
      referenceNo,
      message: `Your enrollment application for "${application.targetName}" has been successfully recorded.`
    };
  }

  deactivateVenue(venueId: string): { success: boolean; message: string } {
    const venue = this.getVenueById(venueId);
    if (!venue) return { success: false, message: 'Venue not found.' };

    this.venues.update(list => list.map(v => v.venueId === venueId ? { ...v, status: 'inactive' } : v));
    this.showToast(`${venue.name} has been deactivated`, 'error', 3500, 'Venue Deactivated');
    this.logAction('Venue Deactivated', `Deactivated venue ${venue.name}. Rooms are excluded from new class tagging; historical references retained.`, 'warning');
    return { success: true, message: `${venue.name} has been deactivated` };
  }

  reactivateVenue(venueId: string): { success: boolean; message: string } {
    const venue = this.getVenueById(venueId);
    if (!venue) return { success: false, message: 'Venue not found.' };

    this.venues.update(list => list.map(v => v.venueId === venueId ? { ...v, status: 'active' } : v));
    this.showToast(`${venue.name} has been reactivated`, 'success', 3500, 'Venue Reactivated');
    this.logAction('Venue Reactivated', `Reactivated venue ${venue.name}`, 'info');
    return { success: true, message: `${venue.name} has been reactivated` };
  }

  deleteVenue(venueId: string): { success: boolean; message: string } {
    const venue = this.getVenueById(venueId);
    if (!venue) return { success: false, message: 'Venue not found.' };

    if (venue.usedInClassesCount && venue.usedInClassesCount > 0) {
      const msg = `Cannot delete "${venue.name}" because it is referenced in ${venue.usedInClassesCount} historical classes. Please deactivate it instead to preserve audit logs.`;
      this.showToast(msg, 'error', 4500, 'Deletion Blocked');
      return { success: false, message: msg };
    }

    this.venues.update(list => list.filter(v => v.venueId !== venueId));
    this.showToast(`Venue "${venue.name}" deleted.`, 'info', 3000, 'Venue Deleted');
    return { success: true, message: 'Venue deleted.' };
  }

  addRoom(venueId: string, roomData: Partial<Room>): Room {
    const venue = this.getVenueById(venueId);
    if (!venue) throw new Error('Venue not found');

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newRoom: Room = {
      roomId: `room-${Date.now()}`,
      venueId,
      venueName: venue.name,
      name: roomData.name?.trim() || 'Room New',
      capacity: Number(roomData.capacity) || 30,
      equipment: roomData.equipment || { projector: true, soundSystem: true, microphone: true, displayScreen: true, otherTags: [] },
      seatingLayouts: roomData.seatingLayouts && roomData.seatingLayouts.length > 0 ? roomData.seatingLayouts : ['theatre', 'classroom'],
      status: roomData.status || 'active',
      usedInClassesCount: 0,
      floorLevel: roomData.floorLevel,
      notes: roomData.notes,
      createdAt: formatted,
      updatedAt: formatted
    };

    this.venues.update(list => list.map(v => {
      if (v.venueId === venueId) {
        return {
          ...v,
          rooms: [...v.rooms, newRoom],
          updatedAt: formatted
        };
      }
      return v;
    }));

    this.showToast('Room has been added.', 'success', 3000, 'Room Registered');
    this.logAction('Room Added', `Added room ${newRoom.name} (Cap: ${newRoom.capacity}) to venue ${venue.name}`, 'info');
    return newRoom;
  }

  updateRoom(venueId: string, roomId: string, roomData: Partial<Room>): void {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.venues.update(list => list.map(v => {
      if (v.venueId === venueId) {
        const updatedRooms = v.rooms.map(r => {
          if (r.roomId === roomId) {
            return {
              ...r,
              ...roomData,
              updatedAt: formatted
            };
          }
          return r;
        });
        return { ...v, rooms: updatedRooms, updatedAt: formatted };
      }
      return v;
    }));

    this.showToast('Room updated successfully.', 'success', 2500, 'Room Updated');
  }

  deactivateRoom(venueId: string, roomId: string): { success: boolean; message: string } {
    const room = this.getRoomById(venueId, roomId);
    if (!room) return { success: false, message: 'Room not found.' };

    this.venues.update(list => list.map(v => {
      if (v.venueId === venueId) {
        return {
          ...v,
          rooms: v.rooms.map(r => r.roomId === roomId ? { ...r, status: 'inactive' } : r)
        };
      }
      return v;
    }));

    this.showToast(`Room "${room.name}" has been deactivated.`, 'error', 3000, 'Room Deactivated');
    return { success: true, message: `Room "${room.name}" deactivated.` };
  }

  reactivateRoom(venueId: string, roomId: string): { success: boolean; message: string } {
    const room = this.getRoomById(venueId, roomId);
    if (!room) return { success: false, message: 'Room not found.' };

    this.venues.update(list => list.map(v => {
      if (v.venueId === venueId) {
        return {
          ...v,
          rooms: v.rooms.map(r => r.roomId === roomId ? { ...r, status: 'active' } : r)
        };
      }
      return v;
    }));

    this.showToast(`Room "${room.name}" has been reactivated.`, 'success', 3000, 'Room Reactivated');
    return { success: true, message: `Room "${room.name}" reactivated.` };
  }

  deleteRoom(venueId: string, roomId: string): { success: boolean; message: string } {
    const room = this.getRoomById(venueId, roomId);
    if (!room) return { success: false, message: 'Room not found.' };

    if (room.usedInClassesCount && room.usedInClassesCount > 0) {
      const msg = `Cannot delete room "${room.name}" because it is referenced in ${room.usedInClassesCount} delivery classes. Deactivate instead to preserve reporting integrity.`;
      this.showToast(msg, 'error', 4500, 'Room Deletion Blocked');
      return { success: false, message: msg };
    }

    this.venues.update(list => list.map(v => {
      if (v.venueId === venueId) {
        return { ...v, rooms: v.rooms.filter(r => r.roomId !== roomId) };
      }
      return v;
    }));

    this.showToast(`Room "${room.name}" deleted.`, 'info', 2500, 'Room Deleted');
    return { success: true, message: 'Room deleted.' };
  }

  checkCapacityGuidance(roomId: string, plannedBatchSize: number): { isOverCapacity: boolean; capacity: number; difference: number; message: string } {
    let targetRoom: Room | undefined;
    for (const v of this.venues()) {
      const found = v.rooms.find(r => r.roomId === roomId);
      if (found) {
        targetRoom = found;
        break;
      }
    }

    if (!targetRoom) {
      return { isOverCapacity: false, capacity: 0, difference: 0, message: '' };
    }

    const capacity = targetRoom.capacity;
    const diff = plannedBatchSize - capacity;
    const isOver = diff > 0;

    const message = isOver
      ? `This room holds ${capacity} trainees. The selected batch has ${plannedBatchSize} (${diff} trainee(s) over room capacity).`
      : `This room holds ${capacity} trainees. The selected batch has ${plannedBatchSize} (within maximum capacity limit).`;

    return {
      isOverCapacity: isOver,
      capacity,
      difference: diff,
      message
    };
  }

  // =========================================================================
  // OFFLINE TRAINING & EMBEDDING MANAGEMENT (Spec 2)
  // =========================================================================
  getOfflineTrainingById(id: string): OfflineTraining | undefined {
    if (!id) return undefined;
    return this.offlineTrainings().find(t => t.id === id || t.trainingId === id || t.code?.toUpperCase() === id.toUpperCase());
  }

  createOfflineTraining(data: Partial<OfflineTraining>): OfflineTraining {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const code = data.code?.trim().toUpperCase() || `OFL-${Date.now().toString().slice(-4)}`;

    const firstVenueRow = data.daySchedules?.[0]?.venues?.[0];
    const resolvedVenueId = firstVenueRow?.venueId || data.venueId || '';
    const resolvedRoomId = firstVenueRow?.roomId || data.roomId || '';
    const resolvedTrainerId = firstVenueRow?.instructorId || data.defaultTrainerId || '';

    const venue = this.getVenueById(resolvedVenueId);
    const room = venue ? venue.rooms.find(r => r.roomId === resolvedRoomId) : undefined;
    const trainer = this.getInstructorById(resolvedTrainerId);

    const passingRule = data.passingRule;
    const derivedCompletionRule = passingRule
      ? (passingRule.attendanceEnabled && passingRule.quizScoreEnabled
          ? 'attended_and_passed'
          : passingRule.quizScoreEnabled
            ? 'passed_only'
            : 'attended_only')
      : (data.completionRule || 'attended_and_passed');

    const newTraining: OfflineTraining = {
      id: `off-${Date.now()}`,
      trainingId: `off-${Date.now()}`,
      code,
      title: data.title?.trim() || 'New In-Person Offline Training',
      description: data.description?.trim() || '',
      category: data.category || data.categoryTags?.[0] || 'Healthcare & Safety',
      categoryTags: data.categoryTags || (data.category ? [data.category, ...(data.tags || [])] : ['Healthcare & Safety']),
      coverImage: data.coverImage,
      tags: data.tags || [],
      prerequisites: data.prerequisites || [],
      competencies: data.competencies || [],
      estimatedDays: data.estimatedDays ?? data.sessionDates?.length ?? 1,
      sessionDates: data.sessionDates || [],
      batches: data.batches || [],
      sharedContentIds: data.sharedContentIds || [],
      daySchedules: data.daySchedules || [],
      passingRule: data.passingRule,
      publishing: data.publishing,
      physicalEntryBadging: data.physicalEntryBadging || '',
      instructorUploads: data.instructorUploads || [],
      sessionAttendance: data.sessionAttendance || [],
      durationDays: data.sessionDates?.length || data.estimatedDays || data.durationDays || 1,
      durationHours: data.durationHours || ((data.sessionDates?.length || 1) * 4),
      sessionMeta: data.sessionMeta || {
        sessionDate: data.sessionDates?.[0] || '',
        startTime: '09:00 AM',
        durationMinutes: ((data.sessionDates?.length || 1) * 240),
        cohortName: data.batches?.[0]?.name || 'Assigned Cohort'
      },
      venueId: resolvedVenueId || (venue ? venue.venueId : ''),
      venueName: firstVenueRow?.venueName || (venue ? venue.name : data.venueName),
      roomId: resolvedRoomId || (room ? room.roomId : ''),
      roomName: firstVenueRow?.roomName || (room ? room.name : data.roomName),
      roomCapacityAtTagging: firstVenueRow?.roomCapacity || (room ? room.capacity : (data.roomCapacityAtTagging || 30)),
      maxCapacity: firstVenueRow?.roomCapacity || (room ? room.capacity : (data.maxCapacity || 30)),
      defaultTrainerId: resolvedTrainerId || (trainer ? trainer.id : ''),
      defaultTrainerName: firstVenueRow?.instructorName || (trainer ? trainer.name : data.defaultTrainerName),
      defaultTrainerEmail: firstVenueRow?.instructorEmail || (trainer ? trainer.email : data.defaultTrainerEmail),
      defaultTrainerAvatar: firstVenueRow?.instructorAvatar || (trainer ? trainer.avatar : data.defaultTrainerAvatar),
      primaryTrainerId: resolvedTrainerId || (trainer ? trainer.id : ''),
      primaryTrainerName: firstVenueRow?.instructorName || (trainer ? trainer.name : data.defaultTrainerName),
      primaryTrainerEmail: firstVenueRow?.instructorEmail || (trainer ? trainer.email : data.defaultTrainerEmail),
      coTrainerIds: data.coTrainerIds || [],
      content: data.content || [],
      assessments: data.assessments || [],
      attendance: data.attendance || {
        required: passingRule ? passingRule.attendanceEnabled : true,
        requiredForCompletion: passingRule ? passingRule.attendanceEnabled : true,
        minimumAttendancePercentage: passingRule?.attendanceEnabled ? 100 : 0
      },
      outputs: data.outputs || { certificateTemplateId: null, badgeTemplateId: null, transcriptEnabled: true },
      completionRule: derivedCompletionRule,
      skillIds: data.skillIds || [],
      status: data.status || 'draft',
      version: 1,
      usedInCount: 0,
      createdBy: this.activeRole(),
      createdAt: formatted,
      updatedAt: formatted
    };
    newTraining.trainingId = newTraining.id;

    this.offlineTrainings.update(list => [newTraining, ...list]);
    this.showToast(
      newTraining.status === 'published' ? 'Offline training published successfully.' : 'Offline training saved as draft.',
      'success',
      3000,
      newTraining.status === 'published' ? 'Training Published' : 'Draft Saved'
    );
    this.logAction('Offline Training Created', `Created offline training "${newTraining.title}" (${newTraining.code})`, 'info');
    return newTraining;
  }

  updateOfflineTraining(id: string, data: Partial<OfflineTraining>): void {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const firstVenueRow = data.daySchedules?.[0]?.venues?.[0];
    let venueName = firstVenueRow?.venueName || data.venueName;
    let roomName = firstVenueRow?.roomName || data.roomName;
    let roomCap = firstVenueRow?.roomCapacity || data.roomCapacityAtTagging;
    const resolvedVenueId = firstVenueRow?.venueId || data.venueId;
    const resolvedRoomId = firstVenueRow?.roomId || data.roomId;

    if (resolvedVenueId && resolvedRoomId) {
      const venue = this.getVenueById(resolvedVenueId);
      const room = venue?.rooms.find(r => r.roomId === resolvedRoomId);
      if (venue && !venueName) venueName = venue.name;
      if (room && !roomName) {
        roomName = room.name;
        roomCap = room.capacity;
      }
    }

    const resolvedTrainerId = firstVenueRow?.instructorId || data.defaultTrainerId;
    let trainerName = firstVenueRow?.instructorName || data.defaultTrainerName;
    let trainerEmail = firstVenueRow?.instructorEmail || data.defaultTrainerEmail;
    let trainerAvatar = firstVenueRow?.instructorAvatar || data.defaultTrainerAvatar;
    if (resolvedTrainerId) {
      const inst = this.getInstructorById(resolvedTrainerId);
      if (inst) {
        trainerName = trainerName || inst.name;
        trainerEmail = trainerEmail || inst.email;
        trainerAvatar = trainerAvatar || inst.avatar;
      }
    }

    this.offlineTrainings.update(list => list.map(t => {
      if (t.id === id || t.trainingId === id) {
        const passingRule = data.passingRule ?? t.passingRule;
        const derivedCompletionRule = passingRule
          ? (passingRule.attendanceEnabled && passingRule.quizScoreEnabled
              ? 'attended_and_passed'
              : passingRule.quizScoreEnabled
                ? 'passed_only'
                : 'attended_only')
          : (data.completionRule || t.completionRule);

        return {
          ...t,
          ...data,
          venueId: resolvedVenueId || t.venueId,
          roomId: resolvedRoomId || t.roomId,
          venueName: venueName || t.venueName,
          roomName: roomName || t.roomName,
          roomCapacityAtTagging: roomCap || t.roomCapacityAtTagging,
          maxCapacity: roomCap || t.maxCapacity,
          defaultTrainerId: resolvedTrainerId || t.defaultTrainerId,
          defaultTrainerName: trainerName || t.defaultTrainerName,
          defaultTrainerEmail: trainerEmail || t.defaultTrainerEmail,
          defaultTrainerAvatar: trainerAvatar || t.defaultTrainerAvatar,
          primaryTrainerId: resolvedTrainerId || t.primaryTrainerId,
          primaryTrainerName: trainerName || t.primaryTrainerName,
          primaryTrainerEmail: trainerEmail || t.primaryTrainerEmail,
          completionRule: derivedCompletionRule,
          durationDays: data.sessionDates?.length || data.estimatedDays || t.durationDays,
          updatedAt: formatted
        };
      }
      return t;
    }));

    this.showToast('Offline training updated successfully.', 'success', 2500, 'Training Updated');
  }

  publishOfflineTraining(id: string): { success: boolean; message: string } {
    const training = this.getOfflineTrainingById(id);
    if (!training) return { success: false, message: 'Offline training not found.' };

    const hasStructuredSchedule = !!(training.daySchedules && training.daySchedules.length > 0);
    if (hasStructuredSchedule) {
      const missingVenue = training.daySchedules!.some(d => !d.venues || d.venues.length === 0);
      if (missingVenue) {
        const msg = 'Publishing blocked: Every scheduled day must have at least one venue assigned.';
        this.showToast(msg, 'error', 4000, 'Incomplete Schedule');
        return { success: false, message: msg };
      }
    } else if (!training.venueId) {
      const msg = 'Publishing blocked: A physical Venue is required for an in-person offline training.';
      this.showToast(msg, 'error', 4000, 'Missing Venue');
      return { success: false, message: msg };
    }

    if (training.passingRule && !training.passingRule.attendanceEnabled && !training.passingRule.quizScoreEnabled) {
      const msg = 'Publishing blocked: Select at least one passing rule (Attendance or Minimum Quiz Score).';
      this.showToast(msg, 'error', 4000, 'Missing Passing Rule');
      return { success: false, message: msg };
    }

    this.offlineTrainings.update(list => list.map(t => (t.id === id || t.trainingId === id || t.code?.toUpperCase() === id.toUpperCase()) ? { ...t, status: 'published' } : t));
    this.showToast('Offline training has been published successfully.', 'success', 3500, 'Published');
    this.logAction('Offline Training Published', `Published offline training ${training.title}`, 'info');
    return { success: true, message: 'Offline training has been published successfully.' };
  }

  deactivateOfflineTraining(id: string): { success: boolean; message: string } {
    const training = this.getOfflineTrainingById(id);
    if (!training) return { success: false, message: 'Offline training not found.' };

    this.offlineTrainings.update(list => list.map(t => (t.id === id || t.trainingId === id || t.code?.toUpperCase() === id.toUpperCase()) ? { ...t, status: 'inactive' } : t));
    this.showToast(`"${training.title}" has been deactivated.`, 'error', 3500, 'Training Deactivated');
    this.logAction('Offline Training Deactivated', `Deactivated ${training.title}. Not embeddable in new learning; existing embeddings retained.`, 'warning');
    return { success: true, message: `Offline training "${training.title}" deactivated.` };
  }

  reactivateOfflineTraining(id: string): { success: boolean; message: string } {
    const training = this.getOfflineTrainingById(id);
    if (!training) return { success: false, message: 'Offline training not found.' };

    this.offlineTrainings.update(list => list.map(t => (t.id === id || t.trainingId === id || t.code?.toUpperCase() === id.toUpperCase()) ? { ...t, status: 'published' } : t));
    this.showToast(`"${training.title}" has been reactivated.`, 'success', 3000, 'Training Reactivated');
    return { success: true, message: `Offline training reactivated.` };
  }

  duplicateOfflineTraining(id: string): OfflineTraining {
    const source = this.getOfflineTrainingById(id);
    if (!source) throw new Error('Source training not found');

    return this.createOfflineTraining({
      ...source,
      code: `${source.code}-COPY`,
      title: `${source.title} (Copy)`,
      status: 'draft'
    });
  }

  deleteOfflineTraining(id: string): { success: boolean; message: string } {
    const training = this.getOfflineTrainingById(id);
    if (!training) return { success: false, message: 'Offline training not found.' };

    if (training.usedInCount && training.usedInCount > 0) {
      const msg = `Cannot delete "${training.title}" because it is embedded in ${training.usedInCount} active course/phase/plan(s). Deactivate it instead.`;
      this.showToast(msg, 'error', 4500, 'Deletion Blocked');
      return { success: false, message: msg };
    }

    this.offlineTrainings.update(list => list.filter(t => t.id !== id && t.trainingId !== id && t.code?.toUpperCase() !== id.toUpperCase()));
    this.showToast('Offline training deleted.', 'info', 2500, 'Training Deleted');
    return { success: true, message: 'Offline training deleted.' };
  }

  embedOfflineTraining(embeddingData: Omit<OfflineTrainingEmbedding, 'embeddingId' | 'embeddedAt'>): OfflineTrainingEmbedding {
    const training = this.getOfflineTrainingById(embeddingData.offlineTrainingId);
    if (!training) throw new Error('Offline training not found');

    const trainer = this.getInstructorById(embeddingData.effectiveTrainerId) || 
                    this.getInstructorById(training.defaultTrainerId);

    const isOverridden = embeddingData.effectiveTrainerId !== training.defaultTrainerId;

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newEmbedding: OfflineTrainingEmbedding = {
      embeddingId: `embed-${Date.now()}`,
      offlineTrainingId: training.id,
      offlineTrainingVersion: training.version,
      hostType: embeddingData.hostType,
      hostId: embeddingData.hostId,
      hostTitle: embeddingData.hostTitle,
      effectiveTrainerId: trainer ? trainer.id : training.defaultTrainerId,
      effectiveTrainerName: trainer ? trainer.name : (training.defaultTrainerName || 'Assigned Trainer'),
      effectiveTrainerEmail: trainer ? trainer.email : training.defaultTrainerEmail,
      effectiveTrainerAvatar: trainer ? trainer.avatar : training.defaultTrainerAvatar,
      trainerOverridden: isOverridden,
      customSessionDate: embeddingData.customSessionDate,
      customSessionTime: embeddingData.customSessionTime,
      embeddedBy: this.activeRole(),
      embeddedAt: formatted
    };

    this.offlineTrainingEmbeddings.update(list => [newEmbedding, ...list]);
    this.offlineTrainings.update(list => list.map(t => t.id === training.id ? { ...t, usedInCount: (t.usedInCount || 0) + 1 } : t));

    this.showToast(`Offline training embedded into ${embeddingData.hostType}.`, 'success', 2500, 'Component Embedded');
    return newEmbedding;
  }

  overrideEmbeddingTrainer(embeddingId: string, newTrainerId: string): void {
    const newTrainer = this.getInstructorById(newTrainerId);
    if (!newTrainer) {
      this.showToast('Selected instructor not found.', 'error', 3000);
      return;
    }

    this.offlineTrainingEmbeddings.update(list => list.map(emb => {
      if (emb.embeddingId === embeddingId) {
        return {
          ...emb,
          effectiveTrainerId: newTrainer.id,
          effectiveTrainerName: newTrainer.name,
          effectiveTrainerEmail: newTrainer.email,
          effectiveTrainerAvatar: newTrainer.avatar,
          trainerOverridden: true
        };
      }
      return emb;
    }));

    this.showToast(`Trainer updated for this embedding to ${newTrainer.name}.`, 'success', 3000, 'Trainer Overridden');
  }

  saveOfflineManualMarks(embeddingId: string, traineeId: string, assessmentRef: string, mark: number, maxMark: number, remark?: string): void {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.offlineTraineeResults.update(results => {
      const existing = results.find(r => r.embeddingId === embeddingId && r.traineeId === traineeId);
      if (existing) {
        const marks = existing.manualMarks.filter(m => m.assessmentRef !== assessmentRef);
        marks.push({
          assessmentRef,
          mark,
          maxMark,
          remark,
          enteredBy: this.activeRole(),
          enteredAt: formatted
        });

        const overallPct = Math.round((marks.reduce((sum, m) => sum + (m.mark / m.maxMark * 100), 0)) / marks.length);
        const passed = overallPct >= 60 && existing.attendance.status === 'present';

        return results.map(r => r.embeddingId === embeddingId && r.traineeId === traineeId ? {
          ...r,
          manualMarks: marks,
          overallScore: overallPct,
          passed,
          completed: passed,
          updatedAt: formatted
        } : r);
      } else {
        // Create new trainee result entry
        const user = this.users().find(u => u.id === traineeId);
        const newResult: OfflineTraineeResult = {
          traineeId,
          traineeName: user ? user.name : 'Enrolled Trainee',
          traineeEmail: user ? user.email : 'trainee@onelms.com',
          traineeAvatar: user ? user.avatar : undefined,
          embeddingId,
          offlineTrainingId: '',
          manualMarks: [{
            assessmentRef,
            mark,
            maxMark,
            remark,
            enteredBy: this.activeRole(),
            enteredAt: formatted
          }],
          attendance: { status: 'present', markedBy: this.activeRole(), markedAt: formatted },
          overallScore: Math.round((mark / maxMark) * 100),
          completed: (mark / maxMark) >= 0.6,
          passed: (mark / maxMark) >= 0.6,
          updatedAt: formatted
        };
        return [...results, newResult];
      }
    });

    this.showToast('Marks have been saved.', 'success', 2500, 'Gradebook Updated');
  }

  saveOfflineAttendance(embeddingId: string, traineeId: string, status: AttendanceStatus, remarks?: string): void {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    this.offlineTraineeResults.update(results => {
      const existing = results.find(r => r.embeddingId === embeddingId && r.traineeId === traineeId);
      if (existing) {
        return results.map(r => r.embeddingId === embeddingId && r.traineeId === traineeId ? {
          ...r,
          attendance: { status, markedBy: this.activeRole(), markedAt: formatted, remarks },
          updatedAt: formatted
        } : r);
      } else {
        const user = this.users().find(u => u.id === traineeId);
        const newResult: OfflineTraineeResult = {
          traineeId,
          traineeName: user ? user.name : 'Enrolled Trainee',
          traineeEmail: user ? user.email : 'trainee@onelms.com',
          traineeAvatar: user ? user.avatar : undefined,
          embeddingId,
          offlineTrainingId: '',
          manualMarks: [],
          attendance: { status, markedBy: this.activeRole(), markedAt: formatted, remarks },
          completed: status === 'present',
          passed: status === 'present',
          updatedAt: formatted
        };
        return [...results, newResult];
      }
    });

    this.showToast('Attendance has been recorded.', 'success', 2500, 'Attendance Logged');
  }

  // =========================================================================
  // INSTRUCTOR DELIVERY WORKSPACE ACTIONS (OT-14)
  // =========================================================================
  addInstructorOfflineUpload(
    trainingId: string,
    material: Omit<InstructorUploadedMaterial, 'id' | 'uploadedAt'>
  ): void {
    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const entry: InstructorUploadedMaterial = {
      ...material,
      id: `upl-${Date.now()}`,
      uploadedAt: formatted
    };
    this.offlineTrainings.update(list => list.map(t => {
      if (t.id === trainingId || t.trainingId === trainingId) {
        return { ...t, instructorUploads: [entry, ...(t.instructorUploads || [])] };
      }
      return t;
    }));
    this.showToast(`Uploaded "${material.title}" to this training.`, 'success', 2800, 'Material Uploaded');
  }

  removeInstructorOfflineUpload(trainingId: string, uploadId: string): void {
    this.offlineTrainings.update(list => list.map(t => {
      if (t.id === trainingId || t.trainingId === trainingId) {
        return { ...t, instructorUploads: (t.instructorUploads || []).filter(u => u.id !== uploadId) };
      }
      return t;
    }));
    this.showToast('Uploaded material removed.', 'info', 2200);
  }

  addWalkInTraineeToOfflineTraining(
    trainingId: string,
    batchId: string,
    member: OfflineBatchMember
  ): boolean {
    const training = this.getOfflineTrainingById(trainingId);
    if (!training) return false;
    const batches = training.batches || [];
    const targetBatch = batches.find(b => b.id === batchId) || batches[0];
    if (!targetBatch) return false;

    const alreadyInBatch = targetBatch.members.some(
      m => m.email.toLowerCase() === member.email.toLowerCase() || m.userId === member.userId
    );
    if (alreadyInBatch) {
      this.showToast(`${member.name} is already assigned to ${targetBatch.name}.`, 'warning', 3000, 'Already Assigned');
      return false;
    }

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    this.offlineTrainings.update(list => list.map(t => {
      if (t.id === trainingId || t.trainingId === trainingId) {
        const updatedBatches = (t.batches || []).map(b =>
          b.id === targetBatch.id ? { ...b, members: [...b.members, { ...member, addedAt: formatted }] } : b
        );
        return { ...t, batches: updatedBatches };
      }
      return t;
    }));

    // Also ensure a trainee result row exists so attendance/marks can be recorded immediately
    this.offlineTraineeResults.update(results => {
      const exists = results.some(
        r => (r.offlineTrainingId === training.id || r.offlineTrainingId === training.trainingId) && r.traineeId === member.userId
      );
      if (exists) return results;
      const newRes: OfflineTraineeResult = {
        traineeId: member.userId,
        resultId: `${member.userId}-${training.id}`,
        traineeName: member.name,
        traineeEmail: member.email,
        traineeAvatar: member.avatar,
        embeddingId: `embed-${training.id}`,
        offlineTrainingId: training.id,
        batchId: targetBatch.id,
        batchName: targetBatch.name,
        manualMarks: [],
        attendance: { status: 'present', markedBy: this.activeUser().name, markedAt: formatted, remarks: 'Added on-site by instructor' },
        completed: false,
        passed: false,
        updatedAt: formatted
      };
      return [...results, newRes];
    });

    this.showToast(`Added ${member.name} to ${targetBatch.name}.`, 'success', 2800, 'Trainee Added');
    return true;
  }

  saveOfflineSessionAttendance(
    trainingId: string,
    records: Array<{
      traineeId: string;
      traineeName: string;
      traineeEmail: string;
      dayDate: string;
      venueId?: string;
      status: AttendanceStatus;
      remarks?: string;
    }>
  ): void {
    const training = this.getOfflineTrainingById(trainingId);
    if (!training || records.length === 0) return;

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const marker = this.activeUser().name || 'Instructor';

    this.offlineTrainings.update(list => list.map(t => {
      if (t.id === training.id || t.trainingId === training.id) {
        const existing = [...(t.sessionAttendance || [])];
        for (const rec of records) {
          const idx = existing.findIndex(e => e.traineeId === rec.traineeId && e.dayDate === rec.dayDate);
          const nextEntry: OfflineSessionAttendanceRecord = {
            traineeId: rec.traineeId,
            traineeName: rec.traineeName,
            traineeEmail: rec.traineeEmail,
            dayDate: rec.dayDate,
            venueId: rec.venueId,
            status: rec.status,
            remarks: rec.remarks,
            markedBy: marker,
            markedAt: formatted
          };
          if (idx >= 0) existing[idx] = nextEntry;
          else existing.push(nextEntry);
        }
        return { ...t, sessionAttendance: existing };
      }
      return t;
    }));

    // Sync overall attendance status on offlineTraineeResults
    const passMark = training.passingRule?.passMarkPercent ?? 70;
    const quizRequired = training.passingRule?.quizScoreEnabled ?? false;

    this.offlineTraineeResults.update(results => {
      const updated = [...results];
      for (const rec of records) {
        const idx = updated.findIndex(r => r.offlineTrainingId === training.id && r.traineeId === rec.traineeId);
        const isPresent = rec.status === 'present' || rec.status === 'late';
        if (idx >= 0) {
          const cur = updated[idx];
          const scoreOk = !quizRequired || (cur.overallScore ?? 0) >= passMark;
          const passed = isPresent && scoreOk;
          updated[idx] = {
            ...cur,
            attendance: { status: rec.status, markedBy: marker, markedAt: formatted, remarks: rec.remarks },
            passed,
            completed: passed,
            updatedAt: formatted
          };
        } else {
          const passed = isPresent && !quizRequired;
          updated.push({
            traineeId: rec.traineeId,
            resultId: `${rec.traineeId}-${training.id}`,
            traineeName: rec.traineeName,
            traineeEmail: rec.traineeEmail,
            embeddingId: `embed-${training.id}`,
            offlineTrainingId: training.id,
            manualMarks: [],
            attendance: { status: rec.status, markedBy: marker, markedAt: formatted, remarks: rec.remarks },
            passed,
            completed: passed,
            updatedAt: formatted
          });
        }
      }
      return updated;
    });

    this.showToast(`Saved attendance for ${records.length} trainee record(s).`, 'success', 2800, 'Attendance Saved');
  }

  saveOfflineMarksBatch(
    trainingId: string,
    assessmentRef: string,
    records: Array<{
      traineeId: string;
      traineeName: string;
      traineeEmail: string;
      mark: number;
      maxMark: number;
      remark?: string;
    }>
  ): void {
    const training = this.getOfflineTrainingById(trainingId);
    if (!training || records.length === 0) return;

    const now = new Date();
    const formatted = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const marker = this.activeUser().name || 'Instructor';
    const passMark = training.passingRule?.passMarkPercent ?? 70;
    const attendanceRequired = training.passingRule?.attendanceEnabled ?? false;

    this.offlineTraineeResults.update(results => {
      const updated = [...results];
      for (const rec of records) {
        const pct = Math.round((rec.mark / Math.max(1, rec.maxMark)) * 100);
        const idx = updated.findIndex(r => r.offlineTrainingId === training.id && r.traineeId === rec.traineeId);
        const markEntry = {
          assessmentRef,
          mark: rec.mark,
          maxMark: rec.maxMark,
          remark: rec.remark,
          enteredBy: marker,
          enteredAt: formatted
        };
        if (idx >= 0) {
          const cur = updated[idx];
          const nextMarks = [...cur.manualMarks.filter(m => m.assessmentRef !== assessmentRef), markEntry];
          const avgPct = Math.round(nextMarks.reduce((s, m) => s + (m.mark / Math.max(1, m.maxMark)) * 100, 0) / nextMarks.length);
          const attOk = !attendanceRequired || cur.attendance.status === 'present' || cur.attendance.status === 'late';
          const passed = avgPct >= passMark && attOk;
          updated[idx] = {
            ...cur,
            manualMarks: nextMarks,
            overallScore: avgPct,
            passed,
            completed: passed,
            updatedAt: formatted
          };
        } else {
          const passed = pct >= passMark && !attendanceRequired;
          updated.push({
            traineeId: rec.traineeId,
            resultId: `${rec.traineeId}-${training.id}`,
            traineeName: rec.traineeName,
            traineeEmail: rec.traineeEmail,
            embeddingId: `embed-${training.id}`,
            offlineTrainingId: training.id,
            manualMarks: [markEntry],
            attendance: { status: 'present', markedBy: marker, markedAt: formatted },
            overallScore: pct,
            passed,
            completed: passed,
            updatedAt: formatted
          });
        }
      }
      return updated;
    });

    this.showToast(`Saved scores for ${records.length} trainee record(s).`, 'success', 2800, 'Mark Sheet Saved');
  }

  // =========================================================================
  // LANDING PAGE BUILDER STATE & ACTIONS (Multi-Tenant LMS Scope)
  // =========================================================================
  landingPages = signal<Record<string, LandingPageConfig>>({});

  activeLandingPage = computed<LandingPageConfig>(() => {
    const curLms = this.activeLms();
    const curTenant = this.activeTenant();
    const lmsId = curLms?.id || curTenant?.id || 'default';
    const store = this.landingPages();

    if (store[lmsId]) {
      return store[lmsId];
    }

    // Auto-inherit branding attributes from active LMS and Tenant
    const defaultPage = createDefaultLandingPage(
      lmsId,
      curTenant?.id || 'tenant-1',
      curLms?.basicInfo?.lmsName || curTenant?.name || 'BRAC Learning Management Portal',
      curLms?.branding?.tagline || curTenant?.branding?.tagline || 'Accredited Workforce Learning & Certifications',
      curLms?.branding?.logoUrl || curLms?.basicInfo?.logo?.url || curTenant?.branding?.logoUrl || '',
      curLms?.branding?.primaryColor || curTenant?.branding?.primaryColor || '#EC008C',
      curLms?.branding?.accentColor || curTenant?.branding?.accentColor || '#005b94'
    );

    return defaultPage;
  });

  getLandingPageForLms(lmsId: string): LandingPageConfig {
    const published = LocalPersistenceRepository.getPublishedLandingPage(lmsId);
    if (published) {
      return published;
    }

    const store = this.landingPages();
    if (store[lmsId]) {
      return store[lmsId];
    }

    const targetLms = this.lmsInstances().find(l => l.id === lmsId);
    const targetTenant = this.tenants().find(t => t.id === targetLms?.organizationId || t.id === lmsId) || this.activeTenant();

    const created = createDefaultLandingPage(
      lmsId,
      targetTenant?.id || 'tenant-1',
      'LLD LMS',
      'Learn Today. Lead Tomorrow. Practical skills and leadership pathways for BRAC.',
      targetLms?.branding?.logoUrl || targetLms?.basicInfo?.logo?.url || targetTenant?.branding?.logoUrl || '',
      '#EC008C',
      '#005b94'
    );

    created.status = 'Published';
    LocalPersistenceRepository.savePublishedLandingPage(created);
    LocalPersistenceRepository.saveDraftLandingPage(created);
    this.landingPages.update(s => ({ ...s, [lmsId]: created }));
    return created;
  }

  saveLandingPage(config: LandingPageConfig): void {
    if (!config || !config.lmsId) return;
    const author = this.activeUser()?.name || 'System Admin';
    const updated: LandingPageConfig = {
      ...config,
      status: 'Draft',
      lastUpdatedBy: author,
      lastUpdatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };

    LocalPersistenceRepository.saveDraftLandingPage(updated);
    this.landingPages.update(s => ({ ...s, [config.lmsId]: updated }));
    this.logAction('Landing Page Draft Saved', `Saved Landing Page configuration draft for ${config.lmsName}`, 'info');
    this.showToast(`Landing page draft saved for ${config.lmsName}`, 'success', 2500, 'Draft Saved');
  }

  publishLandingPageConfig(config: LandingPageConfig): void {
    if (!config || !config.lmsId) return;
    const newVer = Math.round(((config.version || 1) + 0.1) * 10) / 10;
    const author = this.activeUser()?.name || 'System Admin';
    const published: LandingPageConfig = {
      ...config,
      status: 'Published',
      version: newVer,
      lastUpdatedBy: author,
      lastUpdatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };

    LocalPersistenceRepository.savePublishedLandingPage(published);
    LocalPersistenceRepository.saveDraftLandingPage(published);
    this.landingPages.update(s => ({ ...s, [config.lmsId]: published }));
    this.logAction('Landing Page Published Live', `Published Landing Page v${newVer} for ${config.lmsName}`, 'success');
    this.showToast(`Landing page for ${config.lmsName} is now live! (v${newVer})`, 'success', 4000, 'Page Published');
  }

  resetLandingPageForLms(lmsId: string): LandingPageConfig {
    const targetLms = this.lmsInstances().find(l => l.id === lmsId);
    const targetTenant = this.tenants().find(t => t.id === targetLms?.organizationId || t.id === lmsId) || this.activeTenant();

    const fresh = createDefaultLandingPage(
      lmsId,
      targetTenant?.id || 'tenant-1',
      targetLms?.basicInfo?.lmsName || targetTenant?.name || 'Enterprise LMS Academy',
      targetLms?.branding?.tagline || targetTenant?.branding?.tagline || 'Accredited Workforce Learning & Certifications',
      targetLms?.branding?.logoUrl || targetLms?.basicInfo?.logo?.url || targetTenant?.branding?.logoUrl || '',
      targetLms?.branding?.primaryColor || targetTenant?.branding?.primaryColor || '#EC008C',
      targetLms?.branding?.accentColor || targetTenant?.branding?.accentColor || '#005b94'
    );

    fresh.status = 'Published';
    LocalPersistenceRepository.savePublishedLandingPage(fresh);
    LocalPersistenceRepository.saveDraftLandingPage(fresh);
    this.landingPages.update(s => ({ ...s, [lmsId]: fresh }));
    this.showToast(`Landing page reset to LMS branding preset for ${fresh.lmsName}`, 'info', 3000, 'Reset Complete');
    return fresh;
  }
}








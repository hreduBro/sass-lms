import { UserRole } from './lms.model';
import { SAMPLE_SIGNATURE_IMAGES } from './signatory.model';

export type CertificateOrientation = 'landscape' | 'portrait';
// CT-02: Standard sizes only for selection; 'Custom' retained in union solely for legacy saved templates
export type StandardCertificatePaperSize = 'A4' | 'Letter' | 'A3';
export type CertificatePaperSize = StandardCertificatePaperSize | 'Custom';
export type CertificateSharingLevel = 'private' | 'lms' | 'organization';
export type CertificateTemplateStatus = 'draft' | 'published' | 'archived';
export type CertificateType = 'Completion' | 'Achievement' | 'Participation' | 'Merit' | 'Professional' | 'Compliance';
export type ElementOverflowMode = 'fit' | 'wrap' | 'truncate';
export type CanvasElementKind = 'placeholder' | 'static-text' | 'image' | 'qr';

// CT-06 / CT-07: Fixed Slot-Based Layout Architecture
export type CertificateSlotId = 'header' | 'body' | 'curriculum_block' | 'signatures' | 'footer';

// CT-08: Dynamic resolution level for the fixed Curriculum Name Block
export type CertificateCurriculumLevel = 'course' | 'phase' | 'plan';

// CT-09: Picture element types
export type CertificatePictureType = 'signature' | 'logo';

export interface CertificateTextStyle {
  fontFamily: string;
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
}

export interface CertificatePictureElement {
  id: string;
  imageType: CertificatePictureType;  // 'signature' | 'logo'
  imageUrl: string;                   // Uploaded file data URL or signatory graphic URL
  fileName?: string;
  mime?: string;
  sizeBytes?: number;
  label?: string;                     // Optional — e.g. name & title printed under a signature
  signatoryId?: string;               // Optional link to Signatory Repository record
  size?: 'sm' | 'md' | 'lg';
}

export interface CertificateSlotLayout {
  header: {
    eyebrow?: string;
    title: string;
    eyebrowStyle: CertificateTextStyle;
    titleStyle: CertificateTextStyle;
    logos: CertificatePictureElement[]; // imageType === 'logo'
  };
  body: {
    leadIn: string;
    leadInStyle: CertificateTextStyle;
    recipientToken: '{{trainee_name}}';
    recipientStyle: CertificateTextStyle;
    showGrade: boolean;
    gradeStyle: CertificateTextStyle;
  };
  curriculumBlock: {
    // CT-08: Fixed, non-removable block in every template — resolves to Course, Phase, or Plan name at issue time
    readonly locked: true;
    leadInText: string;
    leadInStyle: CertificateTextStyle;
    token: '{{curriculum_name}}';
    nameStyle: CertificateTextStyle;
    trailingText?: string;
  };
  signatures: {
    items: CertificatePictureElement[]; // imageType === 'signature'
    showIssueDate: boolean;
    issueDateLabel: string;
    showCompletionDate: boolean;
    completionDateLabel: string;
    showTrainerName: boolean;
    trainerNameLabel: string;
    labelStyle: CertificateTextStyle;
  };
  footer: {
    showSerial: boolean;
    showVerificationQr: boolean;
    showLmsName: boolean;
    showOrganizationName: boolean;
    customNote?: string;
    style: CertificateTextStyle;
  };
}

export interface CanvasElementStyle {
  fontFamily: string;
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  align: 'left' | 'center' | 'right';
  overflow: ElementOverflowMode;
  lineHeight?: number;
  letterSpacing?: number;
}

export interface CanvasElement {
  id: string;
  kind: CanvasElementKind;
  token?: string;
  text?: string;
  imageUrl?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  z: number;
  style: CanvasElementStyle;
}

export interface CertificateCanvasConfig {
  widthPx: number;
  heightPx: number;
  referenceDpi: number;
}

export interface CertificateBackground {
  fileUrl: string;
  fileName?: string;
  mime?: string;
  sizeBytes?: number;
  widthPx?: number;
  heightPx?: number;
}

export interface CertificateSharingConfig {
  level: CertificateSharingLevel;
  lmsId?: string;
  lmsName?: string;
  organizationId?: string;
  organizationName?: string;
}

export interface CertificateTemplate {
  id: string;
  name: string;                             // max 99 chars
  description?: string;                     // max 255 chars
  type?: CertificateType;                   // Deprecated (CT-05): retained optional for legacy compatibility
  orientation: CertificateOrientation;      // landscape | portrait
  paperSize: CertificatePaperSize;          // Standard: A4 | Letter | A3 (legacy Custom supported read-only)
  canvas: CertificateCanvasConfig;
  background?: CertificateBackground;       // CT-04: Upload only; empty/undefined renders plain background
  slotLayout?: CertificateSlotLayout;       // CT-06..CT-09: Fixed 5-slot layout configuration
  elements: CanvasElement[];                // Derived compatibility projection
  sharing?: CertificateSharingConfig;       // Deprecated (CT-03): retained optional for legacy compatibility
  status: CertificateTemplateStatus;        // draft | published | archived
  version: number;
  creationStatus?: 'draft' | 'saved';
  lastCompletedStep?: 'background-details' | 'designer' | 'preview';
  createdBy: string;
  createdById?: string;
  createdAt: string;
  updatedAt: string;
  usageCount: number;
  mappedElementCount?: number;
  previewThumbnail?: string;
  signatories?: any[];
}

export interface StandardPaperSizeOption {
  value: StandardCertificatePaperSize;
  label: string;
  dimensionsLabel: string;
  landscapePx: string;
  portraitPx: string;
}

export const STANDARD_PAPER_SIZES: StandardPaperSizeOption[] = [
  {
    value: 'A4',
    label: 'A4 Standard',
    dimensionsLabel: '210 × 297 mm (300 DPI)',
    landscapePx: '3508 × 2480 px',
    portraitPx: '2480 × 3508 px'
  },
  {
    value: 'Letter',
    label: 'US Letter',
    dimensionsLabel: '8.5 × 11 in (300 DPI)',
    landscapePx: '3300 × 2550 px',
    portraitPx: '2550 × 3300 px'
  },
  {
    value: 'A3',
    label: 'A3 Large Format',
    dimensionsLabel: '297 × 420 mm (300 DPI)',
    landscapePx: '4960 × 3508 px',
    portraitPx: '3508 × 4960 px'
  }
];

export const CURRICULUM_LEVEL_SAMPLES: Record<CertificateCurriculumLevel, { label: string; shortLabel: string; icon: string; sample: string }> = {
  course: {
    label: 'Course Name',
    shortLabel: 'Course',
    icon: 'school',
    sample: 'BRAC Microfinance Operations & Client Protection Principles'
  },
  phase: {
    label: 'Phase Name',
    shortLabel: 'Phase',
    icon: 'timeline',
    sample: 'Phase 1: Grassroots VO Facilitation & Field Ethics'
  },
  plan: {
    label: 'Plan Name',
    shortLabel: 'Plan',
    icon: 'assignment',
    sample: '2026 Microfinance Branch Operations Certification Plan'
  }
};

export interface PlaceholderTokenDef {
  key: string;
  label: string;
  category: 'Recipient' | 'Organization' | 'Dates & ID' | 'Assessment' | 'Authorities' | 'Verification';
  sampleValue: string;
  description: string;
  icon: string;
  defaultStyle?: Partial<CanvasElementStyle>;
}

// CT-08: Separate Course Name, Plan Name, and Phase Name tokens removed; replaced by the fixed non-removable Curriculum Name Block ({{curriculum_name}})
export const PLACEHOLDER_TOKENS: PlaceholderTokenDef[] = [
  {
    key: '{{trainee_name}}',
    label: 'Recipient / Trainee Name',
    category: 'Recipient',
    sampleValue: 'Ayesha Rahman',
    description: 'Full legal name of the enrolled trainee / learner',
    icon: 'person',
    defaultStyle: { fontSizePt: 30, bold: true, align: 'center', color: '#0f172a' }
  },
  {
    key: '{{lms_name}}',
    label: 'LMS Name',
    category: 'Organization',
    sampleValue: 'BRAC Microfinance Learning Hub',
    description: 'Name of the issuing LMS workspace',
    icon: 'layers',
    defaultStyle: { fontSizePt: 11, bold: false, align: 'center', color: '#64748b' }
  },
  {
    key: '{{organization_name}}',
    label: 'Organization Name',
    category: 'Organization',
    sampleValue: 'BRAC',
    description: 'Owning organization / tenant name',
    icon: 'corporate_fare',
    defaultStyle: { fontSizePt: 12, bold: true, align: 'center', color: '#0f172a' }
  },
  {
    key: '{{completion_date}}',
    label: 'Completion Date',
    category: 'Dates & ID',
    sampleValue: '18/08/2026',
    description: 'Date when the course, phase, or plan was marked completed',
    icon: 'calendar_month',
    defaultStyle: { fontSizePt: 11, bold: false, align: 'center', color: '#475569' }
  },
  {
    key: '{{issue_date}}',
    label: 'Issue Date',
    category: 'Dates & ID',
    sampleValue: '31/08/2026',
    description: 'Date when certificate was issued',
    icon: 'today',
    defaultStyle: { fontSizePt: 11, bold: false, align: 'center', color: '#475569' }
  },
  {
    key: '{{certificate_serial}}',
    label: 'Certificate ID / Serial',
    category: 'Dates & ID',
    sampleValue: 'BRAC-CERT-2026-98214',
    description: 'System-generated unique credential serial',
    icon: 'badge',
    defaultStyle: { fontSizePt: 9, bold: false, align: 'center', color: '#64748b' }
  },
  {
    key: '{{grade}}',
    label: 'Grade / Score',
    category: 'Assessment',
    sampleValue: '96.5% (Distinction)',
    description: 'Evaluated score or letter grade',
    icon: 'grade',
    defaultStyle: { fontSizePt: 13, bold: true, align: 'center', color: '#059669' }
  },
  {
    key: '{{trainer_name}}',
    label: 'Trainer / Instructor Name',
    category: 'Authorities',
    sampleValue: 'Tanvir Hossain',
    description: 'Name of the lead instructor / trainer',
    icon: 'supervisor_account',
    defaultStyle: { fontSizePt: 12, bold: true, align: 'center', color: '#1e293b' }
  },
  {
    key: '{{verification_qr}}',
    label: 'QR / Verification Code',
    category: 'Verification',
    sampleValue: 'https://verify.onelms.net/cert/BRAC-CERT-2026-98214',
    description: 'Dynamic scannable QR verification code',
    icon: 'qr_code_2',
    defaultStyle: { fontSizePt: 10, bold: false, align: 'center', color: '#0f172a' }
  }
];

export const SUPPORTED_FONTS = [
  { name: 'Cinzel (Classical Serif)', value: "'Cinzel', serif" },
  { name: 'Playfair Display (Elegant Serif)', value: "'Playfair Display', Georgia, serif" },
  { name: 'Merriweather (Formal Editorial)', value: "'Merriweather', serif" },
  { name: 'Plus Jakarta Sans (Modern Clean)', value: "'Plus Jakarta Sans', sans-serif" },
  { name: 'Inter (High-Legibility Sans)', value: "'Inter', sans-serif" },
  { name: 'Montserrat (Geometric Display)', value: "'Montserrat', sans-serif" },
  { name: 'Great Vibes (Calligraphic Script)', value: "'Great Vibes', cursive" },
  { name: 'Courier Prime (Monospace)', value: "'Courier Prime', monospace" }
];

export const CANVAS_SIZE_MAP: Record<CertificatePaperSize, Record<CertificateOrientation, { widthPx: number; heightPx: number }>> = {
  'A4': {
    landscape: { widthPx: 3508, heightPx: 2480 },
    portrait: { widthPx: 2480, heightPx: 3508 }
  },
  'Letter': {
    landscape: { widthPx: 3300, heightPx: 2550 },
    portrait: { widthPx: 2550, heightPx: 3300 }
  },
  'A3': {
    landscape: { widthPx: 4960, heightPx: 3508 },
    portrait: { widthPx: 3508, heightPx: 4960 }
  },
  'Custom': {
    landscape: { widthPx: 3200, heightPx: 2200 },
    portrait: { widthPx: 2200, heightPx: 3200 }
  }
};

export function createDefaultSlotLayout(overrides?: Partial<{
  title: string;
  eyebrow: string;
  titleColor: string;
  curriculumColor: string;
  includeDefaultSignature: boolean;
}>): CertificateSlotLayout {
  const defaultSigs: CertificatePictureElement[] = overrides?.includeDefaultSignature
    ? [
        {
          id: 'pic-sig-default-1',
          imageType: 'signature',
          imageUrl: SAMPLE_SIGNATURE_IMAGES.sig1,
          fileName: 'dr_karim_rahman_sig.svg',
          mime: 'image/svg+xml',
          sizeBytes: 12400,
          label: 'Dr. Karim Rahman — Director of Academic Affairs',
          signatoryId: 'SIG-1001',
          size: 'md'
        }
      ]
    : [];

  return {
    header: {
      eyebrow: overrides?.eyebrow ?? '{{organization_name}}',
      title: overrides?.title ?? 'CERTIFICATE OF ACHIEVEMENT',
      eyebrowStyle: {
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSizePt: 11,
        bold: true,
        italic: false,
        underline: false,
        color: '#64748b',
        align: 'center'
      },
      titleStyle: {
        fontFamily: "'Cinzel', serif",
        fontSizePt: 26,
        bold: true,
        italic: false,
        underline: false,
        color: overrides?.titleColor ?? '#1e293b',
        align: 'center'
      },
      logos: []
    },
    body: {
      leadIn: 'THIS CREDENTIAL IS PROUDLY CONFERRED UPON',
      leadInStyle: {
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSizePt: 10,
        bold: true,
        italic: false,
        underline: false,
        color: '#64748b',
        align: 'center'
      },
      recipientToken: '{{trainee_name}}',
      recipientStyle: {
        fontFamily: "'Playfair Display', Georgia, serif",
        fontSizePt: 34,
        bold: true,
        italic: false,
        underline: false,
        color: '#0f172a',
        align: 'center'
      },
      showGrade: false,
      gradeStyle: {
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSizePt: 12,
        bold: true,
        italic: false,
        underline: false,
        color: '#059669',
        align: 'center'
      }
    },
    curriculumBlock: {
      locked: true,
      leadInText: 'has successfully completed all requirements of',
      leadInStyle: {
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSizePt: 12,
        bold: false,
        italic: false,
        underline: false,
        color: '#475569',
        align: 'center'
      },
      token: '{{curriculum_name}}',
      nameStyle: {
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSizePt: 19,
        bold: true,
        italic: false,
        underline: false,
        color: overrides?.curriculumColor ?? '#0369a1',
        align: 'center'
      },
      trailingText: ''
    },
    signatures: {
      items: defaultSigs,
      showIssueDate: true,
      issueDateLabel: 'Date of Issuance',
      showCompletionDate: false,
      completionDateLabel: 'Completion Date',
      showTrainerName: false,
      trainerNameLabel: 'Lead Instructor',
      labelStyle: {
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSizePt: 10,
        bold: true,
        italic: false,
        underline: false,
        color: '#334155',
        align: 'center'
      }
    },
    footer: {
      showSerial: true,
      showVerificationQr: true,
      showLmsName: true,
      showOrganizationName: false,
      customNote: '',
      style: {
        fontFamily: "'Courier Prime', monospace",
        fontSizePt: 9,
        bold: false,
        italic: false,
        underline: false,
        color: '#64748b',
        align: 'center'
      }
    }
  };
}

/**
 * Ensures any CertificateTemplate (including legacy data) has a normalized 5-slot layout
 */
export function ensureSlotLayout(template?: CertificateTemplate | null): CertificateSlotLayout {
  if (template?.slotLayout) {
    const clone: CertificateSlotLayout = JSON.parse(JSON.stringify(template.slotLayout));
    clone.curriculumBlock = {
      ...createDefaultSlotLayout().curriculumBlock,
      ...clone.curriculumBlock,
      locked: true,
      token: '{{curriculum_name}}'
    };
    return clone;
  }
  const base = createDefaultSlotLayout();
  if (!template?.elements?.length) {
    return base;
  }
  const titleEl = template.elements.find(e => e.kind === 'static-text');
  if (titleEl?.text) {
    base.header.title = titleEl.text;
    base.header.titleStyle.color = titleEl.style.color || base.header.titleStyle.color;
  }
  const nameEl = template.elements.find(e => e.token === '{{trainee_name}}');
  if (nameEl?.style) {
    base.body.recipientStyle = {
      ...base.body.recipientStyle,
      color: nameEl.style.color || base.body.recipientStyle.color,
      fontFamily: nameEl.style.fontFamily || base.body.recipientStyle.fontFamily
    };
  }
  const hasGrade = template.elements.some(e => e.token === '{{grade}}');
  base.body.showGrade = hasGrade;
  const hasQr = template.elements.some(e => e.token === '{{verification_qr}}' || e.kind === 'qr');
  base.footer.showVerificationQr = hasQr;
  return base;
}

/**
 * Projects a fixed 5-slot layout into flat compatibility elements for legacy renderers
 */
export function buildCanvasElementsFromSlots(layout: CertificateSlotLayout): CanvasElement[] {
  const result: CanvasElement[] = [];
  let z = 1;

  if (layout.header.title) {
    result.push({
      id: 'slot-header-title',
      kind: 'static-text',
      text: layout.header.title,
      x: 10,
      y: 16,
      w: 80,
      h: 8,
      z: z++,
      style: { ...layout.header.titleStyle, overflow: 'fit' }
    });
  }
  if (layout.body.leadIn) {
    result.push({
      id: 'slot-body-leadin',
      kind: 'static-text',
      text: layout.body.leadIn,
      x: 15,
      y: 28,
      w: 70,
      h: 5,
      z: z++,
      style: { ...layout.body.leadInStyle, overflow: 'fit' }
    });
  }
  result.push({
    id: 'slot-body-recipient',
    kind: 'placeholder',
    token: '{{trainee_name}}',
    x: 12,
    y: 35,
    w: 76,
    h: 11,
    z: z++,
    style: { ...layout.body.recipientStyle, overflow: 'fit' }
  });
  if (layout.curriculumBlock.leadInText) {
    result.push({
      id: 'slot-curriculum-leadin',
      kind: 'static-text',
      text: layout.curriculumBlock.leadInText,
      x: 15,
      y: 49,
      w: 70,
      h: 5,
      z: z++,
      style: { ...layout.curriculumBlock.leadInStyle, overflow: 'wrap' }
    });
  }
  result.push({
    id: 'slot-curriculum-name',
    kind: 'placeholder',
    token: '{{curriculum_name}}',
    x: 10,
    y: 55,
    w: 80,
    h: 10,
    z: z++,
    style: { ...layout.curriculumBlock.nameStyle, overflow: 'fit' }
  });
  if (layout.body.showGrade) {
    result.push({
      id: 'slot-body-grade',
      kind: 'placeholder',
      token: '{{grade}}',
      x: 30,
      y: 67,
      w: 40,
      h: 5,
      z: z++,
      style: { ...layout.body.gradeStyle, overflow: 'fit' }
    });
  }
  if (layout.signatures.showIssueDate) {
    result.push({
      id: 'slot-sig-date',
      kind: 'placeholder',
      token: '{{issue_date}}',
      x: 10,
      y: 79,
      w: 24,
      h: 6,
      z: z++,
      style: { ...layout.signatures.labelStyle, overflow: 'fit' }
    });
  }
  if (layout.footer.showVerificationQr) {
    result.push({
      id: 'slot-footer-qr',
      kind: 'placeholder',
      token: '{{verification_qr}}',
      x: 46,
      y: 77,
      w: 8,
      h: 10,
      z: z++,
      style: { ...layout.footer.style, overflow: 'fit' }
    });
  }
  if (layout.footer.showSerial) {
    result.push({
      id: 'slot-footer-serial',
      kind: 'placeholder',
      token: '{{certificate_serial}}',
      x: 30,
      y: 89,
      w: 40,
      h: 4,
      z: z++,
      style: { ...layout.footer.style, overflow: 'fit' }
    });
  }
  return result;
}

export interface CertificateTemplatePermissions {
  canViewFeature: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDuplicate: boolean;
  canDelete: boolean;
  canArchive: boolean;
  canPublish: boolean;
  canSetOrgWideSharing: boolean;
  canManageDashboardStudio: boolean;
}

// =========================================================================
// Dashboard Studio Models for Certificate Templates
// =========================================================================
export type CertificateWidgetType =
  | 'kpi_summary'
  | 'status_breakdown'
  | 'most_used_templates'
  | 'active_drafts'
  | 'recent_activity'
  | 'templates_snapshot';

export interface CertificateDashboardWidget {
  id: string;
  type: CertificateWidgetType;
  title: string;
  subtitle?: string;
  colSpan: 1 | 2 | 3 | 4;
  rowSpan?: 1 | 2 | 3 | 4;
  visibleForRoles?: UserRole[];
  audience?: string[];
}

export interface CertificateDashboardLayout {
  isPublished: boolean;
  publishedAt: string;
  publishedBy: string;
  version: number;
  widgets: CertificateDashboardWidget[];
}

export interface CertificateActivityEvent {
  id: string;
  templateId: string;
  templateName: string;
  eventType: 'published' | 'archived' | 'edited' | 'created' | 'draft_saved' | 'duplicated';
  actorName: string;
  timestamp: string;
  message: string;
}

// Build initial slot layouts for seeded templates
const slotLayout01 = createDefaultSlotLayout({
  title: 'CERTIFICATE OF ACHIEVEMENT',
  eyebrow: 'BRAC LEARNING & LEADERSHIP DEVELOPMENT',
  titleColor: '#1e293b',
  curriculumColor: '#0369a1',
  includeDefaultSignature: true
});
slotLayout01.body.showGrade = true;
slotLayout01.signatures.items.push({
  id: 'pic-sig-default-2',
  imageType: 'signature',
  imageUrl: SAMPLE_SIGNATURE_IMAGES.sig2,
  fileName: 'farhana_yasmin_sig.svg',
  mime: 'image/svg+xml',
  sizeBytes: 10800,
  label: 'Prof. Farhana Yasmin — Head of Quality Assurance',
  signatoryId: 'SIG-1002',
  size: 'md'
});

const slotLayout02 = createDefaultSlotLayout({
  title: 'MILESTONE CREDENTIAL',
  eyebrow: 'BRAC MICROFINANCE ACADEMY',
  titleColor: '#0369a1',
  curriculumColor: '#1e293b',
  includeDefaultSignature: true
});
slotLayout02.signatures.showTrainerName = true;
slotLayout02.signatures.showCompletionDate = true;
slotLayout02.signatures.showIssueDate = false;

const slotLayout03 = createDefaultSlotLayout({
  title: 'CLIMATE RESILIENCE READINESS',
  eyebrow: 'DISASTER MANAGEMENT & RESILIENCE HUB',
  titleColor: '#047857',
  curriculumColor: '#064e3b',
  includeDefaultSignature: true
});
slotLayout03.signatures.items = [
  {
    id: 'pic-sig-climate-1',
    imageType: 'signature',
    imageUrl: SAMPLE_SIGNATURE_IMAGES.sig4,
    fileName: 'sarah_jenkins_sig.svg',
    mime: 'image/svg+xml',
    sizeBytes: 11500,
    label: 'Sarah Jenkins — Chief Technical Instructor',
    signatoryId: 'SIG-1004',
    size: 'md'
  }
];

const slotLayout04 = createDefaultSlotLayout({
  title: 'HONORS GRADUATION CERTIFICATE',
  eyebrow: 'ULTRA-POOR GRADUATION PROGRAMME',
  titleColor: '#1e293b',
  curriculumColor: '#b45309',
  includeDefaultSignature: false
});

const slotLayout05 = createDefaultSlotLayout({
  title: 'BRANCH OPERATIONS PROTOCOL',
  eyebrow: 'BRAC ARCHIVE',
  titleColor: '#475569',
  curriculumColor: '#334155',
  includeDefaultSignature: true
});

// Pre-seeded Certificate Templates (aligned with CT-02..CT-09)
export const INITIAL_CERTIFICATE_TEMPLATES: CertificateTemplate[] = [
  {
    id: 'CERT-TMP-1972-01',
    name: 'BRAC Executive Standard Achievement Certificate',
    description: 'Gold-embossed executive credential with dual verified signatures, dynamic curriculum resolution, and QR verification.',
    orientation: 'landscape',
    paperSize: 'A4',
    canvas: { widthPx: 3508, heightPx: 2480, referenceDpi: 300 },
    background: {
      fileUrl: 'https://images.unsplash.com/photo-1589330694653-ded6df03f754?auto=format&fit=crop&w=1600&q=80',
      fileName: 'brac_gold_border_parchment.png',
      mime: 'image/png',
      sizeBytes: 1845000,
      widthPx: 3508,
      heightPx: 2480
    },
    slotLayout: slotLayout01,
    elements: buildCanvasElementsFromSlots(slotLayout01),
    status: 'published',
    version: 1,
    creationStatus: 'saved',
    lastCompletedStep: 'preview',
    createdBy: 'Farhana Ahmed',
    createdById: 'usr-brac-1',
    createdAt: '15/01/2026 10:30:00',
    updatedAt: '12/02/2026 14:20:00',
    usageCount: 3,
    previewThumbnail: 'https://images.unsplash.com/photo-1589330694653-ded6df03f754?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'CERT-TMP-1972-02',
    name: 'Microfinance Field Specialist Milestone',
    description: 'Clean modern certificate designed for grassroots field branch officers, adaptable across courses, phases, and plans.',
    orientation: 'landscape',
    paperSize: 'A4',
    canvas: { widthPx: 3508, heightPx: 2480, referenceDpi: 300 },
    background: {
      fileUrl: 'https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=1600&q=80',
      fileName: 'blue_geometric_certificate_bg.png',
      mime: 'image/png',
      sizeBytes: 1540000,
      widthPx: 3508,
      heightPx: 2480
    },
    slotLayout: slotLayout02,
    elements: buildCanvasElementsFromSlots(slotLayout02),
    status: 'published',
    version: 1,
    creationStatus: 'saved',
    lastCompletedStep: 'preview',
    createdBy: 'Tanvir Hossain',
    createdById: 'usr-brac-2',
    createdAt: '22/01/2026 14:15:00',
    updatedAt: '18/02/2026 09:40:00',
    usageCount: 2,
    previewThumbnail: 'https://images.unsplash.com/photo-1606326608606-aa0b62935f2b?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'CERT-TMP-1972-03',
    name: 'Climate Resilience Emergency Response Certificate',
    description: 'Emergency response qualification credential with instructor endorsement and instant verification QR.',
    orientation: 'landscape',
    paperSize: 'A3',
    canvas: { widthPx: 4960, heightPx: 3508, referenceDpi: 300 },
    background: {
      fileUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1600&q=80',
      fileName: 'climate_emergency_bg.png',
      mime: 'image/png',
      sizeBytes: 1620000,
      widthPx: 4960,
      heightPx: 3508
    },
    slotLayout: slotLayout03,
    elements: buildCanvasElementsFromSlots(slotLayout03),
    status: 'published',
    version: 1,
    creationStatus: 'saved',
    lastCompletedStep: 'preview',
    createdBy: 'Shakil Anwar',
    createdById: 'usr-brac-shakil',
    createdAt: '05/02/2026 11:20:00',
    updatedAt: '20/02/2026 16:30:00',
    usageCount: 1,
    previewThumbnail: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'CERT-TMP-1972-04',
    name: 'Ultra-Poor Graduation Coaching Honors (Draft)',
    description: 'Work-in-progress plain-paper certificate for master household asset coaching and mentorship training.',
    orientation: 'landscape',
    paperSize: 'A4',
    canvas: { widthPx: 3508, heightPx: 2480, referenceDpi: 300 },
    background: {
      fileUrl: '',
      fileName: ''
    },
    slotLayout: slotLayout04,
    elements: buildCanvasElementsFromSlots(slotLayout04),
    status: 'draft',
    version: 1,
    creationStatus: 'draft',
    lastCompletedStep: 'designer',
    createdBy: 'Nusrat Jahan',
    createdById: 'usr-brac-3',
    createdAt: '24/02/2026 16:45:00',
    updatedAt: '26/02/2026 18:10:00',
    usageCount: 0,
    previewThumbnail: ''
  },
  {
    id: 'CERT-TMP-1972-05',
    name: 'Legacy 2024 Branch Accounting Protocol (Archived)',
    description: 'Archived legacy paper certificate template replaced by unified OneLMS digital credentials.',
    orientation: 'landscape',
    paperSize: 'Letter',
    canvas: { widthPx: 3300, heightPx: 2550, referenceDpi: 300 },
    background: {
      fileUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1600&q=80',
      fileName: 'legacy_accounting_bg.png',
      mime: 'image/png',
      sizeBytes: 1340000,
      widthPx: 3300,
      heightPx: 2550
    },
    slotLayout: slotLayout05,
    elements: buildCanvasElementsFromSlots(slotLayout05),
    status: 'archived',
    version: 1,
    creationStatus: 'saved',
    lastCompletedStep: 'preview',
    createdBy: 'System Admin',
    createdById: 'usr-system-admin',
    createdAt: '10/06/2024 09:00:00',
    updatedAt: '01/01/2025 00:00:00',
    usageCount: 1,
    previewThumbnail: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=80'
  }
];

export const DEFAULT_CERTIFICATE_DASHBOARD_WIDGETS: CertificateDashboardWidget[] = [
  {
    id: 'w-cert-status-2',
    type: 'status_breakdown',
    title: 'Status Breakdown',
    subtitle: 'Draft, Published, and Archived template ratio',
    colSpan: 2,
    rowSpan: 2
  },
  {
    id: 'w-cert-most-used-4',
    type: 'most_used_templates',
    title: 'Most-Used Templates (Top Ranked)',
    subtitle: 'Published templates ranked by active curriculum references',
    colSpan: 2,
    rowSpan: 2
  },
  {
    id: 'w-cert-drafts-5',
    type: 'active_drafts',
    title: 'Active Creation Drafts',
    subtitle: 'In-progress wizards with resumable steps',
    colSpan: 2,
    rowSpan: 2
  },
  {
    id: 'w-cert-recent-6',
    type: 'recent_activity',
    title: 'Recent Template Activity',
    subtitle: 'Live feed of template publishing, archiving, and updates',
    colSpan: 2,
    rowSpan: 2
  },
  {
    id: 'w-cert-snapshot-7',
    type: 'templates_snapshot',
    title: 'Templates Snapshot',
    subtitle: 'Quick visual inspection cards of top templates',
    colSpan: 4,
    rowSpan: 2
  }
];

export const DEFAULT_CERTIFICATE_DASHBOARD_LAYOUT: CertificateDashboardLayout = {
  isPublished: true,
  publishedAt: '2026-08-31 00:00:00',
  publishedBy: 'System Default',
  version: 1,
  widgets: JSON.parse(JSON.stringify(DEFAULT_CERTIFICATE_DASHBOARD_WIDGETS))
};

export const INITIAL_CERTIFICATE_ACTIVITIES: CertificateActivityEvent[] = [
  {
    id: 'act-01',
    templateId: 'CERT-TMP-1972-01',
    templateName: 'BRAC Executive Standard Achievement Certificate',
    eventType: 'published',
    actorName: 'Farhana Ahmed',
    timestamp: '12/02/2026 14:20:00',
    message: 'BRAC Executive Standard Achievement Certificate has been published successfully'
  },
  {
    id: 'act-02',
    templateId: 'CERT-TMP-1972-02',
    templateName: 'Microfinance Field Specialist Milestone',
    eventType: 'published',
    actorName: 'Tanvir Hossain',
    timestamp: '18/02/2026 09:40:00',
    message: 'Microfinance Field Specialist Milestone has been published successfully'
  },
  {
    id: 'act-03',
    templateId: 'CERT-TMP-1972-04',
    templateName: 'Ultra-Poor Graduation Coaching Honors (Draft)',
    eventType: 'draft_saved',
    actorName: 'Nusrat Jahan',
    timestamp: '26/02/2026 18:10:00',
    message: 'Ultra-Poor Graduation Coaching Honors (Draft) details have been saved as draft'
  },
  {
    id: 'act-04',
    templateId: 'CERT-TMP-1972-05',
    templateName: 'Legacy 2024 Branch Accounting Protocol',
    eventType: 'archived',
    actorName: 'System Admin',
    timestamp: '01/01/2025 00:00:00',
    message: 'Legacy 2024 Branch Accounting Protocol has been archived'
  }
];

// CT-10: Mapping levels (course, phase, plan; legacy content/class kept optional in union for type compatibility)
export type CertificateTargetType = 'course' | 'phase' | 'plan' | 'content' | 'class';

export interface CertificateMapping {
  mappingId: string;
  templateId: string;
  templateName?: string;
  targetType: CertificateTargetType;
  targetId: string;
  targetName?: string;
  lmsName?: string;
  achievementRule?: string;
  mappedBy: string;
  mappedAt: string; // DD/MM/YYYY
  id?: string;
  createdAt?: string;
}

export const INITIAL_CERTIFICATE_MAPPINGS: CertificateMapping[] = [
  {
    mappingId: 'cert-map-001',
    templateId: 'CERT-TMP-1972-01',
    templateName: 'BRAC Executive Standard Achievement Certificate',
    targetType: 'course',
    targetId: 'crs-101',
    targetName: 'Advanced SQL for Financial Analysts (CRS-101)',
    lmsName: 'BRAC Microfinance Operations & Enterprise Academy',
    achievementRule: 'Score >= 80% on Final Exam',
    mappedBy: 'Farhana Ahmed',
    mappedAt: '16/01/2026'
  },
  {
    mappingId: 'cert-map-002',
    templateId: 'CERT-TMP-1972-01',
    templateName: 'BRAC Executive Standard Achievement Certificate',
    targetType: 'plan',
    targetId: 'plan-001',
    targetName: 'Field Credit Operations & Data Analytics Certification 2026',
    lmsName: 'BRAC Microfinance Operations & Enterprise Academy',
    achievementRule: 'Complete all Plan curriculum phases',
    mappedBy: 'Farhana Ahmed',
    mappedAt: '18/01/2026'
  },
  {
    mappingId: 'cert-map-003',
    templateId: 'CERT-TMP-1972-01',
    templateName: 'BRAC Executive Standard Achievement Certificate',
    targetType: 'phase',
    targetId: 'phs-001',
    targetName: 'Phase 1: Field Ethics & Client Protection Foundation',
    lmsName: 'BRAC Microfinance Operations & Enterprise Academy',
    achievementRule: 'Complete Phase with distinction >= 85%',
    mappedBy: 'Tanvir Hossain',
    mappedAt: '20/01/2026'
  },
  {
    mappingId: 'cert-map-004',
    templateId: 'CERT-TMP-1972-02',
    templateName: 'Microfinance Field Specialist Milestone',
    targetType: 'phase',
    targetId: 'phs-001',
    targetName: 'Phase 1: Field Ethics & Client Protection Foundation',
    lmsName: 'BRAC Microfinance Operations & Enterprise Academy',
    achievementRule: 'Award upon phase milestone completion',
    mappedBy: 'Tanvir Hossain',
    mappedAt: '24/01/2026'
  },
  {
    mappingId: 'cert-map-005',
    templateId: 'CERT-TMP-1972-02',
    templateName: 'Microfinance Field Specialist Milestone',
    targetType: 'course',
    targetId: 'crs-102',
    targetName: 'Client Protection Principles & Ethical Microfinance',
    lmsName: 'BRAC Microfinance Operations & Enterprise Academy',
    achievementRule: '100% attendance & pass final quiz',
    mappedBy: 'Tanvir Hossain',
    mappedAt: '28/01/2026'
  },
  {
    mappingId: 'cert-map-006',
    templateId: 'CERT-TMP-1972-03',
    templateName: 'Climate Resilience Emergency Response Certificate',
    targetType: 'course',
    targetId: 'crs-103',
    targetName: 'Disaster Risk Reduction & Community Preparedness',
    lmsName: 'Climate Resilience & Disaster Management Hub',
    achievementRule: 'Complete disaster drill simulation',
    mappedBy: 'Shakil Anwar',
    mappedAt: '08/02/2026'
  },
  {
    mappingId: 'cert-map-007',
    templateId: 'CERT-TMP-1972-05',
    templateName: 'Legacy 2024 Branch Accounting Protocol (Archived)',
    targetType: 'course',
    targetId: 'crs-104',
    targetName: 'Financial Accounting Fundamentals for Field Operations',
    lmsName: 'Legacy Procurement & Inventory System LMS',
    achievementRule: 'Archived historical mapping',
    mappedBy: 'System Admin',
    mappedAt: '12/06/2024'
  }
];

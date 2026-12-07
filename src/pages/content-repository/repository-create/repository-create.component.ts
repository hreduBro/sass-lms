import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { LmsDataService } from '../../../services/lms-data.service';
import {
  AssessmentContentType,
  AssessmentMarkingMethod,
  CONTENT_KIND_DEFINITIONS,
  ContentFamily,
  ContentKind,
  ContentKindDefinition,
  ContentType,
  ExternalLinkContentConfig,
  ManualAssessmentLocation,
  QuestionBankConfig,
  QuestionSetConfig,
  RepositoryItem,
  SharingMode,
  formatDateToDDMMYYYY,
  getContentKindDefinition,
  getContentKindForItem,
  isValidContentKind,
  parseDateString
} from '../../../models/content-repository.model';
import {
  AssessmentBuilderComponent,
  V3AssessmentBuilderState
} from '../assessment-builder/assessment-builder.component';
import {
  QuestionBankBuilderComponent,
  QuestionBankBuilderState
} from '../question-bank-builder/question-bank-builder.component';
import { StepperComponent, StepItem } from '../../../components/stepper/stepper.component';
import { DatePickerComponent } from '../../../components/date-picker/date-picker.component';
import { CustomSelectComponent, SelectOption } from '../../../components/custom-select/custom-select.component';
import { CustomSwitchComponent } from '../../../components/custom-switch/custom-switch.component';
import { AssessmentPrintModalComponent } from '../../../components/assessment-print-modal/assessment-print-modal.component';

interface UploadedFileState {
  fileName: string;
  fileSize: string;
  fileSizeBytes: number;
  mimeType: string;
  fileUrl: string;
  durationMinutes: number | null;
}

@Component({
  selector: 'app-repository-create',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    AssessmentBuilderComponent,
    QuestionBankBuilderComponent,
    StepperComponent,
    DatePickerComponent,
    CustomSelectComponent,
    CustomSwitchComponent,
    AssessmentPrintModalComponent
  ],
  templateUrl: './repository-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RepositoryCreateComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  public lms = inject(LmsDataService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private sanitizer = inject(DomSanitizer);

  private querySub?: Subscription;
  private linkFormSub?: Subscription;
  private uploadTimer: ReturnType<typeof setInterval> | null = null;

  // Edit mode tracking
  isEditMode = signal<boolean>(false);
  editingItemId = signal<string | null>(null);

  // CR-01: Pre-set, read-only Content Kind chosen from Create Content dropdown
  contentKind = signal<ContentKind>('reading');
  kindDef = computed<ContentKindDefinition>(() => getContentKindDefinition(this.contentKind()));
  readonly allKindDefs = CONTENT_KIND_DEFINITIONS;

  // Streamlined 4-Step Wizard (CR-04 moved Family & Type to Step 1)
  currentStep = signal<1 | 2 | 3 | 4>(1);
  step2Title = computed(() => {
    switch (this.contentKind()) {
      case 'audio': return 'Upload Audio';
      case 'video': return 'Upload Video';
      case 'reading': return 'Upload Reading File';
      case 'embedded_link': return 'Embedded Link';
      case 'assessment': return 'Assessment Setup';
      case 'question_bank': return 'Question Bank';
    }
  });

  wizardSteps = computed<StepItem[]>(() => [
    { id: 1, shortTitle: 'Basic Info', title: 'Basic Info', sublabel: 'Title, Description, Family & Type' },
    { id: 2, shortTitle: this.step2Title(), title: this.step2Title(), sublabel: 'Content Payload & Rules' },
    { id: 3, shortTitle: 'Sharing', title: 'Sharing', sublabel: 'Multi-LMS Scope' },
    { id: 4, shortTitle: 'Review & Save', title: 'Review & Save', sublabel: 'Draft or Publish' }
  ]);

  // Step 1: Basic Information (CR-02 no thumbnail, CR-03 mandatory description, CR-04 required Family & Type)
  step1Form: FormGroup;
  descriptionCharCount = signal<number>(0);
  readonly descriptionMaxLength = 500;
  selectedAuthors = signal<string[]>(['Tanvir Hossain']);
  availableAuthors = computed<string[]>(() => {
    const active = this.lms.activeLmsAuthors().map(a => a.name);
    const pool = active.length > 0
      ? active
      : ['Tanvir Hossain', 'Farhana Ahmed', 'Nusrat Jahan', 'Dr. Imran Matin', 'Shakil Anwar'];
    return Array.from(new Set([...pool, ...this.selectedAuthors()]));
  });

  // CR-04: Family & Type options scoped to the locked Content Kind
  familyOptions = computed<SelectOption[]>(() => {
    const fam = this.kindDef().family;
    return [{ value: fam, label: fam === 'Learning' ? 'Learning Content' : 'Assessment & Question Bank' }];
  });

  typeOptions = computed<SelectOption[]>(() => {
    return this.kindDef().allowedTypes.map(t => ({ value: t, label: t }));
  });

  // Step 2a: Unified File Upload State (CR-05: Audio, Video, Reading content)
  isFileKind = computed(() =>
    this.contentKind() === 'audio' ||
    this.contentKind() === 'video' ||
    this.contentKind() === 'reading'
  );
  isDraggingFile = signal<boolean>(false);
  uploadStatus = signal<'idle' | 'uploading' | 'completed' | 'failed'>('idle');
  uploadProgress = signal<number>(0);
  uploadErrorMessage = signal<string | null>(null);
  uploadedFile = signal<UploadedFileState | null>(null);
  downloadable = signal<boolean>(false);
  manualDurationMinutes = signal<number | null>(null);
  pendingRetryFile: File | null = null;

  // Step 2b: Embedded Link Form (CR-07)
  embeddedLinkForm: FormGroup;
  embeddedUrlSignal = signal<string>('');
  embeddedOpenModeSignal = signal<'embed' | 'new_tab'>('embed');
  embeddedOpenModeOptions: SelectOption[] = [
    { value: 'embed', label: 'Embedded (inside learning player)' },
    { value: 'new_tab', label: 'New tab (open in browser tab)' }
  ];

  // Step 2c: Assessment Flow (CR-08 & CR-09)
  markingMethod = signal<AssessmentMarkingMethod | null>(null);
  manualLocation = signal<ManualAssessmentLocation | null>(null);
  assessmentBuilderState = signal<V3AssessmentBuilderState | null>(null);
  showReviewPrintModal = signal<boolean>(false);

  // Step 2d: Question Bank Flow (CR-10)
  questionBankInitial = signal<QuestionBankConfig | null>(null);
  questionBankState = signal<QuestionBankBuilderState>({
    questions: [],
    sourceMode: 'single',
    hasUnresolvedBulkErrors: false,
    unresolvedErrorCount: 0
  });

  // Step 3: Sharing Mode
  step3Form: FormGroup;
  selectedSisterLmsIds = signal<string[]>([]);

  // Workspace Context
  activeLms = computed(() => this.lms.activeLms());
  activeOrg = computed(() => this.lms.activeTenant());
  sisterLmsList = computed(() => {
    const activeLmsId = this.activeLms()?.id || this.lms.activeLmsId();
    const activeOrgId = this.activeOrg().id;
    return this.lms.lmsInstances().filter(l => l.organizationId === activeOrgId && l.id !== activeLmsId);
  });

  // Validation error store
  validationErrors = signal<Record<string, string>>({});

  // Non-blocking Warnings (CR-06, CR-07, CR-09, CR-10)
  largeFileWarning = computed<string | null>(() => {
    const file = this.uploadedFile();
    const def = this.kindDef();
    if (!file || !def.largeFileWarningBytes) return null;
    if (file.fileSizeBytes > def.largeFileWarningBytes) {
      return `This file (${file.fileSize}) exceeds ${def.largeFileWarningLabel}. Trainees on mobile data may experience slow downloads.`;
    }
    return null;
  });

  embedHostBlocksIframe = computed<boolean>(() => {
    if (this.contentKind() !== 'embedded_link') return false;
    const rawUrl = this.embeddedUrlSignal().trim();
    if (!rawUrl || !this.isValidHttpUrl(rawUrl)) return false;
    try {
      const host = new URL(rawUrl).hostname.toLowerCase();
      const framingBlockHosts = [
        'github.com',
        'linkedin.com',
        'www.linkedin.com',
        'facebook.com',
        'www.facebook.com',
        'x.com',
        'twitter.com',
        'notion.so',
        'www.notion.so',
        'accounts.google.com',
        'drive.google.com',
        'docs.google.com',
        'mail.google.com',
        'login.microsoftonline.com'
      ];
      return framingBlockHosts.some(h => host === h || host.endsWith('.' + h));
    } catch {
      return false;
    }
  });

  embeddedHostWarning = computed<string | null>(() => {
    if (this.contentKind() !== 'embedded_link') return null;
    const rawUrl = this.embeddedUrlSignal().trim();
    if (!rawUrl || !this.isValidHttpUrl(rawUrl)) return null;
    try {
      const parsed = new URL(rawUrl);
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol === 'http:') {
        return `Unencrypted HTTP link (${host}) is typically blocked from iframe embedding inside HTTPS learning players. Switch "Opens in" to New tab.`;
      }
      if (this.embedHostBlocksIframe()) {
        return `Host "${host}" sets X-Frame-Options / CSP headers that block embedded previews. Switch "Opens in" to New tab so trainees can open it reliably.`;
      }
    } catch {
      return null;
    }
    return null;
  });

  embedPreviewSafeUrl = computed<SafeResourceUrl | null>(() => {
    if (this.contentKind() !== 'embedded_link') return null;
    if (this.embeddedOpenModeSignal() !== 'embed') return null;
    if (this.embedHostBlocksIframe()) return null;
    const raw = this.embeddedUrlSignal().trim();
    if (!raw || !this.isValidHttpUrl(raw)) return null;
    const embedUrl = this.toEmbeddableUrl(raw);
    return this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
  });

  assessmentLowCountWarning = computed<string | null>(() => {
    if (this.contentKind() !== 'assessment') return null;
    const count = this.assessmentBuilderState()?.questions?.length || 0;
    if (count > 0 && count < 3) {
      return `This assessment currently has only ${count} question(s). Adding at least 3 questions is recommended for reliable evaluation.`;
    }
    return null;
  });

  questionBankLowCountWarning = computed<string | null>(() => {
    if (this.contentKind() !== 'question_bank') return null;
    const count = this.questionBankState().questions.length;
    if (count > 0 && count < 5) {
      return `This Question Bank currently has only ${count} question(s). Adding at least 5 questions is recommended before using it in randomized assessments.`;
    }
    return null;
  });

  allNonBlockingWarnings = computed<string[]>(() => {
    const list: string[] = [];
    if (this.largeFileWarning()) list.push(this.largeFileWarning()!);
    if (this.embeddedHostWarning()) list.push(this.embeddedHostWarning()!);
    if (this.assessmentLowCountWarning()) list.push(this.assessmentLowCountWarning()!);
    if (this.questionBankLowCountWarning()) list.push(this.questionBankLowCountWarning()!);
    return list;
  });

  // Parsed host preview for Embedded link (CR-07 reactive)
  parsedEmbeddedUrl = computed<{ valid: boolean; protocol: string; host: string; path: string } | null>(() => {
    const raw = this.embeddedUrlSignal().trim();
    if (!raw) return null;
    if (!this.isValidHttpUrl(raw)) {
      return { valid: false, protocol: '', host: '', path: '' };
    }
    try {
      const u = new URL(raw);
      return { valid: true, protocol: u.protocol.replace(':', '').toUpperCase(), host: u.hostname, path: u.pathname };
    } catch {
      return { valid: false, protocol: '', host: '', path: '' };
    }
  });

  constructor() {
    const todayStr = formatDateToDDMMYYYY(new Date());

    this.step1Form = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(199)]],
      titleBangla: ['', [Validators.maxLength(199)]],
      description: ['', [Validators.required, Validators.maxLength(this.descriptionMaxLength)]],
      family: ['Learning', [Validators.required]],
      type: ['PDF / Document', [Validators.required]],
      publishDate: [todayStr, [Validators.required]],
      expiryDate: [''],
      hasNoExpiry: [true]
    });

    this.embeddedLinkForm = this.fb.group({
      url: ['', [Validators.required]],
      platformTag: [''],
      openMode: ['embed', [Validators.required]]
    });

    this.linkFormSub = this.embeddedLinkForm.valueChanges.subscribe(val => {
      this.embeddedUrlSignal.set((val?.url || '').toString());
      this.embeddedOpenModeSignal.set(val?.openMode === 'new_tab' ? 'new_tab' : 'embed');
      if (val?.url) {
        this.clearError('contentPayload');
      }
    });

    this.step3Form = this.fb.group({
      sharingMode: ['Private' as SharingMode, [Validators.required]]
    });
  }

  ngOnInit() {
    const editId = this.route.snapshot.paramMap.get('id');
    if (editId) {
      const existing = this.lms.repositoryItems().find(r => r.id === editId);
      if (existing) {
        this.isEditMode.set(true);
        this.editingItemId.set(existing.id);
        this.populateForEdit(existing);
        return;
      }
    }

    this.querySub = this.route.queryParamMap.subscribe(params => {
      if (this.isEditMode()) return;
      const rawKind = params.get('kind');
      const nextKind: ContentKind = isValidContentKind(rawKind) ? rawKind : 'reading';
      this.initializeForContentKind(nextKind);
    });
  }

  ngOnDestroy() {
    this.querySub?.unsubscribe();
    this.linkFormSub?.unsubscribe();
    this.clearUploadTimer();
  }

  switchEmbeddedToNewTab() {
    this.embeddedLinkForm.patchValue({ openMode: 'new_tab' });
    this.embeddedOpenModeSignal.set('new_tab');
  }

  private toEmbeddableUrl(raw: string): string {
    try {
      const u = new URL(raw);
      const host = u.hostname.toLowerCase();
      if ((host === 'www.youtube.com' || host === 'youtube.com') && u.pathname === '/watch') {
        const vid = u.searchParams.get('v');
        if (vid) return `https://www.youtube.com/embed/${vid}`;
      }
      if (host === 'youtu.be' && u.pathname.length > 1) {
        return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
      }
      if ((host === 'vimeo.com' || host === 'www.vimeo.com') && /^\/\d+/.test(u.pathname)) {
        const vid = u.pathname.replace('/', '');
        return `https://player.vimeo.com/video/${vid}`;
      }
    } catch {
      // fall through
    }
    return raw;
  }

  private clearUploadTimer() {
    if (this.uploadTimer) {
      clearInterval(this.uploadTimer);
      this.uploadTimer = null;
    }
  }

  private initializeForContentKind(kind: ContentKind) {
    this.clearUploadTimer();
    this.contentKind.set(kind);
    const def = getContentKindDefinition(kind);
    const todayStr = formatDateToDDMMYYYY(new Date());

    this.currentStep.set(1);
    this.validationErrors.set({});
    this.uploadStatus.set('idle');
    this.uploadProgress.set(0);
    this.uploadErrorMessage.set(null);
    this.uploadedFile.set(null);
    this.downloadable.set(false);
    this.manualDurationMinutes.set(null);
    this.markingMethod.set(null);
    this.manualLocation.set(null);
    this.assessmentBuilderState.set(null);
    this.questionBankInitial.set(null);
    this.questionBankState.set({
      questions: [],
      sourceMode: 'single',
      hasUnresolvedBulkErrors: false,
      unresolvedErrorCount: 0
    });

    this.step1Form.reset({
      title: '',
      titleBangla: '',
      description: '',
      family: def.family,
      type: def.defaultType,
      publishDate: todayStr,
      expiryDate: '',
      hasNoExpiry: true
    });
    this.descriptionCharCount.set(0);

    this.embeddedLinkForm.reset({
      url: '',
      platformTag: '',
      openMode: 'embed'
    });

    this.step3Form.reset({ sharingMode: 'Private' });
    this.selectedSisterLmsIds.set([]);
  }

  private populateForEdit(item: RepositoryItem) {
    const kind = getContentKindForItem(item);
    this.contentKind.set(kind);

    this.step1Form.patchValue({
      title: item.title,
      titleBangla: item.titleBangla || '',
      description: item.description || '',
      family: item.family,
      type: item.type,
      publishDate: item.publishDate,
      expiryDate: item.expiryDate || '',
      hasNoExpiry: item.hasNoExpiry
    });
    this.descriptionCharCount.set((item.description || '').length);

    if (item.authorNames && item.authorNames.length > 0) {
      this.selectedAuthors.set([...item.authorNames]);
    }

    this.step3Form.patchValue({ sharingMode: item.sharingMode });
    this.selectedSisterLmsIds.set(item.sharedWithLmsIds ? [...item.sharedWithLmsIds] : []);

    const cfg: any = item.contentConfig || {};

    if (kind === 'audio' || kind === 'video' || kind === 'reading') {
      if (cfg.fileName) {
        this.uploadedFile.set({
          fileName: cfg.fileName,
          fileSize: cfg.fileSize || '2.4 MB',
          fileSizeBytes: cfg.fileSizeBytes || 2_400_000,
          mimeType: cfg.mimeType || '',
          fileUrl: cfg.fileUrl || cfg.videoUrl || cfg.audioUrl || '#',
          durationMinutes: cfg.durationMinutes ?? null
        });
        this.uploadStatus.set('completed');
        this.uploadProgress.set(100);
      }
      this.downloadable.set(!!cfg.downloadable);
      if (cfg.durationMinutes !== undefined) {
        this.manualDurationMinutes.set(cfg.durationMinutes);
      }
    } else if (kind === 'embedded_link') {
      this.embeddedLinkForm.patchValue({
        url: cfg.url || '',
        platformTag: cfg.platformTag || '',
        openMode: cfg.openMode || 'embed'
      });
    } else if (kind === 'assessment') {
      const qCfg = cfg as QuestionSetConfig;
      this.markingMethod.set(qCfg.markingMethod || 'system');
      this.manualLocation.set(qCfg.markingMethod === 'manual' ? (qCfg.manualLocation || 'within_system') : null);
      this.assessmentBuilderState.set({
        assessmentId: qCfg.assessmentId || `ASM-${Date.now()}`,
        scoringMode: qCfg.scoringMode || 'scored',
        traineeInstructions: qCfg.traineeInstructions || '',
        categoryTags: qCfg.categoryTags || ['General'],
        randomization: qCfg.randomization || 'None',
        passMarkPercent: qCfg.passMarkPercent ?? 60,
        attemptsAllowed: qCfg.attemptsAllowed ?? 1,
        timeLimitMinutes: qCfg.timeLimitMinutes ?? 30,
        difficultyRules: qCfg.difficultyRules || {
          beginnerDrawCount: 2,
          advancedDrawCount: 2,
          expertDrawCount: 1,
          beginnerPoints: 2,
          advancedPoints: 4,
          expertPoints: 6
        },
        questions: (qCfg.questionsSnapshot || []) as any[]
      });
    } else if (kind === 'question_bank') {
      const qbCfg = cfg as QuestionBankConfig;
      this.questionBankInitial.set(qbCfg);
      this.questionBankState.set({
        questions: qbCfg.questions || [],
        sourceMode: qbCfg.sourceMode || 'single',
        hasUnresolvedBulkErrors: false,
        unresolvedErrorCount: 0
      });
    }
  }

  // =========================================================================
  // STEP 1 HANDLERS (CR-02, CR-03, CR-04)
  // =========================================================================

  onDescriptionInput(event: Event) {
    const val = (event.target as HTMLTextAreaElement).value || '';
    this.descriptionCharCount.set(val.length);
    if (val.trim().length > 0) {
      this.clearError('description');
    }
  }

  onFamilyChange(family: string) {
    this.step1Form.patchValue({ family });
    this.clearError('family');
  }

  onTypeChange(type: string) {
    this.step1Form.patchValue({ type });
    this.clearError('type');
  }

  toggleAuthor(authorName: string) {
    const current = this.selectedAuthors();
    if (current.includes(authorName)) {
      this.selectedAuthors.set(current.filter(a => a !== authorName));
    } else {
      this.selectedAuthors.set([...current, authorName]);
    }
    this.clearError('authors');
  }

  isAuthorSelected(authorName: string): boolean {
    return this.selectedAuthors().includes(authorName);
  }

  onNoExpiryToggle(checked: boolean) {
    this.step1Form.patchValue({ hasNoExpiry: checked });
    if (checked) {
      this.step1Form.patchValue({ expiryDate: '' });
      this.clearError('expiryDate');
    }
  }

  // =========================================================================
  // STEP 2a: UNIFIED FILE UPLOAD (CR-05)
  // =========================================================================

  onFileDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile.set(true);
  }

  onFileDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile.set(false);
  }

  onFileDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingFile.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.processSelectedFile(file);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.processSelectedFile(file);
      input.value = '';
    }
  }

  private processSelectedFile(file: File) {
    const def = this.kindDef();
    const ext = file.name.split('.').pop()?.toLowerCase() || '';

    if (def.allowedExtensions && !def.allowedExtensions.includes(ext)) {
      this.uploadStatus.set('failed');
      this.uploadProgress.set(0);
      this.uploadErrorMessage.set(`Unsupported format ".${ext}". Allowed formats for ${def.label}: ${def.allowedFormatsLabel}.`);
      return;
    }

    if (def.maxBytes && file.size > def.maxBytes) {
      this.uploadStatus.set('failed');
      this.uploadProgress.set(0);
      this.uploadErrorMessage.set(`File exceeds the ${def.maxSizeLabel} maximum limit for ${def.label}.`);
      return;
    }

    this.pendingRetryFile = file;
    this.uploadErrorMessage.set(null);
    this.clearError('contentPayload');
    this.uploadStatus.set('uploading');
    this.uploadProgress.set(8);

    const objectUrl = URL.createObjectURL(file);
    const formattedSize = this.formatFileSize(file.size);

    // Auto-read duration for Audio / Video files using HTML5 Media metadata
    if (this.contentKind() === 'audio' || this.contentKind() === 'video') {
      this.detectMediaDuration(objectUrl, this.contentKind() === 'audio' ? 'audio' : 'video');
    }

    this.clearUploadTimer();
    let pct = 8;
    this.uploadTimer = setInterval(() => {
      pct = Math.min(100, pct + Math.floor(18 + Math.random() * 20));
      this.uploadProgress.set(pct);
      if (pct >= 100) {
        this.clearUploadTimer();
        this.uploadStatus.set('completed');
        this.uploadedFile.set({
          fileName: file.name,
          fileSize: formattedSize,
          fileSizeBytes: file.size,
          mimeType: file.type,
          fileUrl: objectUrl,
          durationMinutes: this.manualDurationMinutes()
        });
      }
    }, 140);
  }

  private detectMediaDuration(objectUrl: string, mediaType: 'audio' | 'video') {
    if (typeof document === 'undefined') return;
    const el = document.createElement(mediaType);
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      if (el.duration && isFinite(el.duration)) {
        const mins = Math.max(1, Math.round(el.duration / 60));
        this.manualDurationMinutes.set(mins);
        this.uploadedFile.update(cur => (cur ? { ...cur, durationMinutes: mins } : cur));
      }
    };
    el.src = objectUrl;
  }

  simulateSampleFileUpload(large = false) {
    const kind = this.contentKind();
    let sampleName = 'BRAC_Field_Operations_Manual_2026.pdf';
    let sampleBytes = large ? 28 * 1024 * 1024 : 4.2 * 1024 * 1024;
    let sampleMime = 'application/pdf';
    let sampleDuration: number | null = null;

    if (kind === 'audio') {
      sampleName = large ? 'Field_Facilitation_Full_Podcast_Lossless.wav' : 'Field_Grievance_Deescalation_Briefing.mp3';
      sampleBytes = large ? 36 * 1024 * 1024 : 11.4 * 1024 * 1024;
      sampleMime = 'audio/mpeg';
      sampleDuration = 18;
    } else if (kind === 'video') {
      sampleName = large ? 'POS_Tablet_Masterclass_4K_Recording.mp4' : 'Biometric_Tablet_KYC_Walkthrough.mp4';
      sampleBytes = large ? 132 * 1024 * 1024 : 42.6 * 1024 * 1024;
      sampleMime = 'video/mp4';
      sampleDuration = 14;
    }

    this.uploadErrorMessage.set(null);
    this.clearError('contentPayload');
    this.uploadStatus.set('uploading');
    this.uploadProgress.set(12);

    this.clearUploadTimer();
    let pct = 12;
    this.uploadTimer = setInterval(() => {
      pct = Math.min(100, pct + 22);
      this.uploadProgress.set(pct);
      if (pct >= 100) {
        this.clearUploadTimer();
        this.uploadStatus.set('completed');
        if (sampleDuration !== null) {
          this.manualDurationMinutes.set(sampleDuration);
        }
        this.uploadedFile.set({
          fileName: sampleName,
          fileSize: this.formatFileSize(sampleBytes),
          fileSizeBytes: sampleBytes,
          mimeType: sampleMime,
          fileUrl: '#',
          durationMinutes: sampleDuration
        });
      }
    }, 120);
  }

  retryFailedUpload() {
    if (this.pendingRetryFile) {
      this.processSelectedFile(this.pendingRetryFile);
    } else {
      this.uploadStatus.set('idle');
      this.uploadErrorMessage.set(null);
    }
  }

  removeUploadedFile() {
    this.clearUploadTimer();
    this.uploadedFile.set(null);
    this.uploadStatus.set('idle');
    this.uploadProgress.set(0);
    this.uploadErrorMessage.set(null);
    this.manualDurationMinutes.set(null);
  }

  onDurationInput(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    const parsed = val === '' ? null : Math.max(0, Number(val));
    this.manualDurationMinutes.set(parsed);
    this.uploadedFile.update(cur => (cur ? { ...cur, durationMinutes: parsed } : cur));
  }

  // =========================================================================
  // STEP 2c: ASSESSMENT MARKING METHOD & WHERE TAKEN (CR-06)
  // =========================================================================

  selectMarkingMethod(method: AssessmentMarkingMethod) {
    this.markingMethod.set(method);
    this.clearError('markingMethod');
    if (method === 'system') {
      // CR-06: "Where it is taken" is strictly hidden and cleared for System marking
      this.manualLocation.set(null);
      this.clearError('manualLocation');
    }
  }

  selectManualLocation(loc: ManualAssessmentLocation) {
    this.manualLocation.set(loc);
    this.clearError('manualLocation');
  }

  onAssessmentBuilderChange(state: V3AssessmentBuilderState) {
    this.assessmentBuilderState.set(state);
    this.clearError('contentPayload');
  }

  // =========================================================================
  // STEP 2d: QUESTION BANK HANDLER (CR-07)
  // =========================================================================

  onQuestionBankChange(state: QuestionBankBuilderState) {
    this.questionBankState.set(state);
    this.clearError('contentPayload');
  }

  // =========================================================================
  // STEP 3: SHARING MODE HANDLERS
  // =========================================================================

  toggleSisterLms(lmsId: string) {
    const current = this.selectedSisterLmsIds();
    if (current.includes(lmsId)) {
      this.selectedSisterLmsIds.set(current.filter(id => id !== lmsId));
    } else {
      this.selectedSisterLmsIds.set([...current, lmsId]);
    }
    this.clearError('sharingLms');
  }

  isSisterLmsSelected(lmsId: string): boolean {
    return this.selectedSisterLmsIds().includes(lmsId);
  }

  selectAllSisterLms() {
    this.selectedSisterLmsIds.set(this.sisterLmsList().map(l => l.id));
    this.clearError('sharingLms');
  }

  deselectAllSisterLms() {
    this.selectedSisterLmsIds.set([]);
  }

  // =========================================================================
  // NAVIGATION & SECTION 7 VALIDATION
  // =========================================================================

  onStepSelected(stepId: number) {
    if (stepId < this.currentStep()) {
      this.currentStep.set(stepId as 1 | 2 | 3 | 4);
      this.validationErrors.set({});
      return;
    }
    if (stepId === this.currentStep() + 1 && this.validateCurrentStep()) {
      this.currentStep.set(stepId as 1 | 2 | 3 | 4);
    }
  }

  nextStep() {
    if (!this.validateCurrentStep()) return;
    if (this.currentStep() < 4) {
      this.currentStep.update(s => (s + 1) as 1 | 2 | 3 | 4);
    }
  }

  prevStep() {
    if (this.currentStep() > 1) {
      this.currentStep.update(s => (s - 1) as 1 | 2 | 3 | 4);
      this.validationErrors.set({});
    }
  }

  private validateStep1(): Record<string, string> {
    const errs: Record<string, string> = {};
    const title = (this.step1Form.get('title')?.value || '').trim();
    const desc = (this.step1Form.get('description')?.value || '').trim();
    const family = this.step1Form.get('family')?.value;
    const type = this.step1Form.get('type')?.value;
    const pubDateStr = this.step1Form.get('publishDate')?.value;
    const hasNoExpiry = this.step1Form.get('hasNoExpiry')?.value;
    const expDateStr = this.step1Form.get('expiryDate')?.value;

    if (!title) {
      errs['title'] = 'Title is mandatory.';
    }
    // CR-03: Description is mandatory
    if (!desc) {
      errs['description'] = 'Description is mandatory before proceeding past Step 1.';
    }
    // CR-04: Family & Type are required on Step 1
    if (!family) {
      errs['family'] = 'Family is required.';
    }
    if (!type) {
      errs['type'] = 'Type is required.';
    }
    if (this.selectedAuthors().length === 0) {
      errs['authors'] = 'At least one author attribution must be selected.';
    }
    if (!pubDateStr) {
      errs['publishDate'] = 'Publish Date is mandatory.';
    } else if (!hasNoExpiry) {
      if (!expDateStr) {
        errs['expiryDate'] = 'Expiry Date is required when "No Expiry Date" is unchecked.';
      } else {
        const pub = parseDateString(pubDateStr);
        const exp = parseDateString(expDateStr);
        if (pub && exp && exp.getTime() < pub.getTime()) {
          errs['expiryDate'] = 'Expiry Date cannot be earlier than Publish Date.';
        }
      }
    }
    return errs;
  }

  private validateStep2(): Record<string, string> {
    const errs: Record<string, string> = {};
    const kind = this.contentKind();

    if (kind === 'audio' || kind === 'video' || kind === 'reading') {
      if (this.uploadStatus() === 'uploading') {
        errs['contentPayload'] = 'Please wait until the file upload finishes before proceeding.';
      } else if (this.uploadStatus() === 'failed') {
        errs['contentPayload'] = 'The file upload failed. Retry or select a valid file before proceeding.';
      } else if (!this.uploadedFile()) {
        errs['contentPayload'] = `Please upload a valid ${this.kindDef().label.toLowerCase()} file (${this.kindDef().allowedFormatsLabel}).`;
      }
    } else if (kind === 'embedded_link') {
      const url = (this.embeddedLinkForm.get('url')?.value || '').trim();
      if (!url || !this.isValidHttpUrl(url)) {
        errs['contentPayload'] = 'Enter a valid http:// or https:// URL for this embedded link.';
      }
    } else if (kind === 'assessment') {
      const marking = this.markingMethod();
      if (!marking) {
        errs['markingMethod'] = 'Select a marking method (System marking or Manual marking).';
      }
      if (marking === 'manual' && !this.manualLocation()) {
        errs['manualLocation'] = 'Choose whether this manually marked assessment is taken within the system or outside the system.';
      }
      const bld = this.assessmentBuilderState();
      const isSurvey = (this.step1Form.get('type')?.value || '') === 'Survey';

      if (!bld || !bld.questions || bld.questions.length === 0) {
        errs['contentPayload'] = 'Add at least one question in the Assessment Studio before continuing.';
      } else {
        // CR-09 Blocking validation on settings (applied to every assessment path except unscored surveys)
        if (!isSurvey) {
          const passMark = Number(bld.passMarkPercent);
          if (
            bld.passMarkPercent === null ||
            bld.passMarkPercent === undefined ||
            String(bld.passMarkPercent).trim() === '' ||
            isNaN(passMark) ||
            passMark < 0 ||
            passMark > 100
          ) {
            errs['contentPayload'] = 'Pass mark (%) is required and must be between 0 and 100.';
          } else {
            const attempts = Number(bld.attemptsAllowed);
            if (
              bld.attemptsAllowed === null ||
              bld.attemptsAllowed === undefined ||
              isNaN(attempts) ||
              attempts < 1
            ) {
              errs['contentPayload'] = 'Allowed attempts must be at least 1.';
            }
          }
        }

        // CR-09 Blocking validation per question
        if (!errs['contentPayload']) {
          for (let i = 0; i < bld.questions.length; i++) {
            const q = bld.questions[i];
            const qNum = i + 1;
            if (!q.text?.trim() && !q.authorAttachment) {
              errs['contentPayload'] = `Question #${qNum} is missing its question text.`;
              break;
            }
            const t = String(q.type || '');
            const isSingle = t === 'singleSelect' || t === 'trueFalse' || t === 'Single choice';
            const isMulti = t === 'multiSelect' || t === 'Multiple choice';
            const isBlank = t === 'fillBlank' || t === 'shortText' || t === 'Fill in the blank';

            if (isSingle || isMulti) {
              const opts = (q.options || []).filter(o => (o.text || '').trim().length > 0);
              if (opts.length < 2) {
                errs['contentPayload'] = `Question #${qNum} (${isSingle ? 'Single choice' : 'Multiple choice'}) needs at least 2 non-empty options.`;
                break;
              }
              if (!isSurvey) {
                const correctCount = opts.filter(o => !!o.correct).length;
                if (correctCount === 0) {
                  errs['contentPayload'] = `Question #${qNum} (${isSingle ? 'Single choice' : 'Multiple choice'}) has no correct answer marked.`;
                  break;
                }
                if (isSingle && correctCount > 1) {
                  errs['contentPayload'] = `Question #${qNum} (Single choice) can only have one correct answer.`;
                  break;
                }
              }
            } else if (isBlank && !isSurvey) {
              const accepted = (q.acceptedBlankAnswers || []).map(a => a.trim()).filter(Boolean);
              if (accepted.length === 0) {
                errs['contentPayload'] = `Question #${qNum} (Fill in the blank) requires at least one accepted answer.`;
                break;
              }
            }
          }
        }
      }
    } else if (kind === 'question_bank') {
      const qb = this.questionBankState();
      if (qb.hasUnresolvedBulkErrors) {
        errs['contentPayload'] = `Resolve or clear the ${qb.unresolvedErrorCount} bulk upload error row(s) before proceeding (all-or-nothing import policy).`;
      } else if (qb.questions.length === 0) {
        errs['contentPayload'] = 'Add at least one question via Single Add or Bulk Upload before continuing.';
      }
    }

    return errs;
  }

  private validateStep3(): Record<string, string> {
    const errs: Record<string, string> = {};
    const mode = this.step3Form.get('sharingMode')?.value as SharingMode;
    if (mode === 'Custom Share' && this.selectedSisterLmsIds().length === 0) {
      errs['sharingLms'] = 'Select at least one sister LMS portal for Custom Share.';
    }
    return errs;
  }

  validateCurrentStep(): boolean {
    const step = this.currentStep();
    let errs: Record<string, string> = {};
    if (step === 1) errs = this.validateStep1();
    else if (step === 2) errs = this.validateStep2();
    else if (step === 3) errs = this.validateStep3();

    this.validationErrors.set(errs);
    return Object.keys(errs).length === 0;
  }

  hasError(key: string): boolean {
    return !!this.validationErrors()[key];
  }

  getError(key: string): string {
    return this.validationErrors()[key] || '';
  }

  private clearError(key: string) {
    if (this.validationErrors()[key]) {
      this.validationErrors.update(prev => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  // =========================================================================
  // BUILD PAYLOAD & SAVE / PUBLISH
  // =========================================================================

  private buildContentConfig(): any {
    const kind = this.contentKind();
    const type = this.step1Form.get('type')?.value as ContentType;

    if (kind === 'audio') {
      const f = this.uploadedFile();
      return {
        audioUrl: f?.fileUrl || '',
        fileName: f?.fileName || '',
        fileSize: f?.fileSize || '',
        fileSizeBytes: f?.fileSizeBytes || 0,
        mimeType: f?.mimeType || '',
        durationMinutes: this.manualDurationMinutes() ?? f?.durationMinutes ?? 0,
        downloadable: this.downloadable()
      };
    }

    if (kind === 'video') {
      const f = this.uploadedFile();
      if (type === 'Recorded Class') {
        return {
          deliverySource: 'upload',
          fileName: f?.fileName || '',
          fileSize: f?.fileSize || '',
          sessionUrl: f?.fileUrl || '',
          sessionDate: this.step1Form.get('publishDate')?.value || formatDateToDDMMYYYY(new Date()),
          durationMinutes: this.manualDurationMinutes() ?? f?.durationMinutes ?? 0,
          instructorName: this.selectedAuthors()[0] || '',
          downloadable: this.downloadable()
        };
      }
      return {
        source: 'upload',
        videoUrl: f?.fileUrl || '',
        fileName: f?.fileName || '',
        fileSize: f?.fileSize || '',
        fileSizeBytes: f?.fileSizeBytes || 0,
        mimeType: f?.mimeType || '',
        durationMinutes: this.manualDurationMinutes() ?? f?.durationMinutes ?? 0,
        downloadable: this.downloadable()
      };
    }

    if (kind === 'reading') {
      const f = this.uploadedFile();
      const ext = (f?.fileName?.split('.').pop() || 'PDF').toUpperCase();
      if (type === 'Slides / Presentation') {
        return {
          format: ext === 'PPT' ? '.ppt' : ext === 'ODP' ? '.odp' : '.pptx',
          slideCount: 12,
          fileName: f?.fileName || '',
          fileSize: f?.fileSize || '',
          fileSizeBytes: f?.fileSizeBytes || 0,
          fileUrl: f?.fileUrl || '',
          downloadable: this.downloadable()
        };
      }
      if (type === 'Book / E-book') {
        return {
          format: ext === 'EPUB' ? 'EPUB' : 'PDF',
          fileName: f?.fileName || '',
          fileSize: f?.fileSize || '',
          fileUrl: f?.fileUrl || '',
          downloadable: this.downloadable()
        };
      }
      return {
        fileCategory: (['PDF', 'DOC', 'DOCX', 'PPT', 'PPTX', 'TXT', 'EPUB'].includes(ext) ? ext : 'PDF') as any,
        fileName: f?.fileName || '',
        fileSize: f?.fileSize || '',
        fileSizeBytes: f?.fileSizeBytes || 0,
        mimeType: f?.mimeType || '',
        fileUrl: f?.fileUrl || '',
        downloadable: this.downloadable()
      };
    }

    if (kind === 'embedded_link') {
      const cfg: ExternalLinkContentConfig = {
        url: (this.embeddedLinkForm.get('url')?.value || '').trim(),
        platformTag: (this.embeddedLinkForm.get('platformTag')?.value || '').trim() || this.parsedEmbeddedUrl()?.host || 'External Resource',
        openMode: this.embeddedLinkForm.get('openMode')?.value || 'embed',
        verificationStatus: 'verified'
      };
      return cfg;
    }

    if (kind === 'assessment') {
      const bld = this.assessmentBuilderState();
      const totalMarks = (bld?.questions || []).reduce((sum, q) => sum + (Number(q.points) || 0), 0);
      const marking = this.markingMethod() || 'system';
      const loc = marking === 'manual' ? (this.manualLocation() || 'within_system') : undefined;
      const cfg: QuestionSetConfig = {
        assessmentId: bld?.assessmentId || `ASM-${Date.now()}`,
        assessmentTitle: (this.step1Form.get('title')?.value || '').trim(),
        assessmentCode: bld?.assessmentId || `ASM-${Date.now()}`,
        questionCount: bld?.questions?.length || 0,
        scoringMode: bld?.scoringMode || 'scored',
        markingMethod: marking,
        manualLocation: loc,
        allowPrintPaper: loc === 'outside_system',
        includeAnswerSheetOnPrint: loc === 'outside_system',
        passMarkPercent: bld?.passMarkPercent ?? 60,
        totalMarks,
        randomization: bld?.randomization || 'None',
        difficultyRules: bld?.difficultyRules,
        traineeInstructions: bld?.traineeInstructions || '',
        categoryTags: bld?.categoryTags || [],
        attemptsAllowed: bld?.attemptsAllowed ?? 1,
        timeLimitMinutes: bld?.timeLimitMinutes ?? undefined,
        questionsSnapshot: (bld?.questions || []).map(q => ({
          questionId: q.questionId,
          text: q.text,
          type: q.type,
          points: q.points,
          difficulty: q.difficulty as any,
          options: q.options?.map(o => ({ optionId: o.optionId, text: o.text, correct: o.correct })),
          acceptedBlankAnswers: q.acceptedBlankAnswers
        }))
      };
      return cfg;
    }

    // Question Bank (CR-07)
    const qb = this.questionBankState();
    const qbCfg: QuestionBankConfig = {
      questions: qb.questions,
      sourceMode: qb.sourceMode
    };
    return qbCfg;
  }

  private buildPayload(): Partial<RepositoryItem> {
    const s1 = this.step1Form.value;
    const s3 = this.step3Form.value;
    return {
      title: (s1.title || '').trim(),
      titleBangla: (s1.titleBangla || '').trim(),
      contentKind: this.contentKind(),
      family: s1.family as ContentFamily,
      type: s1.type as ContentType,
      description: (s1.description || '').trim(),
      authorNames: this.selectedAuthors(),
      authorIds: this.selectedAuthors().map((_, i) => `usr-auth-${i}`),
      publishDate: s1.publishDate,
      expiryDate: s1.hasNoExpiry ? null : s1.expiryDate,
      hasNoExpiry: !!s1.hasNoExpiry,
      sharingMode: s3.sharingMode as SharingMode,
      sharedWithLmsIds: s3.sharingMode === 'Custom Share' ? this.selectedSisterLmsIds() : [],
      contentConfig: this.buildContentConfig()
    };
  }

  saveAsDraft() {
    // Allow draft saving once Step 1 basic info is valid and no unresolved bulk errors or in-progress uploads
    const s1Errs = this.validateStep1();
    if (Object.keys(s1Errs).length > 0) {
      this.validationErrors.set(s1Errs);
      this.currentStep.set(1);
      return;
    }
    if (this.uploadStatus() === 'uploading') {
      this.validationErrors.set({ contentPayload: 'Wait until the file upload finishes before saving.' });
      this.currentStep.set(2);
      return;
    }
    if (this.contentKind() === 'question_bank' && this.questionBankState().hasUnresolvedBulkErrors) {
      this.validationErrors.set({ contentPayload: 'Resolve or clear unresolved bulk upload error rows before saving.' });
      this.currentStep.set(2);
      return;
    }

    const payload = this.buildPayload();
    if (this.isEditMode() && this.editingItemId()) {
      this.lms.updateRepositoryItem(this.editingItemId()!, { ...payload, status: 'Draft' });
    } else {
      this.lms.createRepositoryItem(payload, true);
    }
    this.router.navigate(['/content-repository/kind', this.contentKind()]);
  }

  publish() {
    const s1Errs = this.validateStep1();
    if (Object.keys(s1Errs).length > 0) {
      this.validationErrors.set(s1Errs);
      this.currentStep.set(1);
      return;
    }
    const s2Errs = this.validateStep2();
    if (Object.keys(s2Errs).length > 0) {
      this.validationErrors.set(s2Errs);
      this.currentStep.set(2);
      return;
    }
    const s3Errs = this.validateStep3();
    if (Object.keys(s3Errs).length > 0) {
      this.validationErrors.set(s3Errs);
      this.currentStep.set(3);
      return;
    }

    const payload = this.buildPayload();
    if (this.isEditMode() && this.editingItemId()) {
      this.lms.updateRepositoryItem(this.editingItemId()!, { ...payload, status: 'Active' });
    } else {
      this.lms.createRepositoryItem(payload, false);
    }
    this.router.navigate(['/content-repository/kind', this.contentKind()]);
  }

  // =========================================================================
  // UTILITIES
  // =========================================================================

  isValidHttpUrl(value: string): boolean {
    try {
      const u = new URL(value);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch {
      return false;
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  getMarkingSummary(): string {
    if (this.markingMethod() === 'system') return 'System marking (Auto-graded)';
    if (this.markingMethod() === 'manual') {
      return this.manualLocation() === 'outside_system'
        ? 'Manual marking — Taken outside the system (Printable Paper)'
        : 'Manual marking — Taken within the system';
    }
    return 'Not selected';
  }
}

import { Component, inject, signal, computed, OnInit, DestroyRef, HostListener } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { LmsDataService } from '../../../services/lms-data.service';
import { ConfirmationModalService } from '../../../services/confirmation-modal.service';
import { CanComponentDeactivate } from '../../../guards/unsaved-changes.guard';
import {
  CourseEntity,
  CourseStructureNode,
  CourseContentItem,
  CourseReviewsConfig,
  CourseUploadContentType,
  COURSE_UPLOAD_TYPE_CONFIG,
  formatFileSizeLabel,
  InstructorRef,
  AuthorKind,
  LayerCount,
  LayerLabelPreset,
  LAYER_LABEL_PRESETS,
  SectionProgressionMode,
  CourseAccessType,
  CourseAuthorEntry,
  CourseBatch,
  formatCourseDuration,
  isCourseDateInPast,
  isCourseDateInFuture,
  validateCourseEntity,
  summarizeCourseMetrics
} from '../../../models/course.model';
import { RepositoryItem, ContentFamily, ContentType, isOutsideSystemPaperAssessment } from '../../../models/content-repository.model';
import { Skill } from '../../../models/skill-mapping.model';
import { BadgeTemplate } from '../../../models/badge-template.model';
import { CertificateTemplate, CanvasElement, PLACEHOLDER_TOKENS } from '../../../models/certificate-template.model';
import { OfflineBatch } from '../../../models/offline-training.model';
import { CustomSelectComponent, SelectOption } from '../../../components/custom-select/custom-select.component';
import { StepperComponent, StepperStep } from '../../../components/stepper/stepper.component';
import { DatePickerComponent } from '../../../components/date-picker/date-picker.component';
import { BatchAssignmentModalComponent } from '../../offline-trainings/components/batch-assignment-modal.component';

@Component({
  selector: 'app-course-create',
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    FormsModule,
    CustomSelectComponent,
    StepperComponent,
    DatePickerComponent,
    BatchAssignmentModalComponent
  ],
  templateUrl: './course-create.component.html'
})
export class CourseCreateComponent implements OnInit, CanComponentDeactivate {
  lmsService = inject(LmsDataService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private confirmModal = inject(ConfirmationModalService);
  private destroyRef = inject(DestroyRef);

  // C-21: Feature flag to hide Feedback section without deleting fields or data path
  readonly enableFeedbackSection = false;
  readonly totalSteps = 4;

  // Mode: creating new vs editing existing course/template (C-24)
  isEditMode = signal<boolean>(false);
  editOrigin = signal<'courses' | 'templates'>('courses');
  editCourseId = signal<string | null>(null);
  editTemplateId = signal<string | null>(null);
  existingCourse = signal<CourseEntity | null>(null);

  // Active Wizard Step (1 to 4: Basic Information, Build, Tagging/Users/Publishing, Review & Save)
  currentStep = signal<number>(1);
  completedSteps = signal<Set<number>>(new Set<number>());
  formErrorAlert = signal<string | null>(null);
  validationAttempted = signal<boolean>(false);

  // C-22 & C-24: Dirty-state tracking & unsaved-changes guard bypass after explicit save/discard
  initialStateSnapshot = signal<string>('');
  skipUnsavedGuard = signal<boolean>(false);
  structureDirtyTick = signal<number>(0);

  // Stepper Definition (C-19, C-20, C-21, C-22)
  steps: StepperStep[] = [
    { id: 1, shortTitle: 'Basic Information', sublabel: 'Details & Structure', icon: 'info' },
    { id: 2, shortTitle: 'Build', sublabel: 'Content, Faculty & Rules', icon: 'format_list_bulleted' },
    { id: 3, shortTitle: 'Tagging, Users & Publishing', sublabel: 'Skills, Access & Schedule', icon: 'military_tech' },
    { id: 4, shortTitle: 'Review & Save', sublabel: 'Validation & Save', icon: 'verified' }
  ];

  // C-24: Unrestricted step navigation in edit mode; standard gated progression in create mode
  isStepNavigable = (stepId: number): boolean => {
    if (this.isEditMode()) {
      return true;
    }
    return (
      stepId <= this.currentStep() ||
      this.completedSteps().has(stepId) ||
      this.completedSteps().has(stepId - 1)
    );
  };

  // Live form reactivity tick for computed signals (snapshot, validation, counters)
  detailsFormTick = signal<number>(0);

  // C-06: Live description character count (mandatory, max 500 chars)
  readonly maxDescriptionLength = 500;
  descriptionCharCount = signal<number>(0);

  // C-04: Estimated duration as Hours + Minutes (stored as total minutes)
  durationHours = signal<number>(1);
  durationRemainderMinutes = signal<number>(30);
  formattedDuration = computed<string>(() =>
    formatCourseDuration(this.durationHours() * 60 + this.durationRemainderMinutes())
  );

  // Forms (C-05: ownerId internal only; C-06: description mandatory max 500; C-07: code internal only; C-08: coverImage optional upload)
  detailsForm: FormGroup = this.fb.group({
    code: [''],
    title: ['', Validators.required],
    description: ['', [Validators.required, Validators.maxLength(500)]],
    ownerId: [''],
    category: ['Compliance & Security', Validators.required],
    difficulty: ['Intermediate', Validators.required],
    durationMinutes: [90, [Validators.required, Validators.min(1)]],
    coverImage: ['']
  });

  // Category Presets
  categories = [
    'Compliance & Security',
    'Enterprise Leadership',
    'Healthcare & Safety',
    'Financial Inclusion & Microfinance',
    'Climate & Humanitarian Action',
    'Digital Transformation',
    'Operations & Field Management',
    'Customer Experience'
  ];

  categoryOptions: SelectOption[] = this.categories.map(c => ({ value: c, label: c }));
  difficultyOptions: SelectOption[] = [
    { value: 'Beginner', label: 'Beginner' },
    { value: 'Intermediate', label: 'Intermediate' },
    { value: 'Advanced', label: 'Advanced' },
    { value: 'Expert', label: 'Expert' }
  ];
  ownerOptions = computed<SelectOption[]>(() => {
    return this.lmsService.tenantUsers().map(u => ({
      value: u.id,
      label: `${u.name} (${u.email}) — ${u.role}`
    }));
  });

  scaleOptions: SelectOption[] = [
    { value: '5-star-likert', label: '5-Star Likert Scale (Standard)', sublabel: '1 to 5 star rating model' },
    { value: 'csat-10', label: '10-Point CSAT Scale', sublabel: '1 to 10 customer satisfaction index' }
  ];

  familyOptions: SelectOption[] = [
    { value: 'learning', label: 'Learning Material', sublabel: 'Video, audio, documents, readings', icon: 'play_lesson' },
    { value: 'assessment', label: 'Assessment / Quiz', sublabel: 'Quizzes, assignments, evaluations', icon: 'quiz' }
  ];

  learningSubtypeOptions: SelectOption[] = [
    { value: 'video', label: 'Video Lecture', icon: 'smart_display' },
    { value: 'audio', label: 'Audio / Podcast', icon: 'headphones' },
    { value: 'document', label: 'Document / PDF', icon: 'description' },
    { value: 'reading', label: 'Reading Article', icon: 'article' },
    { value: 'interactive', label: 'Interactive Lab', icon: 'extension' }
  ];

  assessmentSubtypeOptions: SelectOption[] = [
    { value: 'quiz', label: 'Knowledge Quiz (Objective)', icon: 'quiz' },
    { value: 'assignment', label: 'Project / Assignment (Subjective)', icon: 'assignment' },
    { value: 'survey', label: 'Diagnostic Survey', icon: 'ballot' }
  ];

  gradingModeOptions: SelectOption[] = [
    { value: 'auto', label: 'Auto-Graded System', sublabel: 'Immediate automated scoring' },
    { value: 'manual', label: 'Manual Instructor Grading', sublabel: 'Requires faculty review' }
  ];

  // Cover Image Presets
  coverImagePresets = [
    { label: 'Workspace Tech', url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80' },
    { label: 'Classroom Leadership', url: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80' },
    { label: 'Healthcare & Science', url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80' },
    { label: 'Community & Field', url: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80' },
    { label: 'Finance & Growth', url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80' }
  ];

  coverPresetOptions: SelectOption[] = this.coverImagePresets.map(p => ({
    value: p.url,
    label: p.label
  }));

  // Cover Image Source Mode (C-08: Upload Image only)
  coverSourceType = signal<'preset' | 'upload' | 'url'>('upload');

  // Custom Cover URL Previewer State (retained for legacy helper compatibility)
  urlImageLoadError = signal<boolean>(false);
  isUrlImageLoading = signal<boolean>(false);

  // Local Image Uploader State (C-08)
  uploadedImageFileName = signal<string>('');
  uploadedImageFileSize = signal<string>('');
  uploadedImageFileType = signal<string>('');
  isDraggingOver = signal<boolean>(false);
  customUploadedImage = signal<string | null>(null);
  imageUploadError = signal<string | null>(null);

  hasCoverImage = computed<boolean>(() => {
    this.detailsFormTick();
    const img = (this.detailsForm.get('coverImage')?.value || '').trim();
    return img.length > 0;
  });

  activeCoverImageUrl = computed<string>(() => {
    this.detailsFormTick();
    return (this.detailsForm.get('coverImage')?.value || '').trim();
  });

  isPresetSelected(url: string): boolean {
    return this.detailsForm.get('coverImage')?.value === url;
  }

  isCustomImageActive = computed<boolean>(() => {
    this.detailsFormTick();
    const current = (this.detailsForm.get('coverImage')?.value || '').trim();
    return current.length > 0;
  });

  // C-04: Duration Hours + Minutes handlers (roll overflow >= 60m into hours consistently)
  formatDuration(totalMinutes: number | null | undefined): string {
    return formatCourseDuration(totalMinutes);
  }

  onDurationHoursChange(rawValue: string | number) {
    const parsed = Math.max(0, Math.floor(Number(rawValue) || 0));
    this.durationHours.set(parsed);
    const total = parsed * 60 + this.durationRemainderMinutes();
    this.detailsForm.patchValue({ durationMinutes: total });
    this.detailsForm.get('durationMinutes')?.markAsTouched();
  }

  onDurationMinutesChange(rawValue: string | number) {
    const raw = Math.max(0, Math.floor(Number(rawValue) || 0));
    const extraHours = Math.floor(raw / 60);
    const remMins = raw % 60;
    const nextHours = this.durationHours() + extraHours;
    this.durationHours.set(nextHours);
    this.durationRemainderMinutes.set(remMins);
    const total = nextHours * 60 + remMins;
    this.detailsForm.patchValue({ durationMinutes: total });
    this.detailsForm.get('durationMinutes')?.markAsTouched();
  }

  private syncDurationInputsFromMinutes(totalMinutes: number) {
    const safe = Math.max(0, Math.round(Number(totalMinutes) || 0));
    this.durationHours.set(Math.floor(safe / 60));
    this.durationRemainderMinutes.set(safe % 60);
  }

  // Tags state
  courseTags = signal<string[]>(['Curriculum', 'Core']);
  newTagInput = signal<string>('');

  // Step 2: Structure Configuration
  selectedLayerCount = signal<LayerCount>(3);
  layer1Label = signal<string>('Chapter');
  layer2Label = signal<string>('Topic');
  layer3Label = signal<string>('Lesson');

  layerLabelPresets = LAYER_LABEL_PRESETS;
  selectedPresetValue = signal<string>('Standard 3-Tier (Chapter / Topic / Lesson)');

  presetOptions = computed<SelectOption[]>(() => {
    return this.layerLabelPresets.map(p => ({
      value: p.name,
      label: p.name,
      sublabel: `${p.labels.join(' → ')} → [Content]`,
      icon: p.icon,
      badge: p.badge || `${p.count} Tier${p.count > 1 ? 's' : ''}`,
      badgeClass: p.count === 3 
        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60' 
        : p.count === 2 
          ? 'bg-tenant-100 text-tenant-700 dark:bg-tenant-950/60 dark:text-tenant-300 border border-tenant-200 dark:border-tenant-800/60'
          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
    }));
  });

  currentTierPresets = computed(() => {
    return this.layerLabelPresets.filter(p => p.count === this.selectedLayerCount());
  });

  isPresetActive(preset: LayerLabelPreset): boolean {
    if (this.selectedLayerCount() !== preset.count) return false;
    if (this.layer1Label() !== (preset.labels[0] || '')) return false;
    if (preset.count >= 2 && this.layer2Label() !== (preset.labels[1] || '')) return false;
    if (preset.count >= 3 && this.layer3Label() !== (preset.labels[2] || '')) return false;
    return true;
  }

  // Step 3: Tree Structure Data Model
  structureNodes = signal<CourseStructureNode[]>([]);

  // Step 4: Tagging Configuration (Skills, Badges & Certificates)
  selectedSkillIds = signal<string[]>(['skl-001', 'skl-002']);
  selectedBadgeId = signal<string>('BDG-1001');
  selectedCertificateId = signal<string>('CERT-TMP-1972-01');
  skillCategoryFilter = signal<string>('all');
  certificatePreviewMode = signal<'sample' | 'tokens'>('sample');
  isCertPreviewModalOpen = signal<boolean>(false);

  // C-16: Skill mapping search shows skill name + skill cluster ONLY
  skillOptions = computed<SelectOption[]>(() => {
    return this.lmsService.skills().map(s => ({
      value: s.skillId,
      label: s.name,
      sublabel: s.clusterName || s.category || 'General Cluster'
    }));
  });

  // =========================================================================
  // STEP 3 ADDITIONS: C-09 Grading Policy, C-10 Course Instructors, C-11 Passing Rule
  // =========================================================================
  sectionProgression = signal<SectionProgressionMode>('sequential');
  sectionProgressionOptions: SelectOption[] = [
    {
      value: 'sequential',
      label: '1 · Previous section must be completed',
      sublabel: 'Applies module to module and sub-module to sub-module at every structural layer',
      icon: 'lock_clock'
    },
    {
      value: 'free',
      label: '2 · No sequence required',
      sublabel: 'Trainees can open sections and sub-modules in any order',
      icon: 'lock_open'
    }
  ];

  passCompleteAllContent = signal<boolean>(true);
  passAssessmentRule = signal<boolean>(false);

  hasAnyAssessment = computed<boolean>(() => this.courseMetrics().assessmentCount > 0);

  togglePassCompleteAllContent() {
    this.passCompleteAllContent.update(v => !v);
  }

  togglePassAssessmentRule() {
    if (!this.hasAnyAssessment() && !this.passAssessmentRule()) {
      return;
    }
    this.passAssessmentRule.update(v => !v);
  }

  // C-10: Course-level multi-select instructor tagging
  selectedCourseInstructorIds = signal<string[]>([]);

  courseInstructorOptions = computed<SelectOption[]>(() => {
    return this.lmsService.instructorsRepo().map(inst => ({
      value: inst.id,
      label: inst.name,
      sublabel: `${inst.title}${inst.department ? ' • ' + inst.department : ''}`,
      avatar: inst.avatar,
      icon: 'school'
    }));
  });

  selectedCourseInstructors = computed<InstructorRef[]>(() => {
    const ids = this.selectedCourseInstructorIds();
    const repo = this.lmsService.instructorsRepo();
    return ids
      .map(id => repo.find(i => i.id === id))
      .filter((i): i is InstructorRef => !!i);
  });

  onCourseInstructorsChange(val: string | string[]) {
    if (Array.isArray(val)) {
      this.selectedCourseInstructorIds.set(val);
    } else if (typeof val === 'string' && val) {
      const curr = this.selectedCourseInstructorIds();
      if (!curr.includes(val)) {
        this.selectedCourseInstructorIds.set([...curr, val]);
      }
    } else {
      this.selectedCourseInstructorIds.set([]);
    }
  }

  removeCourseInstructor(instructorId: string) {
    this.selectedCourseInstructorIds.update(ids => ids.filter(id => id !== instructorId));
  }

  // =========================================================================
  // STEP 4 ADDITIONS: C-15 Author Row List, C-12/C-17 User Tagging, C-13 Batches, C-14 Publish Dates
  // =========================================================================
  private authorRowCounter = 1;
  courseAuthorRows = signal<Array<{ rowId: string; personId: string }>>([]);

  unifiedAuthorPoolOptions = computed<SelectOption[]>(() => {
    const seen = new Set<string>();
    const options: SelectOption[] = [];

    for (const a of this.lmsService.activeLmsAuthors()) {
      if (a.status !== 'Active') continue;
      const key = (a.email || a.id).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({
        value: a.personId || a.id,
        label: a.name,
        sublabel: `${a.specialization || 'Content Author'} • ${a.email}`,
        avatar: a.avatar,
        icon: 'edit_note'
      });
    }

    for (const inst of this.lmsService.instructorsRepo()) {
      const key = (inst.email || inst.id).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      options.push({
        value: inst.id,
        label: inst.name,
        sublabel: `${inst.title || 'Faculty'} • ${inst.email}`,
        avatar: inst.avatar,
        icon: 'school'
      });
    }

    return options;
  });

  resolvedCourseAuthors = computed<CourseAuthorEntry[]>(() => {
    const rows = this.courseAuthorRows();
    const authorsPool = this.lmsService.activeLmsAuthors();
    const instructorsPool = this.lmsService.instructorsRepo();
    const result: CourseAuthorEntry[] = [];

    for (const row of rows) {
      if (!row.personId) continue;
      const a = authorsPool.find(x => x.id === row.personId || x.personId === row.personId);
      if (a) {
        result.push({
          rowId: row.rowId,
          personId: a.personId || a.id,
          name: a.name,
          email: a.email,
          avatar: a.avatar || '',
          specialization: a.specialization
        });
        continue;
      }
      const inst = instructorsPool.find(x => x.id === row.personId);
      if (inst) {
        result.push({
          rowId: row.rowId,
          personId: inst.id,
          name: inst.name,
          email: inst.email,
          avatar: inst.avatar || '',
          specialization: inst.title
        });
      }
    }
    return result;
  });

  addAuthorRow(personId = '') {
    this.authorRowCounter += 1;
    this.courseAuthorRows.update(rows => [
      ...rows,
      { rowId: `auth-row-${Date.now()}-${this.authorRowCounter}`, personId }
    ]);
  }

  updateAuthorRow(rowId: string, value: string | string[]) {
    const selectedId = Array.isArray(value) ? (value[0] || '') : (value || '');
    this.courseAuthorRows.update(rows =>
      rows.map(r => (r.rowId === rowId ? { ...r, personId: selectedId } : r))
    );
  }

  removeAuthorRow(rowId: string) {
    this.courseAuthorRows.update(rows => rows.filter(r => r.rowId !== rowId));
  }

  getAuthorRowOptions(currentRowId: string): SelectOption[] {
    const otherSelectedIds = new Set(
      this.courseAuthorRows()
        .filter(r => r.rowId !== currentRowId && r.personId)
        .map(r => r.personId)
    );
    return this.unifiedAuthorPoolOptions().filter(opt => !otherSelectedIds.has(opt.value));
  }

  getResolvedAuthorForRow(personId: string): CourseAuthorEntry | null {
    if (!personId) return null;
    return this.resolvedCourseAuthors().find(a => a.personId === personId) || null;
  }

  // C-12 & C-17: User Tagging & Access Control
  accessType = signal<CourseAccessType>('');
  accessTypeOptions: SelectOption[] = [
    {
      value: 'open_to_all',
      label: 'Open to all',
      sublabel: 'Any learner in this LMS can discover and enroll in the course',
      icon: 'public'
    },
    {
      value: 'closed_batch',
      label: 'Closed batch',
      sublabel: 'Restrict enrollment to tagged individual users and/or batches',
      icon: 'groups'
    }
  ];

  selectedTaggedUserIds = signal<string[]>([]);
  selectedBatchIds = signal<string[]>([]);

  taggedUserOptions = computed<SelectOption[]>(() => {
    return this.lmsService.tenantUsers().map(u => ({
      value: u.id,
      label: u.name,
      sublabel: `${u.email}${u.department ? ' • ' + u.department : ''}`,
      avatar: u.avatar,
      icon: 'person'
    }));
  });

  selectedTaggedUsers = computed(() => {
    const ids = this.selectedTaggedUserIds();
    const users = this.lmsService.tenantUsers();
    return ids.map(id => users.find(u => u.id === id)).filter((u): u is NonNullable<typeof u> => !!u);
  });

  batchSelectOptions = computed<SelectOption[]>(() => {
    return this.lmsService.courseBatches().map(b => ({
      value: b.id,
      label: b.name,
      sublabel: `${b.members.length} member${b.members.length === 1 ? '' : 's'} • Created ${b.createdAt}`,
      icon: 'groups'
    }));
  });

  selectedCourseBatches = computed<CourseBatch[]>(() => {
    const ids = this.selectedBatchIds();
    const all = this.lmsService.courseBatches();
    return ids.map(id => all.find(b => b.id === id)).filter((b): b is CourseBatch => !!b);
  });

  onAccessTypeChange(value: string | string[]) {
    const next = (Array.isArray(value) ? value[0] : value) as CourseAccessType;
    this.accessType.set(next || '');
  }

  onTaggedUsersChange(value: string | string[]) {
    if (Array.isArray(value)) {
      this.selectedTaggedUserIds.set(value);
    } else if (typeof value === 'string' && value) {
      const curr = this.selectedTaggedUserIds();
      if (!curr.includes(value)) {
        this.selectedTaggedUserIds.set([...curr, value]);
      }
    } else {
      this.selectedTaggedUserIds.set([]);
    }
  }

  removeTaggedUser(userId: string) {
    this.selectedTaggedUserIds.update(ids => ids.filter(id => id !== userId));
  }

  onSelectedBatchesChange(value: string | string[]) {
    if (Array.isArray(value)) {
      this.selectedBatchIds.set(value);
    } else if (typeof value === 'string' && value) {
      const curr = this.selectedBatchIds();
      if (!curr.includes(value)) {
        this.selectedBatchIds.set([...curr, value]);
      }
    } else {
      this.selectedBatchIds.set([]);
    }
  }

  removeSelectedBatch(batchId: string) {
    this.selectedBatchIds.update(ids => ids.filter(id => id !== batchId));
  }

  // C-13: Inline Batch Creation Modal State
  showBatchModal = signal<boolean>(false);
  editingBatch = signal<OfflineBatch | null>(null);
  nextBatchDefaultName = computed<string>(() => `Batch ${this.lmsService.courseBatches().length + 1}`);

  openCreateBatchModal() {
    this.editingBatch.set(null);
    this.showBatchModal.set(true);
  }

  openEditBatchModal(batch: CourseBatch) {
    this.editingBatch.set({
      id: batch.id,
      name: batch.name,
      members: batch.members.map(m => ({
        userId: m.userId,
        name: m.name,
        email: m.email,
        bracPin: m.bracPin,
        avatar: m.avatar,
        source: m.source === 'bulk_upload' ? 'bulk_upload' : 'tagged'
      }))
    });
    this.showBatchModal.set(true);
  }

  closeBatchModal() {
    this.showBatchModal.set(false);
    this.editingBatch.set(null);
  }

  onBatchSaved(saved: OfflineBatch) {
    const existing = this.lmsService.courseBatches().find(b => b.id === saved.id);
    const now = new Date();
    const todayStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    const batch: CourseBatch = {
      id: saved.id,
      name: saved.name,
      members: saved.members.map(m => ({
        userId: m.userId,
        name: m.name,
        email: m.email,
        bracPin: m.bracPin,
        avatar: m.avatar,
        source: m.source === 'bulk_upload' ? 'bulk_upload' : 'manual_tag'
      })),
      createdAt: existing?.createdAt || todayStr
    };
    this.lmsService.upsertCourseBatch(batch);
    if (!this.selectedBatchIds().includes(batch.id)) {
      this.selectedBatchIds.update(ids => [...ids, batch.id]);
    }
    this.showBatchModal.set(false);
    this.editingBatch.set(null);
    this.lmsService.showToast(
      `Batch "${batch.name}" (${batch.members.length} members) saved and selected for this course.`,
      'success',
      3500,
      'Batch Ready'
    );
  }

  // C-14: Publish Dates (DD/MM/YYYY)
  publishFrom = signal<string>('');
  publishUntil = signal<string>('');
  isPublishFromInPast = computed<boolean>(() => isCourseDateInPast(this.publishFrom()));
  isPublishFromInFuture = computed<boolean>(() => isCourseDateInFuture(this.publishFrom()));

  onPublishFromChange(dateStr: string) {
    this.publishFrom.set(dateStr || '');
  }

  onPublishUntilChange(dateStr: string) {
    this.publishUntil.set(dateStr || '');
  }

  setPublishFromToday() {
    const now = new Date();
    const d = String(now.getDate()).padStart(2, '0');
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const y = now.getFullYear();
    this.publishFrom.set(`${d}/${m}/${y}`);
  }

  // Selected Skills computed array
  selectedSkills = computed<Skill[]>(() => {
    const ids = this.selectedSkillIds();
    const all = this.lmsService.skills();
    return ids.map(id => all.find(s => s.skillId === id)).filter((s): s is Skill => !!s);
  });

  // Badge Options from Badge Templates Repository
  badgeOptions = computed<SelectOption[]>(() => {
    const list: SelectOption[] = [
      { value: '', label: 'None (No milestone badge awarded)', sublabel: 'Complete course without issuing a badge', icon: 'block' }
    ];
    this.lmsService.badgeTemplates().forEach(b => {
      list.push({
        value: b.templateId,
        label: b.name,
        sublabel: `${b.category || 'Competency'} • ${b.earning?.level || 'Standard'} • ${b.earning?.issuerName || 'BRAC Learning'}`,
        badge: b.earning?.level || 'Badge',
        icon: b.emblem?.iconRef || 'military_tech'
      });
    });
    return list;
  });

  // Selected Badge computed
  selectedBadge = computed<BadgeTemplate | null>(() => {
    const id = this.selectedBadgeId();
    if (!id) return null;
    return this.lmsService.badgeTemplates().find(b => b.templateId === id) || null;
  });

  // Certificate Options from Certificate Templates Repository
  certificateOptions = computed<SelectOption[]>(() => {
    const list: SelectOption[] = [
      { value: '', label: 'None (No certificate generated)', sublabel: 'Learners complete course without an accredited certificate', icon: 'block' }
    ];
    this.lmsService.certificateTemplates().forEach(c => {
      list.push({
        value: c.id,
        label: c.name,
        sublabel: `${c.paperSize} (${c.orientation}) • ${c.status}`,
        icon: 'workspace_premium'
      });
    });
    return list;
  });

  // Selected Certificate computed
  selectedCertificate = computed<CertificateTemplate | null>(() => {
    const id = this.selectedCertificateId();
    if (!id) return null;
    return this.lmsService.certificateTemplates().find(c => c.id === id) || null;
  });

  // Skill management helpers
  onSkillSelectionChange(value: any) {
    if (Array.isArray(value)) {
      this.selectedSkillIds.set(value);
    } else if (typeof value === 'string' && value) {
      const current = this.selectedSkillIds();
      if (!current.includes(value)) {
        this.selectedSkillIds.set([...current, value]);
      }
    }
  }

  addSkill(skillId: string) {
    if (!skillId) return;
    const current = this.selectedSkillIds();
    if (!current.includes(skillId)) {
      this.selectedSkillIds.set([...current, skillId]);
      const skill = this.lmsService.skills().find(s => s.skillId === skillId);
      this.lmsService.showToast(`Mapped competency skill "${skill?.name || skillId}" to curriculum.`, 'success', 2500);
    }
  }

  removeSkill(skillId: string) {
    const current = this.selectedSkillIds();
    this.selectedSkillIds.set(current.filter(id => id !== skillId));
  }

  toggleSkill(skillId: string) {
    const current = this.selectedSkillIds();
    if (current.includes(skillId)) {
      this.removeSkill(skillId);
    } else {
      this.addSkill(skillId);
    }
  }

  isSkillSelected(skillId: string): boolean {
    return this.selectedSkillIds().includes(skillId);
  }

  getSkillCategories(): string[] {
    const cats = new Set<string>();
    this.lmsService.skills().forEach(s => {
      if (s.category) cats.add(s.category);
    });
    return ['all', ...Array.from(cats)];
  }

  getFilteredRepoSkills(): Skill[] {
    const filter = this.skillCategoryFilter();
    const skills = this.lmsService.skills();
    if (filter === 'all') return skills;
    return skills.filter(s => s.category === filter);
  }

  // Certificate Live Preview Token Rendering
  getCertDisplayText(element: CanvasElement): string {
    if (element.kind === 'static-text') {
      return element.text || '';
    }
    if (element.kind === 'placeholder' && element.token) {
      if (this.certificatePreviewMode() === 'tokens') {
        return element.token;
      }
      const token = element.token;
      const courseTitle = this.detailsForm.get('title')?.value?.trim() || 'Interactive Masterclass Course';
      const courseCode = this.detailsForm.get('code')?.value?.trim() || 'CRS-2026-01';
      const dateStr = '07/09/2026';

      if (token === '{{curriculum_name}}' || token === '{{course_name}}' || token === '{{course_title}}' || token === '{{phase_name}}' || token === '{{module_name}}') return courseTitle;
      if (token === '{{course_code}}') return courseCode;
      if (token === '{{trainee_name}}') return 'Ayesha Rahman';
      if (token === '{{completion_date}}' || token === '{{date}}' || token === '{{issue_date}}') return dateStr;
      if (token === '{{certificate_id}}' || token === '{{serial_number}}') return 'BRAC-CERT-2026-98214';
      if (token === '{{grade}}') return '96.5% (Distinction)';
      if (token === '{{trainer_name}}') return 'Lead Faculty Instructor';
      if (token === '{{signatory_name}}') return 'Dr. Karim Rahman';
      if (token === '{{signatory_designation}}') return 'Director of Academic Affairs';
      if (token === '{{organization_name}}') return 'BRAC Learning Institute';
      if (token === '{{lms_name}}') return this.lmsService.activeLms()?.basicInfo?.lmsName || 'OneLMS Portal';

      const def = PLACEHOLDER_TOKENS.find(t => t.key === token);
      return def?.sampleValue || token;
    }
    return '';
  }

  openCertPreviewModal() {
    this.isCertPreviewModalOpen.set(true);
  }

  closeCertPreviewModal() {
    this.isCertPreviewModalOpen.set(false);
  }

  // Instructor attribution backward compatibility
  instructorTaggedLayer = signal<1 | 2 | 3>(1); // Which layer depth is chosen for tagging

  getInstructorAssignedLayerName(): string {
    const layer = this.instructorTaggedLayer();
    if (layer === 1) return this.layer1Label();
    if (layer === 2) return this.layer2Label();
    if (layer === 3) return this.layer3Label();
    return this.layer1Label() || 'Chapter';
  }

  // Step 5: Reviews Configuration
  reviewsConfig = signal<CourseReviewsConfig>({
    contentReviewsEnabled: true,
    instructorReviewsEnabled: true,
    scale: '5-star-likert'
  });

  // Modal / Drawer state for adding / editing Content Item
  showContentModal = signal<boolean>(false);
  activeTargetNodeId = signal<string | null>(null);
  activeEditContentId = signal<string | null>(null);

  contentForm: FormGroup = this.fb.group({
    title: ['', Validators.required],
    family: ['learning', Validators.required],
    learningSubtype: ['video'],
    assessmentSubtype: ['quiz'],
    gradingMode: ['auto'],
    durationMinutes: [15, [Validators.required, Validators.min(1)]],
    passingScorePct: [80],
    instructions: [''],
    mediaUrl: [''],
    instructorId: ['__topic__']
  });

  contentModalInstructorOptions = computed<SelectOption[]>(() => {
    const targetNodeId = this.activeTargetNodeId();
    let topicInstName = 'Unassigned';
    if (targetNodeId) {
      const node = this.findNodeById(this.structureNodes(), targetNodeId);
      if (node) {
        const inst = this.getNodeInstructor(node);
        if (inst) topicInstName = inst.name;
      }
    }

    return [
      { value: '__topic__', label: `Use Topic Default (${topicInstName})`, icon: 'sync' },
      { value: '', label: 'None (Unassigned)', icon: 'person_off' },
      ...this.lmsService.instructorsRepo().map(inst => ({
        value: inst.id,
        label: `${inst.name} (${inst.title})`,
        sublabel: `${inst.department || ''} • ${inst.email}`,
        icon: 'person'
      }))
    ];
  });

  // Template extract modal state
  showSaveAsTemplateModal = signal<boolean>(false);
  tplName = signal<string>('');
  tplScope = signal<'lms' | 'organization'>('lms');

  scopeOptions: SelectOption[] = [
    { value: 'lms', label: 'Current LMS Instance Only', sublabel: 'Available only within this LMS' },
    { value: 'organization', label: 'Entire Organization', sublabel: 'Accessible to all LMS portals under org' }
  ];

  ngOnInit() {
    this.detailsForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(val => {
        this.detailsFormTick.update(v => v + 1);
        this.descriptionCharCount.set((val?.description || '').length);
      });

    const routeId = this.route.snapshot.paramMap.get('id');
    const isTemplateEdit =
      this.route.snapshot.data?.['editSource'] === 'template' ||
      this.router.url.includes('/courses/templates/edit/');

    if (routeId) {
      this.isEditMode.set(true);
      this.editOrigin.set(isTemplateEdit ? 'templates' : 'courses');
      if (isTemplateEdit) {
        this.editTemplateId.set(routeId);
        const resolved = this.lmsService.resolveCourseEntityForTemplate(routeId);
        if (!resolved) {
          this.lmsService.showToast(`Course template "${routeId}" not found.`, 'error', 3500, 'Not Found');
          this.skipUnsavedGuard.set(true);
          this.router.navigate(['/courses/templates']);
          return;
        }
        this.editCourseId.set(resolved.courseId);
        this.hydrateCourseEntity(resolved);
      } else {
        this.editCourseId.set(routeId);
        this.loadExistingCourse(routeId);
      }
      // Mark all steps accessible & capture initial deep snapshot for C-24 no-change rule
      this.completedSteps.set(new Set([1, 2, 3, 4]));
      this.currentStep.set(1);
      this.captureInitialSnapshot();
    } else {
      this.initDefaultCourse();
      this.captureInitialSnapshot();
      this.showStepAlert(1, 'entered');
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent) {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  bumpStructureDirty() {
    this.structureDirtyTick.update(v => v + 1);
  }

  private captureInitialSnapshot() {
    this.detailsFormTick.update(v => v + 1);
    this.structureDirtyTick.update(v => v + 1);
    this.initialStateSnapshot.set(this.buildComparableStateString());
  }

  initDefaultCourse() {
    const user = this.lmsService.activeUser();
    const autoCode = this.lmsService.generateCourseCode('New Course', 'Compliance & Security');

    this.detailsForm.patchValue({
      code: autoCode,
      title: '',
      description: '',
      ownerId: user.id,
      category: 'Compliance & Security',
      difficulty: 'Intermediate',
      durationMinutes: 90,
      coverImage: ''
    });
    this.syncDurationInputsFromMinutes(90);
    this.descriptionCharCount.set(0);
    this.customUploadedImage.set(null);
    this.uploadedImageFileName.set('');
    this.uploadedImageFileSize.set('');
    this.uploadedImageFileType.set('');
    this.imageUploadError.set(null);

    // Default 3-tier structure with 1 node & 1 lesson + 1 quiz
    this.selectedLayerCount.set(3);
    this.layer1Label.set('Chapter');
    this.layer2Label.set('Topic');
    this.layer3Label.set('Lesson');

    // Default Step 2 Grading Policy, Passing Rule & Course Instructors
    this.sectionProgression.set('sequential');
    this.passCompleteAllContent.set(true);
    this.passAssessmentRule.set(false);
    const defaultInst = this.lmsService.instructorsRepo()[0];
    this.selectedCourseInstructorIds.set(defaultInst ? [defaultInst.id] : []);

    // Default Step 3 Skills, Credentials, Authors, User Tagging & Publish Dates
    this.selectedSkillIds.set(['skl-001', 'skl-002']);
    this.selectedBadgeId.set('BDG-1001');
    this.selectedCertificateId.set('CERT-TMP-1972-01');
    const firstPoolAuthor = this.unifiedAuthorPoolOptions()[0]?.value || '';
    this.courseAuthorRows.set([
      { rowId: `auth-row-${Date.now()}-1`, personId: firstPoolAuthor }
    ]);
    this.accessType.set('');
    this.selectedTaggedUserIds.set([]);
    this.selectedBatchIds.set([]);
    this.publishFrom.set('');
    this.publishUntil.set('');

    const initialStructure: CourseStructureNode[] = [
      {
        nodeId: `node-${Date.now()}-1`,
        title: 'Foundations & Overview',
        layer: 1,
        order: 1,
        instructorTags: [],
        children: [
          {
            nodeId: `node-${Date.now()}-2`,
            title: 'Core Fundamentals',
            layer: 2,
            order: 1,
            instructorTags: [],
            children: [
              {
                nodeId: `node-${Date.now()}-3`,
                title: 'Introduction & Standards',
                layer: 3,
                order: 1,
                instructorTags: [],
                content: [
                  {
                    contentId: `cnt-${Date.now()}-1`,
                    title: 'Welcome & Curriculum Overview',
                    family: 'learning',
                    order: 1,
                    learning: {
                      subtype: 'video',
                      durationMinutes: 10,
                      mediaUrl: 'https://www.w3schools.com/html/mov_bbb.mp4'
                    },
                    authors: []
                  },
                  {
                    contentId: `cnt-${Date.now()}-2`,
                    title: 'Knowledge Check Quiz',
                    family: 'assessment',
                    order: 2,
                    assessment: {
                      subtype: 'quiz',
                      gradingMode: 'manual',
                      passingScorePercent: 80,
                      durationMinutes: 15
                    },
                    authors: []
                  }
                ]
              }
            ]
          }
        ]
      }
    ];

    this.structureNodes.set(initialStructure);
    this.instructorTaggedLayer.set(1);
    this.detailsFormTick.update(v => v + 1);
  }

  loadExistingCourse(courseId: string) {
    const course = this.lmsService.getCourseEntityById(courseId);
    if (!course) {
      this.lmsService.showToast(`Course with ID ${courseId} not found.`, 'error', 3000, 'Error');
      this.skipUnsavedGuard.set(true);
      this.router.navigate(['/courses']);
      return;
    }
    this.hydrateCourseEntity(course);
  }

  private hydrateCourseEntity(course: CourseEntity) {
    this.existingCourse.set(course);

    this.detailsForm.patchValue({
      code: course.code,
      title: course.title,
      description: course.description || '',
      ownerId: course.ownerId || course.createdById || this.lmsService.activeUser().id,
      category: course.category,
      difficulty: course.difficulty,
      durationMinutes: course.durationMinutes || 60,
      coverImage: course.coverImage || ''
    });
    this.syncDurationInputsFromMinutes(course.durationMinutes || 60);
    this.descriptionCharCount.set((course.description || '').length);

    if (course.coverImage && course.coverImage.trim()) {
      this.customUploadedImage.set(course.coverImage);
      this.uploadedImageFileName.set(
        course.coverImage.startsWith('data:image/') ? 'Uploaded Course Banner' : 'Existing Course Cover'
      );
    } else {
      this.customUploadedImage.set(null);
      this.uploadedImageFileName.set('');
    }

    this.courseTags.set([...course.tags]);
    this.selectedLayerCount.set(course.structureConfig.layerCount);
    this.layer1Label.set(course.structureConfig.layerLabels[0] || 'Chapter');
    this.layer2Label.set(course.structureConfig.layerLabels[1] || 'Topic');
    this.layer3Label.set(course.structureConfig.layerLabels[2] || 'Lesson');

    const matchingPreset = this.layerLabelPresets.find(p =>
      p.count === course.structureConfig.layerCount &&
      p.labels[0] === course.structureConfig.layerLabels[0] &&
      (p.count < 2 || p.labels[1] === course.structureConfig.layerLabels[1]) &&
      (p.count < 3 || p.labels[2] === course.structureConfig.layerLabels[2])
    );
    if (matchingPreset) {
      this.selectedPresetValue.set(matchingPreset.name);
    }

    this.structureNodes.set(JSON.parse(JSON.stringify(course.structure)));
    this.reviewsConfig.set({ ...course.reviewsConfig });

    // Step 3: C-09 Grading Policy, C-10 Course Instructors, C-11 Passing Rule
    this.sectionProgression.set(course.gradingPolicy?.sectionProgression ?? 'sequential');
    this.passCompleteAllContent.set(course.passingRule?.completeAllContent ?? true);
    this.passAssessmentRule.set(course.passingRule?.passAssessment ?? false);

    if (course.courseInstructors && course.courseInstructors.length > 0) {
      this.selectedCourseInstructorIds.set(course.courseInstructors.map(i => i.id));
    } else {
      // Fallback: extract any legacy node-level instructor IDs
      const legacyIds = new Set<string>();
      const collectInst = (nodes: CourseStructureNode[]) => {
        for (const n of nodes) {
          (n.instructorTags || []).forEach(i => { if (i.id && i.id !== '__none__') legacyIds.add(i.id); });
          if (n.children) collectInst(n.children);
        }
      };
      collectInst(course.structure);
      this.selectedCourseInstructorIds.set(Array.from(legacyIds));
    }

    // Step 4: Skills, Badge, Certificate, Authors, User Tagging, Publish Dates
    this.selectedSkillIds.set(course.skills ? [...course.skills] : []);
    if (course.badgeTemplateId !== undefined) {
      this.selectedBadgeId.set(course.badgeTemplateId);
    }
    if (course.certificateTemplateId !== undefined) {
      this.selectedCertificateId.set(course.certificateTemplateId);
    }

    if (course.courseAuthors && course.courseAuthors.length > 0) {
      this.courseAuthorRows.set(
        course.courseAuthors.map((a, idx) => ({
          rowId: a.rowId || `auth-row-load-${idx}`,
          personId: a.personId
        }))
      );
    } else {
      this.courseAuthorRows.set([{ rowId: `auth-row-empty-1`, personId: '' }]);
    }

    this.accessType.set(course.userTagging?.accessType || '');
    this.selectedTaggedUserIds.set(course.userTagging?.taggedUserIds ? [...course.userTagging.taggedUserIds] : []);
    this.selectedBatchIds.set(course.userTagging?.batchIds ? [...course.userTagging.batchIds] : []);
    this.publishFrom.set(course.publishFrom || '');
    this.publishUntil.set(course.publishUntil || '');

    this.detectInstructorTaggedLayer();
    this.detailsFormTick.update(v => v + 1);
  }

  detectInstructorTaggedLayer() {
    let taggedDepth: 1 | 2 | 3 | null = null;
    function check(nodes: CourseStructureNode[], depth: 1 | 2 | 3) {
      for (const n of nodes) {
        if (n.instructorTags && n.instructorTags.length > 0) {
          taggedDepth = depth;
          return;
        }
        if (n.children && depth < 3) {
          check(n.children, (depth + 1) as 2 | 3);
        }
      }
    }
    check(this.structureNodes(), 1);
    this.instructorTaggedLayer.set(taggedDepth || 1);
  }

  // Tags Management
  addTag() {
    const val = this.newTagInput().trim();
    if (val && !this.courseTags().includes(val)) {
      this.courseTags.update(t => [...t, val]);
      this.newTagInput.set('');
    }
  }

  removeTag(tag: string) {
    this.courseTags.update(t => t.filter(x => x !== tag));
  }

  // Cover Image Mode Switcher & URL Previewer
  onCoverSourceChange(source: any) {
    const src = (source || 'preset') as 'preset' | 'upload' | 'url';
    this.coverSourceType.set(src);
    this.urlImageLoadError.set(false);
    this.imageUploadError.set(null);
    if (src === 'preset') {
      const current = this.detailsForm.get('coverImage')?.value;
      if (!current || !this.coverImagePresets.some(p => p.url === current)) {
        this.detailsForm.patchValue({ coverImage: this.coverImagePresets[0].url });
      }
    } else if (src === 'upload') {
      if (this.customUploadedImage()) {
        this.detailsForm.patchValue({ coverImage: this.customUploadedImage() });
      }
    }
  }

  onUrlImageError() {
    this.urlImageLoadError.set(true);
    this.isUrlImageLoading.set(false);
  }

  onUrlImageLoad() {
    this.urlImageLoadError.set(false);
    this.isUrlImageLoading.set(false);
  }

  onUrlInputChanged(newUrl: string) {
    this.urlImageLoadError.set(false);
    if (newUrl && newUrl.trim()) {
      this.isUrlImageLoading.set(true);
    } else {
      this.isUrlImageLoading.set(false);
    }
  }

  clearCoverUrl() {
    this.detailsForm.patchValue({ coverImage: '' });
    this.urlImageLoadError.set(false);
    this.isUrlImageLoading.set(false);
  }

  pasteSampleCoverUrl(sampleUrl: string) {
    this.detailsForm.patchValue({ coverImage: sampleUrl });
    this.urlImageLoadError.set(false);
    this.isUrlImageLoading.set(true);
    this.lmsService.showToast('Sample image URL loaded into previewer!', 'info', 2000, 'Sample Loaded');
  }

  // Cover Image & Local File Uploader
  selectCoverPreset(preset: { label: string; url: string }) {
    this.detailsForm.patchValue({ coverImage: preset.url });
    this.imageUploadError.set(null);
  }

  onImageFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input && input.files && input.files.length > 0) {
      this.processImageFile(input.files[0]);
    }
  }

  onImageDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(true);
  }

  onImageDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
  }

  onImageDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
    if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      this.processImageFile(event.dataTransfer.files[0]);
    }
  }

  processImageFile(file: File) {
    this.imageUploadError.set(null);

    // Validate type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'];
    if (!validTypes.includes(file.type) && !file.type.startsWith('image/')) {
      const errorMsg = 'Please upload a valid image file (PNG, JPG, WebP, or SVG).';
      this.imageUploadError.set(errorMsg);
      this.lmsService.showToast(errorMsg, 'error', 3500, 'Invalid File Type');
      return;
    }

    // Validate size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      const errorMsg = `Image size (${this.formatFileSize(file.size)}) exceeds the 5MB limit. Please choose a smaller image.`;
      this.imageUploadError.set(errorMsg);
      this.lmsService.showToast(errorMsg, 'error', 3500, 'File Too Large');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        this.uploadedImageFileName.set(file.name);
        this.uploadedImageFileSize.set(this.formatFileSize(file.size));
        this.uploadedImageFileType.set(file.type.replace('image/', '').toUpperCase());
        this.customUploadedImage.set(result);
        this.detailsForm.patchValue({ coverImage: result });
        this.lmsService.showToast(`Uploaded banner "${file.name}" formatted for Course Library!`, 'success', 3000, 'Image Uploaded');
      }
    };
    reader.onerror = () => {
      this.imageUploadError.set('Failed to read image file from local device.');
      this.lmsService.showToast('Failed to read image file.', 'error', 3000, 'Upload Error');
    };
    reader.readAsDataURL(file);
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  clearUploadedImage() {
    this.customUploadedImage.set(null);
    this.uploadedImageFileName.set('');
    this.uploadedImageFileSize.set('');
    this.uploadedImageFileType.set('');
    this.imageUploadError.set(null);
    this.detailsForm.patchValue({ coverImage: '' });
    this.lmsService.showToast('Cover image removed.', 'info', 2500, 'Image Removed');
  }

  // Preset Layer Labels Selection
  applyLayerPreset(preset: LayerLabelPreset) {
    if (this.selectedLayerCount() !== preset.count) {
      this.changeLayerCount(preset.count);
    }
    this.layer1Label.set(preset.labels[0] || 'Chapter');
    this.layer2Label.set(preset.labels[1] || 'Topic');
    this.layer3Label.set(preset.labels[2] || 'Lesson');
    this.selectedPresetValue.set(preset.name);
  }

  onPresetDropdownChange(presetName: string) {
    if (!presetName) return;
    const found = this.layerLabelPresets.find(p => p.name === presetName || p.presetKey === presetName);
    if (found) {
      this.applyLayerPreset(found);
    }
  }

  // Update Layer Count
  changeLayerCount(count: LayerCount) {
    if (this.selectedLayerCount() === count) return;
    this.selectedLayerCount.set(count);
    this.adaptTreeToLayerCount(count);
  }

  adaptTreeToLayerCount(count: LayerCount) {
    const current = this.structureNodes();
    const user = this.lmsService.activeUser();

    if (count === 1) {
      const adapted: CourseStructureNode[] = current.map((n1, idx) => {
        const collectedContent: CourseContentItem[] = [];
        function extractContent(node: CourseStructureNode) {
          if (node.content) collectedContent.push(...node.content);
          if (node.children) node.children.forEach(extractContent);
        }
        extractContent(n1);

        return {
          nodeId: n1.nodeId,
          title: n1.title,
          layer: 1,
          order: idx + 1,
          instructorTags: n1.instructorTags || [],
          content: collectedContent.length > 0 ? collectedContent : [
            {
              contentId: `cnt-${Date.now()}-${idx + 1}`,
              title: `${n1.title} Lesson Item`,
              family: 'learning',
              order: 1,
              learning: { subtype: 'video', durationMinutes: 15 },
              authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
            }
          ]
        };
      });
      this.structureNodes.set(adapted);
    } else if (count === 2) {
      const adapted: CourseStructureNode[] = current.map((n1, idx1) => {
        const ch2: CourseStructureNode[] = (n1.children && n1.children.length > 0) ? n1.children.map((n2, idx2) => {
          const collectedContent: CourseContentItem[] = [];
          function extractContent(node: CourseStructureNode) {
            if (node.content) collectedContent.push(...node.content);
            if (node.children) node.children.forEach(extractContent);
          }
          extractContent(n2);
          return {
            nodeId: n2.nodeId,
            title: n2.title,
            layer: 2,
            order: idx2 + 1,
            instructorTags: n2.instructorTags || [],
            content: collectedContent.length > 0 ? collectedContent : [
              {
                contentId: `cnt-${Date.now()}-${idx1 + 1}-${idx2 + 1}`,
                title: `${n2.title} Lesson`,
                family: 'learning',
                order: 1,
                learning: { subtype: 'reading', durationMinutes: 10 },
                authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
              }
            ]
          };
        }) : [
          {
            nodeId: `node-${Date.now()}-${idx1 + 1}-sub`,
            title: `${n1.title} Core Section`,
            layer: 2,
            order: 1,
            instructorTags: [],
            content: n1.content || [
              {
                contentId: `cnt-${Date.now()}-def`,
                title: 'Overview Lesson',
                family: 'learning',
                order: 1,
                learning: { subtype: 'video', durationMinutes: 15 },
                authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
              }
            ]
          }
        ];

        return {
          nodeId: n1.nodeId,
          title: n1.title,
          layer: 1,
          order: idx1 + 1,
          instructorTags: n1.instructorTags || [],
          children: ch2
        };
      });
      this.structureNodes.set(adapted);
    } else {
      // 3 Layers
      const adapted: CourseStructureNode[] = current.map((n1, idx1) => {
        const ch2: CourseStructureNode[] = (n1.children && n1.children.length > 0) ? n1.children.map((n2, idx2) => {
          const ch3: CourseStructureNode[] = (n2.children && n2.children.length > 0) ? n2.children : [
            {
              nodeId: `node-${Date.now()}-${idx1 + 1}-${idx2 + 1}-3`,
              title: `${n2.title} Detailed Unit`,
              layer: 3,
              order: 1,
              instructorTags: [],
              content: n2.content || [
                {
                  contentId: `cnt-${Date.now()}-3-def`,
                  title: 'Core Unit Lesson',
                  family: 'learning',
                  order: 1,
                  learning: { subtype: 'video', durationMinutes: 15 },
                  authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
                }
              ]
            }
          ];
          return {
            nodeId: n2.nodeId,
            title: n2.title,
            layer: 2,
            order: idx2 + 1,
            instructorTags: n2.instructorTags || [],
            children: ch3
          };
        }) : [
          {
            nodeId: `node-${Date.now()}-${idx1 + 1}-sub`,
            title: `${n1.title} Topic Section`,
            layer: 2,
            order: 1,
            instructorTags: [],
            children: [
              {
                nodeId: `node-${Date.now()}-${idx1 + 1}-sub-leaf`,
                title: `${n1.title} Detailed Unit`,
                layer: 3,
                order: 1,
                instructorTags: [],
                content: n1.content || [
                  {
                    contentId: `cnt-${Date.now()}-def3`,
                    title: 'Core Unit Lesson',
                    family: 'learning',
                    order: 1,
                    learning: { subtype: 'video', durationMinutes: 15 },
                    authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
                  }
                ]
              }
            ]
          }
        ];

        return {
          nodeId: n1.nodeId,
          title: n1.title,
          layer: 1,
          order: idx1 + 1,
          instructorTags: n1.instructorTags || [],
          children: ch2
        };
      });
      this.structureNodes.set(adapted);
    }
  }

  // Tree Nodes Manipulation
  recentlyAddedNodeId = signal<string | null>(null);

  addLayer1Node() {
    const idx = this.structureNodes().length + 1;
    const count = this.selectedLayerCount();
    const label = this.layer1Label();
    const user = this.lmsService.activeUser();

    const newNode: CourseStructureNode = {
      nodeId: `node-${Date.now()}-${idx}`,
      title: `${label} ${idx}: Untitled Section`,
      layer: 1,
      order: idx,
      instructorTags: [],
      children: count > 1 ? [
        {
          nodeId: `node-${Date.now()}-${idx}-ch`,
          title: `${this.layer2Label()} ${idx}.1: Core Topic`,
          layer: 2,
          order: 1,
          instructorTags: [],
          children: count === 3 ? [
            {
              nodeId: `node-${Date.now()}-${idx}-ch-leaf`,
              title: `${this.layer3Label()} ${idx}.1.1: Introduction Unit`,
              layer: 3,
              order: 1,
              instructorTags: [],
              content: [
                {
                  contentId: `cnt-${Date.now()}-${idx}-init`,
                  title: 'Core Concept Video',
                  family: 'learning',
                  order: 1,
                  learning: { subtype: 'video', durationMinutes: 15 },
                  authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
                }
              ]
            }
          ] : undefined,
          content: count === 2 ? [
            {
              contentId: `cnt-${Date.now()}-${idx}-init`,
              title: 'Core Concept Video',
              family: 'learning',
              order: 1,
              learning: { subtype: 'video', durationMinutes: 15 },
              authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
            }
          ] : undefined
        }
      ] : undefined,
      content: count === 1 ? [
        {
          contentId: `cnt-${Date.now()}-${idx}-init`,
          title: 'Core Concept Video',
          family: 'learning',
          order: 1,
          learning: { subtype: 'video', durationMinutes: 15 },
          authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
        }
      ] : undefined
    };

    this.structureNodes.update(nodes => [...nodes, newNode]);
    this.recentlyAddedNodeId.set(newNode.nodeId);

    // Show alert notification when user adds a chapter
    this.lmsService.showToast(
      `New ${label} "${newNode.title}" added to course structure.`,
      'success',
      4000,
      `${label} Added`
    );

    setTimeout(() => {
      if (this.recentlyAddedNodeId() === newNode.nodeId) {
        this.recentlyAddedNodeId.set(null);
      }
    }, 4500);
  }

  removeLayer1Node(nodeId: string) {
    if (this.structureNodes().length <= 1) {
      this.lmsService.showToast('A course must maintain at least one section.', 'warning', 3000, 'Structure Rule');
      return;
    }
    const label = this.layer1Label();
    this.structureNodes.update(nodes => nodes.filter(n => n.nodeId !== nodeId));
    this.lmsService.showToast(`${label} removed from course structure.`, 'info', 2500, `${label} Removed`);
  }

  addChildNode(parentNode: CourseStructureNode) {
    const nextLayer = ((parentNode.layer || 1) + 1) as 2 | 3;
    const count = this.selectedLayerCount();
    const childIdx = (parentNode.children?.length || 0) + 1;
    const label = nextLayer === 2 ? this.layer2Label() : this.layer3Label();
    const user = this.lmsService.activeUser();

    const newChild: CourseStructureNode = {
      nodeId: `node-${Date.now()}-${childIdx}`,
      title: `${label} ${childIdx}: New Section`,
      layer: nextLayer,
      order: childIdx,
      instructorTags: [],
      children: (nextLayer === 2 && count === 3) ? [
        {
          nodeId: `node-${Date.now()}-${childIdx}-leaf`,
          title: `${this.layer3Label()} ${childIdx}.1: Lesson`,
          layer: 3,
          order: 1,
          instructorTags: [],
          content: [
            {
              contentId: `cnt-${Date.now()}-def`,
              title: 'Instructional Reading',
              family: 'learning',
              order: 1,
              learning: { subtype: 'reading', durationMinutes: 10 },
              authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
            }
          ]
        }
      ] : undefined,
      content: (nextLayer === count) ? [
        {
          contentId: `cnt-${Date.now()}-def`,
          title: 'Instructional Reading',
          family: 'learning',
          order: 1,
          learning: { subtype: 'reading', durationMinutes: 10 },
          authors: [{ personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' }]
        }
      ] : undefined
    };

    if (!parentNode.children) parentNode.children = [];
    parentNode.children.push(newChild);
    this.structureNodes.set([...this.structureNodes()]);
    this.recentlyAddedNodeId.set(newChild.nodeId);

    this.lmsService.showToast(
      `New ${label} "${newChild.title}" added under "${parentNode.title}".`,
      'success',
      3500,
      `${label} Added`
    );

    setTimeout(() => {
      if (this.recentlyAddedNodeId() === newChild.nodeId) {
        this.recentlyAddedNodeId.set(null);
      }
    }, 4500);
  }

  removeChildNode(parentNode: CourseStructureNode, childId: string) {
    if (parentNode.children && parentNode.children.length <= 1) {
      this.lmsService.showToast('Sections require at least one child node.', 'warning', 3000, 'Structure Gate');
      return;
    }
    parentNode.children = parentNode.children?.filter(c => c.nodeId !== childId);
    this.structureNodes.set([...this.structureNodes()]);
    this.lmsService.showToast('Section removed from course structure.', 'info', 2500, 'Section Removed');
  }

  // --- Step 3: Topic-wise and Content-wise Instructor Operations ---
  findNodeById(nodes: CourseStructureNode[], nodeId: string): CourseStructureNode | null {
    for (const n of nodes) {
      if (n.nodeId === nodeId) return n;
      if (n.children) {
        const found = this.findNodeById(n.children, nodeId);
        if (found) return found;
      }
    }
    return null;
  }

  findParentNode(nodes: CourseStructureNode[], targetNodeId: string, parent: CourseStructureNode | null = null): CourseStructureNode | null {
    for (const n of nodes) {
      if (n.nodeId === targetNodeId) return parent;
      if (n.children) {
        const found = this.findParentNode(n.children, targetNodeId, n);
        if (found !== null) return found;
      }
    }
    return null;
  }

  getNodeInstructor(node: CourseStructureNode): InstructorRef | null {
    if (node.instructorTags && node.instructorTags.length > 0) {
      if (node.instructorTags[0].id === '__none__') return null;
      return node.instructorTags[0];
    }
    return null;
  }

  getEffectiveNodeInstructor(node: CourseStructureNode): InstructorRef | null {
    if (node.instructorTags && node.instructorTags.length > 0) {
      if (node.instructorTags[0].id === '__none__') return null;
      return node.instructorTags[0];
    }
    const parent = this.findParentNode(this.structureNodes(), node.nodeId);
    if (parent) {
      return this.getEffectiveNodeInstructor(parent);
    }
    return null;
  }

  getParentNodeInstructor(node: CourseStructureNode): InstructorRef | null {
    const parent = this.findParentNode(this.structureNodes(), node.nodeId);
    if (!parent) return null;
    return this.getEffectiveNodeInstructor(parent);
  }

  // Batch instructor state and options
  batchAssignInstructorId = signal<string>('');

  batchInstructorOptions = computed<SelectOption[]>(() => {
    return [
      { value: '', label: 'Choose Instructor...', icon: 'person_search' },
      ...this.lmsService.instructorsRepo().map(inst => ({
        value: inst.id,
        label: `${inst.name} (${inst.title})`,
        sublabel: `${inst.department || ''} • ${inst.email}`,
        avatar: inst.avatar,
        icon: 'person'
      }))
    ];
  });

  onBatchAssignChange(instructorId: string) {
    this.batchAssignInstructorId.set(instructorId);
    if (instructorId) {
      this.applyInstructorToAllTopics(instructorId);
    }
  }

  getTopicInstructorOptions(node: CourseStructureNode): SelectOption[] {
    const options: SelectOption[] = [];
    if (node.layer > 1) {
      const parentInst = this.getParentNodeInstructor(node);
      options.push({
        value: '__inherit__',
        label: parentInst ? `Inherit from Parent (${parentInst.name})` : 'Inherit from Parent (Unassigned)',
        avatar: parentInst?.avatar,
        icon: 'sync'
      });
    }
    options.push({
      value: '__none__',
      label: '— None (Unassigned) —',
      icon: 'person_off'
    });
    for (const inst of this.lmsService.instructorsRepo()) {
      options.push({
        value: inst.id,
        label: `${inst.name} (${inst.title})`,
        sublabel: `${inst.department || ''} • ${inst.email}`,
        avatar: inst.avatar,
        icon: 'person'
      });
    }
    return options;
  }

  getContentInstructorOptions(parentNode: CourseStructureNode): SelectOption[] {
    const eff = this.getEffectiveNodeInstructor(parentNode);
    const topicName = eff ? eff.name : 'Unassigned';
    return [
      { value: '__topic__', label: `Inherit from Topic (${topicName})`, avatar: eff?.avatar, icon: 'sync' },
      { value: '__none__', label: '— None (Unassigned) —', icon: 'person_off' },
      ...this.lmsService.instructorsRepo().map(inst => ({
        value: inst.id,
        label: `${inst.name} (${inst.title})`,
        sublabel: `${inst.department || ''} • ${inst.email}`,
        avatar: inst.avatar,
        icon: 'person'
      }))
    ];
  }

  contributorRoleOptions: SelectOption[] = [
    { value: 'authorOnly', label: 'Author', icon: 'edit_note' },
    { value: 'instructor', label: 'Instructor', icon: 'school' },
    { value: 'both', label: 'Both', icon: 'verified_user' }
  ];

  addContributorOptions = computed<SelectOption[]>(() => {
    return [
      { value: '', label: 'Add Contributor...', icon: 'person_add' },
      ...this.lmsService.instructorsRepo().map(inst => ({
        value: inst.id,
        label: `${inst.name} (${inst.title})`,
        sublabel: `${inst.department || ''} • ${inst.email}`,
        avatar: inst.avatar,
        icon: 'person'
      }))
    ];
  });

  getNodeInstructorId(node: CourseStructureNode): string {
    if (!node.instructorTags || node.instructorTags.length === 0) {
      return node.layer === 1 ? '__none__' : '__inherit__';
    }
    if (node.instructorTags[0].id === '__none__') {
      return '__none__';
    }
    return node.instructorTags[0].id;
  }

  isNodeInstructorExplicit(node: CourseStructureNode): boolean {
    return !!(node.instructorTags && node.instructorTags.length > 0 && node.instructorTags[0].id !== '__none__');
  }

  // Topic-wise instructor assignment (Independent per topic/chapter)
  assignTopicInstructor(node: CourseStructureNode, instructorId: string) {
    const layerName = node.layer === 1 ? this.layer1Label() : (node.layer === 2 ? this.layer2Label() : this.layer3Label());

    if (!instructorId || instructorId === '__inherit__') {
      node.instructorTags = [];
      this.structureNodes.set([...this.structureNodes()]);
      const eff = this.getEffectiveNodeInstructor(node);
      this.lmsService.showToast(
        eff 
          ? `${layerName} "${node.title || 'Topic'}" will inherit instructor (${eff.name}).`
          : `Cleared instructor for ${layerName} "${node.title || 'Topic'}".`,
        'info',
        2500,
        'Topic Instructor Updated'
      );
      return;
    }

    if (instructorId === '__none__') {
      node.instructorTags = [{
        id: '__none__',
        name: 'Unassigned',
        email: '',
        avatar: '',
        title: '',
        department: '',
        specialization: []
      }];
      this.structureNodes.set([...this.structureNodes()]);
      this.lmsService.showToast(
        `Set ${layerName} "${node.title || 'Topic'}" to unassigned.`,
        'info',
        2500,
        'Topic Instructor Updated'
      );
      return;
    }

    const inst = this.lmsService.instructorsRepo().find(i => i.id === instructorId) || null;
    node.instructorTags = inst ? [inst] : [];
    this.structureNodes.set([...this.structureNodes()]);

    if (inst) {
      this.lmsService.showToast(
        `Instructor "${inst.name}" assigned to ${layerName} "${node.title || 'Topic'}".`,
        'success',
        3000,
        'Topic Instructor Assigned'
      );
    }
  }

  // Content-wise instructor getters and setters (Independent per lesson/content item)
  getContentInstructor(parentNode: CourseStructureNode, item: CourseContentItem): InstructorRef | null {
    if (item.instructorTags && item.instructorTags.length > 0) {
      if (item.instructorTags[0].id === '__none__') {
        return null;
      }
      return item.instructorTags[0];
    }
    return this.getEffectiveNodeInstructor(parentNode);
  }

  getContentInstructorId(parentNode: CourseStructureNode, item: CourseContentItem): string {
    if (!item.instructorTags || item.instructorTags.length === 0) {
      return '__topic__';
    }
    if (item.instructorTags[0].id === '__none__') {
      return '__none__';
    }
    return item.instructorTags[0].id;
  }

  isContentInstructorCustom(parentNode: CourseStructureNode, item: CourseContentItem): boolean {
    return !!(item.instructorTags && item.instructorTags.length > 0);
  }

  assignContentInstructor(parentNode: CourseStructureNode, item: CourseContentItem, instructorId: string) {
    if (instructorId === '__topic__') {
      this.resetContentInstructorToTopic(parentNode, item);
      return;
    }

    if (!instructorId || instructorId === '__none__') {
      item.instructorTags = [{
        id: '__none__',
        name: 'Unassigned',
        email: '',
        avatar: '',
        title: '',
        department: '',
        specialization: []
      }];
      this.structureNodes.set([...this.structureNodes()]);
      this.lmsService.showToast(
        `Instructor set to unassigned for lesson "${item.title}".`,
        'info',
        2500,
        'Lesson Instructor Updated'
      );
      return;
    }

    const inst = this.lmsService.instructorsRepo().find(i => i.id === instructorId);
    if (!inst) return;

    item.instructorTags = [inst];
    if (!item.authors) item.authors = [];
    if (!item.authors.some(a => a.personId === inst.id)) {
      item.authors.push({
        personId: inst.id,
        name: inst.name,
        email: inst.email,
        avatar: inst.avatar,
        kind: 'instructor',
        source: 'instructor_mgmt'
      });
    }

    this.structureNodes.set([...this.structureNodes()]);
    this.lmsService.showToast(
      `Assigned instructor "${inst.name}" to lesson "${item.title}".`,
      'success',
      3000,
      'Lesson Instructor Assigned'
    );
  }

  resetContentInstructorToTopic(parentNode: CourseStructureNode, item: CourseContentItem) {
    item.instructorTags = [];
    this.structureNodes.set([...this.structureNodes()]);
    const parentInst = this.getEffectiveNodeInstructor(parentNode);
    this.lmsService.showToast(
      parentInst 
        ? `Reset "${item.title}" to inherit from topic (${parentInst.name}).`
        : `Reset "${item.title}" to inherit from topic (currently unassigned).`,
      'info',
      2500,
      'Reset to Topic Default'
    );
  }

  // Batch helpers for user convenience
  applyInstructorToAllTopics(instructorId: string) {
    const inst = this.lmsService.instructorsRepo().find(i => i.id === instructorId) || null;
    const applyToNodes = (nodes: CourseStructureNode[]) => {
      for (const n of nodes) {
        n.instructorTags = inst ? [inst] : [];
        if (n.children) applyToNodes(n.children);
      }
    };
    applyToNodes(this.structureNodes());
    this.structureNodes.set([...this.structureNodes()]);
    if (inst) {
      this.lmsService.showToast(`Applied instructor "${inst.name}" to all topics.`, 'success', 3000, 'Batch Assigned');
    } else {
      this.lmsService.showToast('Cleared instructors across all topics.', 'info', 2500, 'Instructors Cleared');
    }
  }

  resetAllLessonsToInherited() {
    const resetNodes = (nodes: CourseStructureNode[]) => {
      for (const n of nodes) {
        if (n.content) {
          for (const item of n.content) {
            item.instructorTags = [];
          }
        }
        if (n.children) resetNodes(n.children);
      }
    };
    resetNodes(this.structureNodes());
    this.structureNodes.set([...this.structureNodes()]);
    this.lmsService.showToast('All lessons are now set to inherit from their respective topic.', 'info', 3000, 'Inherited Reset');
  }

  onContentInstructorSelectChange(parentNode: CourseStructureNode, item: CourseContentItem, selectedValue: string) {
    if (selectedValue === '__topic__') {
      this.resetContentInstructorToTopic(parentNode, item);
    } else {
      this.assignContentInstructor(parentNode, item, selectedValue);
    }
  }

  // Content Repository Attachment State (§4.3)
  repoSearchQuery = signal<string>('');
  repoFamilyFilter = signal<string>('all');
  repoTypeFilter = signal<string>('all');

  availableRepoItems = computed<RepositoryItem[]>(() => {
    // Only Active items in the current LMS workspace are available for attachment (§5.1)
    const list = this.lmsService.activeLmsRepositoryItems();
    const query = (this.repoSearchQuery() || '').toLowerCase().trim();
    const fam = this.repoFamilyFilter();
    const typ = this.repoTypeFilter();

    return list.filter(item => {
      // Must be Active (§5.1)
      if (item.status !== 'Active') return false;

      // CR-08: Outside-system paper assessments have NO trainee-facing screen and must never appear in online courses / learning player
      if (isOutsideSystemPaperAssessment(item)) return false;

      // Question Banks are authoring pools, not direct trainee learning items
      if (item.contentKind === 'question_bank' || item.type === 'Question Bank / Question Set') return false;

      // Search match
      if (query) {
        const matchTitle = (item.title || '').toLowerCase().includes(query);
        const matchDesc = (item.description || '').toLowerCase().includes(query);
        const matchAuthor = (item.authorNames || []).some(a => a.toLowerCase().includes(query));
        if (!matchTitle && !matchDesc && !matchAuthor) return false;
      }

      // Family match
      if (fam !== 'all' && item.family.toLowerCase() !== fam.toLowerCase()) {
        return false;
      }

      // Type match
      if (typ !== 'all' && item.type !== typ) {
        return false;
      }

      return true;
    });
  });

  // C-18: Direct Learning Content Upload Modal State (Upload New vs Select from Repository)
  contentModalRoute = signal<'upload' | 'repository'>('upload');
  uploadContentTitle = signal<string>('');
  uploadContentType = signal<CourseUploadContentType>('pdf');
  uploadDescription = signal<string>('');
  uploadDownloadable = signal<boolean>(true);
  uploadFileName = signal<string>('');
  uploadFileSizeBytes = signal<number>(0);
  uploadFileSizeLabel = signal<string>('');
  uploadFileDataUrl = signal<string>('');
  uploadStatus = signal<'idle' | 'uploading' | 'ready' | 'failed'>('idle');
  uploadProgress = signal<number>(0);
  uploadError = signal<string | null>(null);
  isReplacingUploadedFile = signal<boolean>(false);

  readonly uploadContentTypeOptions: SelectOption[] = [
    { value: 'audio', label: 'Audio', sublabel: 'MP3, WAV, M4A, OGG (Max 30 MB)', icon: 'headphones' },
    { value: 'video', label: 'Video', sublabel: 'MP4, WebM, MOV (Max 100 MB)', icon: 'smart_display' },
    { value: 'pdf', label: 'PDF', sublabel: 'PDF Document (Max 25 MB)', icon: 'picture_as_pdf' },
    { value: 'document', label: 'Document', sublabel: 'DOC, DOCX, PPTX, XLSX, TXT (Max 25 MB)', icon: 'description' },
    { value: 'other', label: 'Other file', sublabel: 'ZIP, CSV, EPUB, Images (Max 25 MB)', icon: 'attach_file' }
  ];

  activeUploadTypeRule = computed(() => COURSE_UPLOAD_TYPE_CONFIG[this.uploadContentType()]);

  isUploadedFileLargeWarning = computed<boolean>(() => {
    const rule = this.activeUploadTypeRule();
    return this.uploadFileSizeBytes() > rule.mobileWarnMB * 1024 * 1024;
  });

  canSaveUploadedContent = computed<boolean>(() => {
    return (
      this.uploadContentTitle().trim().length > 0 &&
      this.uploadStatus() === 'ready' &&
      this.uploadFileName().trim().length > 0
    );
  });

  getItemGradingLabel(item: RepositoryItem): string {
    return this.lmsService.getRepositoryItemGradingLabel(item);
  }

  getCourseGradingModeDisplay(item: CourseContentItem): string {
    return item.assessment?.gradingMode === 'manual' ? 'Manual grading' : 'System-based marking';
  }

  getContentSourceType(item: CourseContentItem): 'uploaded' | 'repository' {
    if (item.contentSource) return item.contentSource;
    return item.repositoryItemId ? 'repository' : 'repository';
  }

  getContentItemIcon(item: CourseContentItem): string {
    if (item.family === 'assessment') return 'quiz';
    const uType = item.learning?.uploadContentType;
    if (uType && COURSE_UPLOAD_TYPE_CONFIG[uType]) {
      return COURSE_UPLOAD_TYPE_CONFIG[uType].icon;
    }
    switch (item.learning?.subtype) {
      case 'video': return 'smart_display';
      case 'audio': return 'headphones';
      case 'pdf': return 'picture_as_pdf';
      case 'document':
      case 'slides':
      case 'reading': return 'description';
      default: return 'play_lesson';
    }
  }

  private resetUploadDraft() {
    this.uploadContentTitle.set('');
    this.uploadContentType.set('pdf');
    this.uploadDescription.set('');
    this.uploadDownloadable.set(true);
    this.uploadFileName.set('');
    this.uploadFileSizeBytes.set(0);
    this.uploadFileSizeLabel.set('');
    this.uploadFileDataUrl.set('');
    this.uploadStatus.set('idle');
    this.uploadProgress.set(0);
    this.uploadError.set(null);
    this.isReplacingUploadedFile.set(false);
  }

  // Content Modal Operations: Opens Dual-Route Modal (Upload New OR Select from Repository)
  openAddContentModal(nodeId: string, defaultRoute: 'upload' | 'repository' = 'upload') {
    this.activeTargetNodeId.set(nodeId);
    this.activeEditContentId.set(null);
    this.contentModalRoute.set(defaultRoute);
    this.resetUploadDraft();
    this.repoSearchQuery.set('');
    this.repoFamilyFilter.set('all');
    this.repoTypeFilter.set('all');
    this.showContentModal.set(true);
  }

  onUploadContentTypeChange(val: string | string[]) {
    const next = (Array.isArray(val) ? val[0] : val) as CourseUploadContentType;
    if (!next || !COURSE_UPLOAD_TYPE_CONFIG[next]) return;
    this.uploadContentType.set(next);
    this.uploadError.set(null);
  }

  onLearningFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.processCourseLearningFile(file);
    input.value = '';
  }

  private processCourseLearningFile(file: File) {
    this.uploadError.set(null);
    const rule = this.activeUploadTypeRule();
    const maxBytes = rule.maxSizeMB * 1024 * 1024;
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    const acceptedList = rule.accept.split(',').map(s => s.trim().toLowerCase());
    const mimeOk = acceptedList.some(a =>
      a.endsWith('/*') ? file.type.toLowerCase().startsWith(a.replace('/*', '/')) : a === file.type.toLowerCase()
    );
    const extOk = acceptedList.includes(ext);

    if (!mimeOk && !extOk) {
      this.uploadStatus.set('failed');
      this.uploadProgress.set(0);
      const msg = `Unsupported file format "${ext}" for ${rule.label}. Allowed formats: ${rule.extensionsLabel}.`;
      this.uploadError.set(msg);
      this.lmsService.showToast(msg, 'error', 4000, 'Upload Rejected');
      return;
    }

    if (file.size > maxBytes) {
      this.uploadStatus.set('failed');
      this.uploadProgress.set(0);
      const msg = `File "${file.name}" (${formatFileSizeLabel(file.size)}) exceeds the ${rule.maxSizeMB} MB cap for ${rule.label}.`;
      this.uploadError.set(msg);
      this.lmsService.showToast(msg, 'error', 4000, 'File Too Large');
      return;
    }

    // Simulate tracked upload progress; failed upload leaves item uncreated
    this.uploadStatus.set('uploading');
    this.uploadProgress.set(20);

    const finalizeReady = (dataUrl: string) => {
      this.uploadProgress.set(70);
      setTimeout(() => {
        this.uploadFileName.set(file.name);
        this.uploadFileSizeBytes.set(file.size);
        this.uploadFileSizeLabel.set(formatFileSizeLabel(file.size));
        this.uploadFileDataUrl.set(dataUrl);
        this.uploadProgress.set(100);
        this.uploadStatus.set('ready');
        this.uploadError.set(null);
        if (!this.uploadContentTitle().trim()) {
          this.uploadContentTitle.set(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
        }
      }, 220);
    };

    // Avoid encoding huge multi-MB binaries into base64 strings in browser memory; use lightweight object URL if > 4 MB
    if (file.size <= 4 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = Math.min(85, Math.max(25, Math.round((ev.loaded / ev.total) * 80)));
          this.uploadProgress.set(pct);
        }
      };
      reader.onerror = () => {
        this.uploadStatus.set('failed');
        this.uploadProgress.set(0);
        this.uploadError.set('Upload failed while reading the file. No content item was created — please try again.');
      };
      reader.onload = () => {
        finalizeReady(typeof reader.result === 'string' ? reader.result : '');
      };
      reader.readAsDataURL(file);
    } else {
      try {
        const objUrl = URL.createObjectURL(file);
        finalizeReady(objUrl);
      } catch {
        this.uploadStatus.set('failed');
        this.uploadProgress.set(0);
        this.uploadError.set('Upload failed while preparing the file. No content item was created — please retry.');
      }
    }
  }

  saveUploadedContentItem() {
    if (!this.canSaveUploadedContent()) {
      this.uploadError.set('Enter a content title and complete a valid file upload before saving.');
      return;
    }
    const targetNodeId = this.activeTargetNodeId();
    if (!targetNodeId) return;

    const user = this.lmsService.activeUser();
    const targetNode = this.findNodeById(this.structureNodes(), targetNodeId);
    const topicInst = targetNode ? this.getNodeInstructor(targetNode) : null;
    const itemInstructors: InstructorRef[] = topicInst ? [topicInst] : [];
    const uType = this.uploadContentType();
    const editId = this.activeEditContentId();

    const subtypeMap: Record<CourseUploadContentType, any> = {
      audio: 'audio',
      video: 'video',
      pdf: 'pdf',
      document: 'document',
      other: 'other'
    };

    const existingItem = editId && targetNode?.content
      ? targetNode.content.find(c => c.contentId === editId)
      : undefined;

    const contentItem: CourseContentItem = {
      contentId: editId || `cnt-upl-${Date.now()}`,
      title: this.uploadContentTitle().trim(),
      family: 'learning',
      contentSource: 'uploaded',
      savedToRepository: existingItem?.savedToRepository ?? false,
      savedRepositoryItemId: existingItem?.savedRepositoryItemId,
      versionLocked: true,
      order: existingItem?.order || 1,
      instructorTags: existingItem?.instructorTags || itemInstructors,
      learning: {
        subtype: subtypeMap[uType],
        uploadContentType: uType,
        durationMinutes: existingItem?.learning?.durationMinutes || (uType === 'video' ? 12 : uType === 'audio' ? 10 : 5),
        description: this.uploadDescription().trim() || undefined,
        summary: this.uploadDescription().trim() || undefined,
        fileName: this.uploadFileName(),
        fileSizeBytes: this.uploadFileSizeBytes(),
        fileSizeLabel: this.uploadFileSizeLabel(),
        fileDataUrl: this.uploadFileDataUrl(),
        mediaUrl: this.uploadFileDataUrl(),
        attachmentName: this.uploadFileName(),
        attachmentSize: this.uploadFileSizeLabel(),
        downloadable: this.uploadDownloadable(),
        uploadStatus: 'ready',
        uploadProgress: 100
      },
      authors: existingItem?.authors || [
        {
          personId: user.id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          kind: 'both',
          source: 'instructor_mgmt'
        }
      ]
    };

    const upsert = (nodes: CourseStructureNode[]) => {
      for (const n of nodes) {
        if (n.nodeId === targetNodeId) {
          if (!n.content) n.content = [];
          const idx = n.content.findIndex(c => c.contentId === contentItem.contentId);
          if (idx >= 0) {
            // Keep existing order/position in the tree (C-18 Replace File rule)
            contentItem.order = n.content[idx].order || idx + 1;
            n.content[idx] = contentItem;
          } else {
            contentItem.order = n.content.length + 1;
            n.content.push(contentItem);
          }
          return;
        }
        if (n.children) upsert(n.children);
      }
    };

    upsert(this.structureNodes());
    this.structureNodes.set([...this.structureNodes()]);
    this.showContentModal.set(false);
    this.activeEditContentId.set(null);

    this.lmsService.showToast(
      editId
        ? `Updated uploaded learning content "${contentItem.title}" (tree position preserved).`
        : `Uploaded "${contentItem.title}" (${COURSE_UPLOAD_TYPE_CONFIG[uType].label}) directly into this course.`,
      'success',
      3500,
      editId ? 'Content Updated' : 'Learning Content Uploaded'
    );
  }

  saveUploadedItemToRepository(item: CourseContentItem) {
    if (item.contentSource !== 'uploaded' || item.family !== 'learning' || item.savedToRepository) return;

    const uType = item.learning?.uploadContentType || 'document';
    const repoTypeMap: Record<CourseUploadContentType, ContentType> = {
      audio: 'Audio',
      video: 'Video',
      pdf: 'PDF / Document',
      document: 'PDF / Document',
      other: 'PDF / Document'
    };

    const created = this.lmsService.createRepositoryItem(
      {
        title: item.title,
        family: 'Learning',
        type: repoTypeMap[uType],
        description: item.learning?.description || `Saved from course "${this.detailsForm.get('title')?.value || 'Draft Course'}".`,
        authorNames: [this.lmsService.activeUser().name || 'Course Author'],
        hasNoExpiry: true,
        sharingMode: 'Private',
        contentConfig: {
          fileCategory: uType === 'pdf' ? 'PDF' : 'DOCX',
          fileName: item.learning?.fileName || `${item.title}.pdf`,
          fileSize: item.learning?.fileSizeLabel || '1.0 MB',
          fileUrl: item.learning?.fileDataUrl || item.learning?.mediaUrl || '',
          durationMinutes: item.learning?.durationMinutes || 10
        } as any
      },
      false
    );

    item.savedToRepository = true;
    item.savedRepositoryItemId = created.id;
    this.structureNodes.set([...this.structureNodes()]);
  }

  attachRepositoryItem(repoItem: RepositoryItem) {
    const targetNodeId = this.activeTargetNodeId();
    if (!targetNodeId) return;

    const user = this.lmsService.activeUser();
    const targetNode = this.findNodeById(this.structureNodes(), targetNodeId);
    const topicInst = targetNode ? this.getNodeInstructor(targetNode) : null;
    const itemInstructors: InstructorRef[] = topicInst ? [topicInst] : [];

    const isAssessment = repoItem.family === 'Assessment' || repoItem.type === 'Question Bank / Question Set';
    const isLearning = !isAssessment;
    const gradingLabel = this.lmsService.getRepositoryItemGradingLabel(repoItem);

    const contentItem: CourseContentItem = {
      contentId: `cnt-${repoItem.id}-${Date.now()}`,
      title: repoItem.title,
      family: isLearning ? 'learning' : 'assessment',
      contentSource: 'repository',
      repositoryItemId: repoItem.id,
      order: 1,
      instructorTags: itemInstructors,
      learning: isLearning ? {
        subtype: this.mapRepoTypeToLearningSubtype(repoItem.type),
        durationMinutes: (repoItem.contentConfig as any)?.durationMinutes || 15,
        mediaUrl: (repoItem.contentConfig as any)?.videoUrl || (repoItem.contentConfig as any)?.audioUrl || (repoItem.contentConfig as any)?.fileUrl || ''
      } : undefined,
      assessment: isAssessment ? {
        subtype: 'quiz',
        gradingMode: gradingLabel === 'Needs manual grading' ? 'manual' : 'auto',
        passingScorePercent: (repoItem.contentConfig as any)?.passMarkPercent || 80,
        durationMinutes: (repoItem.contentConfig as any)?.timeLimitMinutes || 30,
        instructions: repoItem.description || 'Complete the attached assessment from Content Repository.'
      } : undefined,
      authors: [
        {
          personId: user.id,
          name: (repoItem.authorNames && repoItem.authorNames[0]) || user.name,
          email: user.email,
          avatar: user.avatar,
          kind: 'both',
          source: 'instructor_mgmt'
        }
      ]
    };

    const attach = (nodes: CourseStructureNode[]) => {
      for (const n of nodes) {
        if (n.nodeId === targetNodeId) {
          if (!n.content) n.content = [];
          contentItem.order = n.content.length + 1;
          n.content.push(contentItem);
          return;
        }
        if (n.children) attach(n.children);
      }
    };

    attach(this.structureNodes());
    this.structureNodes.set([...this.structureNodes()]);
    this.showContentModal.set(false);

    this.lmsService.showToast(
      `Attached repository content "${repoItem.title}" (${repoItem.type}) to course topic.`,
      'success',
      3500,
      'Content Attached from Repository'
    );
  }

  private mapRepoTypeToLearningSubtype(type: string): any {
    switch (type) {
      case 'Video': return 'video';
      case 'Audio': return 'audio';
      case 'PDF / Document': return 'document';
      case 'Slides / Presentation': return 'slides';
      case 'Reading': return 'reading';
      case 'Recorded Class': return 'video';
      case 'Book / E-book': return 'document';
      case 'External Link': return 'link';
      default: return 'document';
    }
  }

  openEditContentModal(nodeId: string, item: CourseContentItem) {
    this.activeTargetNodeId.set(nodeId);
    this.activeEditContentId.set(item.contentId);

    // If it is a C-18 directly uploaded learning item, open the Upload / Replace File editor
    if (item.family === 'learning' && item.contentSource === 'uploaded') {
      this.contentModalRoute.set('upload');
      this.isReplacingUploadedFile.set(true);
      this.uploadContentTitle.set(item.title || '');
      this.uploadContentType.set(item.learning?.uploadContentType || 'pdf');
      this.uploadDescription.set(item.learning?.description || item.learning?.summary || '');
      this.uploadDownloadable.set(item.learning?.downloadable ?? true);
      this.uploadFileName.set(item.learning?.fileName || item.learning?.attachmentName || '');
      this.uploadFileSizeBytes.set(item.learning?.fileSizeBytes || 0);
      this.uploadFileSizeLabel.set(item.learning?.fileSizeLabel || item.learning?.attachmentSize || '');
      this.uploadFileDataUrl.set(item.learning?.fileDataUrl || item.learning?.mediaUrl || '');
      this.uploadStatus.set(item.learning?.fileName || item.learning?.mediaUrl ? 'ready' : 'idle');
      this.uploadProgress.set(item.learning?.fileName || item.learning?.mediaUrl ? 100 : 0);
      this.uploadError.set(null);
      this.showContentModal.set(true);
      return;
    }

    const parentNode = this.findNodeById(this.structureNodes(), nodeId);
    const instId = item.instructorTags && item.instructorTags.length > 0
      ? item.instructorTags[0].id
      : (parentNode && this.getNodeInstructor(parentNode) ? '__topic__' : '');

    this.contentForm.patchValue({
      title: item.title,
      family: item.family,
      learningSubtype: item.learning?.subtype || 'video',
      assessmentSubtype: item.assessment?.subtype || 'quiz',
      gradingMode: item.assessment?.gradingMode || 'auto',
      durationMinutes: item.learning?.durationMinutes || item.assessment?.durationMinutes || 15,
      passingScorePct: item.assessment?.passingScorePercent || 80,
      instructions: item.assessment?.instructions || '',
      mediaUrl: item.learning?.mediaUrl || '',
      instructorId: instId
    });
    // For repository-linked items, let the user browse/swap from repository
    this.contentModalRoute.set('repository');
    this.showContentModal.set(true);
  }

  saveContentItem() {
    if (this.contentForm.invalid) return;
    const targetNodeId = this.activeTargetNodeId();
    if (!targetNodeId) return;

    const val = this.contentForm.value;
    const user = this.lmsService.activeUser();

    // Determine instructor for content item
    const targetNode = this.findNodeById(this.structureNodes(), targetNodeId);
    let itemInstructors: InstructorRef[] = [];
    if (val.instructorId === '__topic__' && targetNode) {
      const topicInst = this.getNodeInstructor(targetNode);
      if (topicInst) itemInstructors = [topicInst];
    } else if (val.instructorId) {
      const foundInst = this.lmsService.instructorsRepo().find(i => i.id === val.instructorId);
      if (foundInst) itemInstructors = [foundInst];
    }

    const contentItem: CourseContentItem = {
      contentId: this.activeEditContentId() || `cnt-${Date.now()}`,
      title: val.title.trim(),
      family: val.family,
      order: 1,
      instructorTags: itemInstructors,
      learning: val.family === 'learning' ? {
        subtype: val.learningSubtype,
        durationMinutes: val.durationMinutes,
        mediaUrl: val.mediaUrl
      } : undefined,
      assessment: val.family === 'assessment' ? {
        subtype: val.assessmentSubtype,
        gradingMode: val.gradingMode,
        passingScorePercent: val.passingScorePct,
        durationMinutes: val.durationMinutes,
        instructions: val.instructions
      } : undefined,
      authors: [
        { personId: user.id, name: user.name, email: user.email, avatar: user.avatar, kind: 'both', source: 'instructor_mgmt' },
        ...(itemInstructors.length > 0 && itemInstructors[0].id !== user.id ? [{
          personId: itemInstructors[0].id,
          name: itemInstructors[0].name,
          email: itemInstructors[0].email,
          avatar: itemInstructors[0].avatar,
          kind: 'instructor' as AuthorKind,
          source: 'instructor_mgmt' as const
        }] : [])
      ]
    };

    function attach(nodes: CourseStructureNode[]) {
      for (const n of nodes) {
        if (n.nodeId === targetNodeId) {
          if (!n.content) n.content = [];
          const idx = n.content.findIndex(c => c.contentId === contentItem.contentId);
          if (idx >= 0) {
            contentItem.order = n.content[idx].order || 1;
            n.content[idx] = contentItem;
          } else {
            contentItem.order = n.content.length + 1;
            n.content.push(contentItem);
          }
          return;
        }
        if (n.children) attach(n.children);
      }
    }

    attach(this.structureNodes());
    this.structureNodes.set([...this.structureNodes()]);
    this.showContentModal.set(false);
  }

  deleteContentItem(targetNodeId: string, contentId: string) {
    function del(nodes: CourseStructureNode[]) {
      for (const n of nodes) {
        if (n.nodeId === targetNodeId && n.content) {
          n.content = n.content.filter(c => c.contentId !== contentId);
          return;
        }
        if (n.children) del(n.children);
      }
    }
    del(this.structureNodes());
    this.structureNodes.set([...this.structureNodes()]);
  }

  // Topic Filter / Active View helper
  setInstructorTaggedLayer(layer: 1 | 2 | 3) {
    this.instructorTaggedLayer.set(layer);
  }

  toggleInstructorTag(node: CourseStructureNode, instructor: InstructorRef) {
    if (!node.instructorTags) node.instructorTags = [];
    const exists = node.instructorTags.some(i => i.id === instructor.id);
    if (exists) {
      node.instructorTags = [];
    } else {
      node.instructorTags = [instructor];
    }
    this.structureNodes.set([...this.structureNodes()]);
  }

  isInstructorTagged(node: CourseStructureNode, instructorId: string): boolean {
    return node.instructorTags?.some(i => i.id === instructorId) ?? false;
  }

  // Flattens all topics and sections across all layers for Step 4 & management
  getAllTopicsList(): Array<{ node: CourseStructureNode, layerName: string, path: string, layer: number }> {
    const results: Array<{ node: CourseStructureNode, layerName: string, path: string, layer: number }> = [];
    const traverse = (nodes: CourseStructureNode[], parentPath: string) => {
      for (const n of nodes) {
        const layerName = n.layer === 1 ? this.layer1Label() : (n.layer === 2 ? this.layer2Label() : this.layer3Label());
        const currentPath = parentPath ? `${parentPath} > ${n.title || layerName}` : (n.title || layerName);
        results.push({ node: n, layerName, path: currentPath, layer: n.layer });
        if (n.children && n.children.length > 0) {
          traverse(n.children, currentPath);
        }
      }
    };
    traverse(this.structureNodes(), '');
    return results;
  }

  // Author Tagging for Leaf Content Items (BRD §4.4.2)
  setAuthorKind(item: CourseContentItem, authorIndex: number, kind: AuthorKind) {
    if (item.authors && item.authors[authorIndex]) {
      item.authors[authorIndex].kind = kind;
      this.structureNodes.set([...this.structureNodes()]);
    }
  }

  getAllLeafContentItems(): Array<{ item: CourseContentItem, parentNode: CourseStructureNode, path: string }> {
    const results: Array<{ item: CourseContentItem, parentNode: CourseStructureNode, path: string }> = [];
    const traverse = (nodes: CourseStructureNode[], parentPath: string) => {
      for (const n of nodes) {
        const currentPath = parentPath ? `${parentPath} > ${n.title}` : n.title;
        if (n.content && n.content.length > 0) {
          for (const item of n.content) {
            results.push({ item, parentNode: n, path: currentPath });
          }
        }
        if (n.children && n.children.length > 0) {
          traverse(n.children, currentPath);
        }
      }
    };
    traverse(this.structureNodes(), '');
    return results;
  }

  // Step 4 filters & author attribution helpers
  step4TopicFilter = signal<'all' | number>('all');
  step4ContentFilter = signal<'all' | 'learning' | 'assessment'>('all');

  getFilteredTopicsList() {
    const list = this.getAllTopicsList();
    const filter = this.step4TopicFilter();
    if (filter === 'all') return list;
    return list.filter(item => item.layer === filter);
  }

  getFilteredLeafContentItems() {
    const list = this.getAllLeafContentItems();
    const filter = this.step4ContentFilter();
    if (filter === 'all') return list;
    return list.filter(entry => entry.item.family === filter);
  }

  // Global Author pool options for content tagging (Scoped to current active LMS)
  authorPoolOptions = computed<SelectOption[]>(() => {
    return this.lmsService.activeLmsAuthors().filter(a => a.status === 'Active').map(a => ({
      value: a.id,
      label: `${a.name} (${a.specialization})`,
      sublabel: `${a.email}${a.isInstructor ? ' • Dual-Role Instructor' : ''}`,
      icon: 'edit_note'
    }));
  });

  // Author Role / Kind Options for custom select
  authorKindOptions: SelectOption[] = [
    { value: 'authorOnly', label: 'Author', icon: 'edit_note' },
    { value: 'instructor', label: 'Instructor', icon: 'school' },
    { value: 'both', label: 'Author + Instructor', icon: 'badge' }
  ];

  // Quick Inline Author / Instructor Creation Modal State
  showQuickAuthorModal = signal<boolean>(false);
  quickAuthorTargetItem = signal<CourseContentItem | null>(null);
  quickPersonnelRole = signal<'author' | 'instructor' | 'both'>('author');

  quickRoleOptions: SelectOption[] = [
    { value: 'author', label: 'Content Author', sublabel: 'Curriculum & lesson instructional author', icon: 'edit_note' },
    { value: 'instructor', label: 'Faculty Instructor', sublabel: 'Faculty member delivering course layers', icon: 'school' },
    { value: 'both', label: 'Dual-Role (Author + Instructor)', sublabel: 'Course author with faculty teaching privileges', icon: 'badge' }
  ];

  quickAuthorForm = {
    name: '',
    email: '',
    contactNumber: '',
    specialization: 'Video Scripting & Pedagogical Content',
    bio: ''
  };

  openQuickAuthorModal(itemOrRole?: CourseContentItem | 'author' | 'instructor' | 'both') {
    if (typeof itemOrRole === 'string') {
      this.quickAuthorTargetItem.set(null);
      this.quickPersonnelRole.set(itemOrRole);
    } else {
      if (itemOrRole) this.quickAuthorTargetItem.set(itemOrRole);
      this.quickPersonnelRole.set('author');
    }
    this.quickAuthorForm = {
      name: '',
      email: '',
      contactNumber: '',
      specialization: 'Video Scripting & Pedagogical Content',
      bio: ''
    };
    this.showQuickAuthorModal.set(true);
  }

  closeQuickAuthorModal() {
    this.showQuickAuthorModal.set(false);
    this.quickAuthorTargetItem.set(null);
  }

  onSelectAuthorForContent(item: CourseContentItem, authorId: string | string[]) {
    const id = Array.isArray(authorId) ? authorId[0] : authorId;
    if (id) {
      this.addAuthorToContentItem(item, id);
    }
  }

  saveQuickAuthor() {
    if (!this.quickAuthorForm.name.trim() || !this.quickAuthorForm.email.trim()) {
      this.lmsService.showToast('Please provide full name and email address.', 'error', 3000, 'Required Fields');
      return;
    }

    const role = this.quickPersonnelRole();
    const cleanName = this.quickAuthorForm.name.trim();
    const cleanEmail = this.quickAuthorForm.email.trim();
    const contact = this.quickAuthorForm.contactNumber.trim() || undefined;
    const spec = this.quickAuthorForm.specialization.trim() || 'General Learning Content';
    const bio = this.quickAuthorForm.bio.trim() || undefined;

    let createdAuthorId = '';
    let createdInstructorId = '';

    if (role === 'author') {
      const res = this.lmsService.addAuthor({
        name: cleanName,
        email: cleanEmail,
        contactNumber: contact,
        specialization: spec,
        bio: bio,
        status: 'Active',
        isQuickAdd: true
      });
      if (!res.success) return;
      createdAuthorId = res.author.personId || res.author.id;
    } else if (role === 'instructor') {
      const res = this.lmsService.addInstructor({
        name: cleanName,
        email: cleanEmail,
        contactNumber: contact,
        specialization: spec,
        bio: bio,
        department: 'Academic & Faculty Division',
        title: 'Faculty Instructor',
        status: 'Active',
        isQuickAdd: true
      });
      if (!res.success) return;
      createdInstructorId = res.instructor.id;
    } else {
      const authRes = this.lmsService.addAuthor({
        name: cleanName,
        email: cleanEmail,
        contactNumber: contact,
        specialization: spec,
        bio: bio,
        status: 'Active',
        isQuickAdd: true
      });
      const instRes = this.lmsService.addInstructor({
        name: cleanName,
        email: cleanEmail,
        contactNumber: contact,
        specialization: spec,
        bio: bio,
        department: 'Academic & Faculty Division',
        title: 'Faculty Instructor & Author',
        status: 'Active',
        isQuickAdd: true
      });
      createdAuthorId = authRes.author?.personId || authRes.author?.id || '';
      createdInstructorId = instRes.instructor?.id || '';
    }

    // Auto-tag to Course Instructors (Step 3, C-10) when instructor or both
    if (createdInstructorId && !this.selectedCourseInstructorIds().includes(createdInstructorId)) {
      this.selectedCourseInstructorIds.update(ids => [...ids, createdInstructorId]);
    }

    // Auto-append to Course Authors row list (Step 4, C-15) when author or both
    if (createdAuthorId) {
      const rows = this.courseAuthorRows();
      const emptyRow = rows.find(r => !r.personId);
      if (emptyRow) {
        this.updateAuthorRow(emptyRow.rowId, createdAuthorId);
      } else {
        this.addAuthorRow(createdAuthorId);
      }
    }

    this.lmsService.showToast(
      `Quick-added "${cleanName}" and tagged at the course level.`,
      'success',
      4000,
      'Quick Personnel Added'
    );

    this.closeQuickAuthorModal();
  }

  addAuthorToContentItem(item: CourseContentItem, authorOrInstructorId: string) {
    if (!authorOrInstructorId) return;

    // Check in Active LMS Author pool first
    const author = this.lmsService.activeLmsAuthors().find(a => a.id === authorOrInstructorId || a.personId === authorOrInstructorId);
    if (author) {
      if (!item.authors) item.authors = [];
      const alreadyTagged = item.authors.some(a => 
        (a.personId && (a.personId === author.id || a.personId === author.personId)) ||
        (a.email && a.email.toLowerCase() === author.email.toLowerCase())
      );

      if (!alreadyTagged) {
        item.authors.push({
          personId: author.personId || author.id,
          name: author.name,
          email: author.email,
          avatar: author.avatar,
          kind: author.isInstructor ? 'both' : 'authorOnly',
          source: 'author_pool'
        });
        this.structureNodes.set([...this.structureNodes()]);
        this.lmsService.showToast(`Added Author "${author.name}" to "${item.title}".`, 'success', 2500);
      }
      return;
    }

    // Check in Instructor pool
    const inst = this.lmsService.instructorsRepo().find(i => i.id === authorOrInstructorId);
    if (inst) {
      if (!item.authors) item.authors = [];
      if (!item.authors.some(a => a.personId === inst.id || a.email.toLowerCase() === inst.email.toLowerCase())) {
        item.authors.push({
          personId: inst.id,
          name: inst.name,
          email: inst.email,
          avatar: inst.avatar,
          kind: 'authorOnly',
          source: 'instructor_mgmt'
        });
        this.structureNodes.set([...this.structureNodes()]);
        this.lmsService.showToast(`Added ${inst.name} as contributor to "${item.title}".`, 'success', 2500);
      }
    }
  }

  removeAuthorFromContentItem(item: CourseContentItem, authorIndex: number) {
    if (item.authors && item.authors.length > authorIndex) {
      item.authors.splice(authorIndex, 1);
      this.structureNodes.set([...this.structureNodes()]);
    }
  }

  // Live Validation Check & Deep Dirty-State Snapshot (C-22, C-24)
  courseEntitySnapshot = computed<CourseEntity>(() => {
    this.detailsFormTick();
    this.structureDirtyTick();
    const dVal = this.detailsForm.value;
    const tenant = this.lmsService.activeTenant();
    const lms = this.lmsService.activeLms();
    const user = this.lmsService.activeUser();
    const totalMinutes = this.durationHours() * 60 + this.durationRemainderMinutes();

    return {
      courseId: this.editCourseId() || 'crs-draft',
      code: dVal.code || this.lmsService.generateCourseCode(dVal.title || 'Course', dVal.category || 'General'),
      title: dVal.title || '',
      description: dVal.description || '',
      ownerId: dVal.ownerId || user.id,
      ownerName: user.name,
      ownerEmail: user.email,
      ownerAvatar: user.avatar,
      category: dVal.category,
      tags: this.courseTags(),
      difficulty: dVal.difficulty,
      durationMinutes: totalMinutes,
      coverImage: (dVal.coverImage || '').trim(),
      lmsId: lms?.id || 'LMS-1972-01',
      lmsName: lms?.basicInfo?.lmsName || 'Current LMS',
      tenantId: tenant.id,
      structureConfig: {
        layerCount: this.selectedLayerCount(),
        layerLabels: [this.layer1Label(), this.layer2Label(), this.layer3Label()].slice(0, this.selectedLayerCount())
      },
      structure: this.structureNodes(),
      gradingPolicy: {
        sectionProgression: this.sectionProgression()
      },
      passingRule: {
        completeAllContent: this.passCompleteAllContent(),
        passAssessment: this.passAssessmentRule(),
        combinator: 'AND'
      },
      courseInstructors: this.selectedCourseInstructors(),
      courseAuthors: this.resolvedCourseAuthors(),
      userTagging: {
        accessType: this.accessType(),
        taggedUserIds: this.selectedTaggedUserIds(),
        batchIds: this.selectedBatchIds()
      },
      courseBatches: this.selectedCourseBatches(),
      publishFrom: this.publishFrom(),
      publishUntil: this.publishUntil(),
      reviewsConfig: this.reviewsConfig(),
      skills: this.selectedSkillIds(),
      badgeTemplateId: this.selectedBadgeId(),
      badgeTemplateName: this.selectedBadge()?.name || '',
      certificateTemplateId: this.selectedCertificateId(),
      certificateTemplateName: this.selectedCertificate()?.name || '',
      version: this.existingCourse()?.version || {
        versionNumber: 1,
        label: 'v1.0-draft',
        state: 'draft',
        lockedInPhasesCount: 0
      },
      versionHistory: this.existingCourse()?.versionHistory || [],
      status: this.existingCourse()?.status || 'draft',
      usedInPlansCount: this.existingCourse()?.usedInPlansCount || 0,
      usedInPhasesCount: this.existingCourse()?.usedInPhasesCount || 0,
      createdBy: this.existingCourse()?.createdBy || user.name,
      createdById: this.existingCourse()?.createdById || user.id,
      createdAt: this.existingCourse()?.createdAt || '01/09/2026',
      updatedAt: '01/09/2026'
    };
  });

  private buildComparableStateString(): string {
    const dVal = this.detailsForm.getRawValue();
    return JSON.stringify({
      title: (dVal.title || '').trim(),
      description: (dVal.description || '').trim(),
      category: dVal.category || '',
      difficulty: dVal.difficulty || '',
      durationHours: this.durationHours(),
      durationRemainderMinutes: this.durationRemainderMinutes(),
      coverImage: (dVal.coverImage || '').trim(),
      tags: this.courseTags(),
      layerCount: this.selectedLayerCount(),
      layerLabels: [this.layer1Label(), this.layer2Label(), this.layer3Label()].slice(0, this.selectedLayerCount()),
      structure: this.structureNodes(),
      sectionProgression: this.sectionProgression(),
      passCompleteAllContent: this.passCompleteAllContent(),
      passAssessmentRule: this.passAssessmentRule(),
      courseInstructors: this.selectedCourseInstructorIds(),
      skills: this.selectedSkillIds(),
      badgeId: this.selectedBadgeId(),
      certificateId: this.selectedCertificateId(),
      courseAuthors: this.courseAuthorRows().map(r => r.personId),
      accessType: this.accessType(),
      taggedUserIds: this.selectedTaggedUserIds(),
      batchIds: this.selectedBatchIds(),
      publishFrom: this.publishFrom(),
      publishUntil: this.publishUntil()
    });
  }

  currentComparableState = computed<string>(() => {
    this.detailsFormTick();
    this.structureDirtyTick();
    return this.buildComparableStateString();
  });

  hasUnsavedChanges = computed<boolean>(() => {
    if (this.skipUnsavedGuard()) return false;
    const initial = this.initialStateSnapshot();
    if (!initial) return false;
    return this.currentComparableState() !== initial;
  });

  canSaveChanges = computed<boolean>(() => {
    if (this.isEditMode()) {
      return this.hasUnsavedChanges();
    }
    return true;
  });

  validationResult = computed(() => {
    return validateCourseEntity(this.courseEntitySnapshot());
  });

  courseMetrics = computed(() => {
    return summarizeCourseMetrics(this.courseEntitySnapshot());
  });

  // Helper for field validation
  isFieldInvalid(form: FormGroup, field: string): boolean {
    const ctrl = form.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  /**
   * Dispatches a clear step alert reflecting the 4-step structure (C-19, C-20, C-21, C-22)
   */
  private showStepAlert(step: number, action: 'entered' | 'completed' | 'back' | 'jump' = 'entered') {
    const total = this.totalSteps;
    const stepTitles: Record<number, string> = {
      1: `Step 1 of ${total}: Basic Information`,
      2: `Step 2 of ${total}: Build`,
      3: `Step 3 of ${total}: Tagging, Users & Publishing`,
      4: `Step 4 of ${total}: Review & Save`
    };

    const stepDescriptions: Record<number, string> = {
      1: `Step 1 of ${total} — Basic Information: Enter course details and configure course structure layers.`,
      2: `Step 2 of ${total} — Build: Assemble curriculum nodes, tag course instructors, and configure grading policy & passing rule.`,
      3: `Step 3 of ${total} — Tagging, Users & Publishing: Map skills, credentials, course authors, learner access, and publish schedule.`,
      4: `Step 4 of ${total} — Review & Save: Review course details, structure, and validation before saving.`
    };

    let title = stepTitles[step] || `Step ${step} of ${total}`;
    let badge = `STEP ${step} / ${total}`;
    let type: 'success' | 'info' | 'warning' | 'error' = 'info';

    let msg = stepDescriptions[step] || `Active: Step ${step} of ${total}`;
    if (action === 'completed') {
      const prev = step - 1;
      const prevName = stepTitles[prev]?.split(': ')[1] || `Step ${prev}`;
      const nextName = stepTitles[step]?.split(': ')[1] || `Step ${step}`;
      title = `Step ${prev} Completed`;
      badge = `STEP ${step} / ${total}`;
      msg = `Step ${prev} (${prevName}) completed. Now on Step ${step} of ${total}: ${nextName}.`;
      type = 'success';
    } else if (action === 'back') {
      msg = `Returned to Step ${step} of ${total} (${stepTitles[step]?.split(': ')[1] || ''}).`;
      type = 'info';
    } else if (action === 'jump') {
      msg = `Switched to Step ${step} of ${total} (${stepTitles[step]?.split(': ')[1] || ''}).`;
      type = 'info';
    }

    this.lmsService.showToast(msg, type, 3500, title, badge);
  }

  private validateStep1Fields(): string | null {
    const totalMins = this.durationHours() * 60 + this.durationRemainderMinutes();
    this.detailsForm.patchValue({ durationMinutes: totalMins });
    if (this.detailsForm.invalid || totalMins < 1) {
      this.markFormGroupTouched(this.detailsForm);
      const descVal = (this.detailsForm.get('description')?.value || '').trim();
      if (!this.detailsForm.get('title')?.value?.trim()) return 'Course title is required.';
      if (!descVal) return 'Course description is mandatory (max 500 characters).';
      if (descVal.length > 500) return 'Course description must not exceed 500 characters.';
      if (totalMins < 1) return 'Estimated duration must be at least 1 minute.';
      return 'Please complete all required fields in Step 1.';
    }
    if (
      !this.layer1Label()?.trim() ||
      (this.selectedLayerCount() >= 2 && !this.layer2Label()?.trim()) ||
      (this.selectedLayerCount() === 3 && !this.layer3Label()?.trim())
    ) {
      return 'All active structure layer names in Course Structure are required.';
    }
    return null;
  }

  // Navigation between steps (C-24: unrestricted in edit mode)
  jumpToStep(stepId: number) {
    if (stepId < 1 || stepId > this.totalSteps) return;

    if (!this.isEditMode() && stepId > this.currentStep() && this.currentStep() === 1) {
      const errMsg = this.validateStep1Fields();
      if (errMsg) {
        this.formErrorAlert.set(errMsg);
        this.lmsService.showToast('Step 1 Validation: ' + errMsg, 'error', 4500, 'Step 1 Error', `STEP 1 / ${this.totalSteps}`);
        this.scrollToFirstError();
        return;
      }
    }
    this.formErrorAlert.set(null);

    this.completedSteps.update(set => {
      const next = new Set(set);
      if (this.currentStep() === 1 && !this.validateStep1Fields()) {
        next.add(1);
      } else if (this.currentStep() > 1) {
        next.add(this.currentStep());
      }
      return next;
    });

    this.currentStep.set(stepId);
    this.showStepAlert(stepId, 'jump');
    this.scrollTop();
  }

  nextStep() {
    this.formErrorAlert.set(null);
    const step = this.currentStep();
    const total = this.totalSteps;

    if (step === 1) {
      if (!this.isEditMode()) {
        const errMsg = this.validateStep1Fields();
        if (errMsg) {
          this.formErrorAlert.set(errMsg);
          this.lmsService.showToast('Step 1 Validation: ' + errMsg, 'error', 4500, 'Step 1 Error', `STEP 1 / ${total}`);
          this.scrollToFirstError();
          return;
        }
      }

      this.completedSteps.update(set => new Set(set).add(1));
      this.currentStep.set(2);
      this.showStepAlert(2, 'completed');
      this.scrollTop();
    } else if (step === 2) {
      if (!this.isEditMode()) {
        if (!this.structureNodes() || this.structureNodes().length === 0) {
          this.formErrorAlert.set('At least one curriculum section is required.');
          this.lmsService.showToast('Step 2 Validation: Add at least one curriculum section before proceeding.', 'error', 4500, 'Step 2 Error', `STEP 2 / ${total}`);
          this.scrollToFirstError();
          return;
        }
        if (!this.sectionProgression()) {
          this.formErrorAlert.set('Select a Section Progression rule in Grading Policy.');
          this.lmsService.showToast('Step 2 Validation: Section progression rule is required.', 'error', 4500, 'Step 2 Error', `STEP 2 / ${total}`);
          this.scrollToFirstError();
          return;
        }
        if (!this.passCompleteAllContent() && !this.passAssessmentRule()) {
          this.formErrorAlert.set('Select at least one Course Passing Rule option.');
          this.lmsService.showToast('Step 2 Validation: Select at least one Course Passing Rule.', 'error', 4500, 'Step 2 Error', `STEP 2 / ${total}`);
          this.scrollToFirstError();
          return;
        }
        if (this.passAssessmentRule() && !this.hasAnyAssessment()) {
          this.formErrorAlert.set('Passing rule "Pass the assessment" requires at least one assessment in the course.');
          this.lmsService.showToast('Step 2 Validation: Add an assessment or uncheck "Pass the assessment".', 'error', 4500, 'Step 2 Error', `STEP 2 / ${total}`);
          this.scrollToFirstError();
          return;
        }
      }

      this.completedSteps.update(set => new Set(set).add(2));
      this.currentStep.set(3);
      this.showStepAlert(3, 'completed');
      this.scrollTop();
    } else if (step === 3) {
      if (!this.isEditMode()) {
        if (!this.accessType()) {
          this.formErrorAlert.set('User Tagging: Please select an Access Type (Open to all or Closed batch) before proceeding.');
          this.lmsService.showToast('Step 3 Validation: Access type is required.', 'error', 4500, 'Step 3 Error', `STEP 3 / ${total}`);
          this.scrollToFirstError();
          return;
        }
        if (this.accessType() === 'closed_batch' && this.selectedTaggedUserIds().length === 0 && this.selectedBatchIds().length === 0) {
          this.formErrorAlert.set('Closed batch access requires at least one tagged user or batch.');
          this.lmsService.showToast('Step 3 Validation: Tag at least one user or select/create a batch.', 'error', 4500, 'Step 3 Error', `STEP 3 / ${total}`);
          this.scrollToFirstError();
          return;
        }
        if (!this.publishFrom().trim()) {
          this.formErrorAlert.set('Publish From date (DD/MM/YYYY) is required.');
          this.lmsService.showToast('Step 3 Validation: Publish from date is required.', 'error', 4500, 'Step 3 Error', `STEP 3 / ${total}`);
          this.scrollToFirstError();
          return;
        }
      }

      this.completedSteps.update(set => new Set(set).add(3));
      this.currentStep.set(4);
      this.showStepAlert(4, 'completed');
      this.scrollTop();
    }
  }

  prevStep() {
    this.formErrorAlert.set(null);
    const step = this.currentStep();
    if (step > 1) {
      const prev = step - 1;
      this.currentStep.set(prev);
      this.showStepAlert(prev, 'back');
      this.scrollTop();
    }
  }

  private getExitRoute(): string[] {
    return this.editOrigin() === 'templates' ? ['/courses/templates'] : ['/courses'];
  }

  // C-22 & C-24: Route CanDeactivate guard implementation
  canDeactivate(): boolean | Promise<boolean> {
    if (!this.hasUnsavedChanges()) {
      return true;
    }

    return this.confirmModal
      .confirmDiscard({
        title: this.isEditMode() ? 'Leave without saving changes?' : 'Leave without saving course?',
        message: this.isEditMode()
          ? 'You have unsaved edits to this course. If you leave now, your changes will be lost.'
          : 'You have unsaved progress in this course. You can save it as Incomplete to resume later, or discard your work.',
        showDraftOption: !this.isEditMode(),
        draftText: 'Save as Incomplete & Exit',
        discardText: 'Discard & Leave',
        cancelText: 'Stay on Page'
      })
      .then(result => {
        if (result === 'draft') {
          this.persistDraftOnly();
          this.skipUnsavedGuard.set(true);
          return true;
        }
        if (result === 'discard') {
          this.skipUnsavedGuard.set(true);
          return true;
        }
        return false;
      });
  }

  onCancel() {
    // If nothing changed (e.g., edit mode untouched per C-24), exit immediately without warning
    if (!this.hasUnsavedChanges()) {
      this.skipUnsavedGuard.set(true);
      this.router.navigate(this.getExitRoute());
      return;
    }

    this.confirmModal.confirmDiscard({
      title: this.isEditMode() ? 'Discard Course Edits?' : 'Discard Course Changes?',
      message: this.isEditMode()
        ? 'You have unsaved changes. Are you sure you want to discard them and leave?'
        : 'Are you sure you want to discard your progress? You can save this course as Incomplete to resume later from the Courses list.',
      showDraftOption: !this.isEditMode(),
      draftText: 'Save as Incomplete & Exit',
      discardText: 'Discard & Exit',
      cancelText: 'Continue Editing',
      onDraft: () => this.saveAsDraft(),
      onDiscard: () => {
        this.skipUnsavedGuard.set(true);
        this.router.navigate(this.getExitRoute());
      }
    });
  }

  onReset() {
    this.initDefaultCourse();
    this.formErrorAlert.set(null);
    this.completedSteps.set(new Set<number>());
    this.captureInitialSnapshot();
    this.lmsService.showToast('Step 1 form fields have been reset to default state.', 'info', 4000, 'Step 1 Reset', `STEP 1 / ${this.totalSteps}`);
  }

  private persistDraftOnly() {
    const entity = this.courseEntitySnapshot();
    if (this.isEditMode() && this.editCourseId()) {
      this.lmsService.updateCourseEntity(this.editCourseId()!, entity, true);
    } else {
      this.lmsService.addCourseEntity(entity);
    }
    const title = this.detailsForm.value.title || 'Untitled Course';
    this.lmsService.showToast(
      `Saved "${title}" as Incomplete at Step ${this.currentStep()} of ${this.totalSteps}. Resume anytime from the Courses list.`,
      'success',
      5000,
      'Saved as Incomplete',
      `STEP ${this.currentStep()} / ${this.totalSteps}`
    );
  }

  // Save as Incomplete (C-01, C-19 step count updated)
  saveAsDraft() {
    this.persistDraftOnly();
    this.skipUnsavedGuard.set(true);
    this.router.navigate(['/courses']);
  }

  // C-22 (Save as Template) & C-24 (Save changes — new version)
  saveCourseFinal() {
    if (this.isEditMode() && !this.hasUnsavedChanges()) {
      return;
    }

    this.validationAttempted.set(true);
    const val = this.validationResult();
    if (!val.publishable) {
      const firstErr = val.blockingErrorItems[0];
      const summaryMsg = firstErr
        ? `Step ${firstErr.step} (${firstErr.stepLabel}): ${firstErr.message}`
        : val.blockingErrors[0] || 'Course failed validation gates.';
      this.formErrorAlert.set(
        `Please resolve ${val.blockingErrors.length} validation error${val.blockingErrors.length === 1 ? '' : 's'} below before saving. Click any error to jump straight to its step.`
      );
      this.lmsService.showToast(summaryMsg, 'error', 5000, 'Validation Required', `STEP ${this.totalSteps} / ${this.totalSteps}`);
      this.scrollToFirstError();
      return;
    }

    const res = this.lmsService.saveCourseAndSyncTemplate(this.courseEntitySnapshot(), {
      existingCourseId: this.editCourseId(),
      existingTemplateId: this.editTemplateId(),
      isEditMode: this.isEditMode(),
      changeSummary: this.isEditMode()
        ? 'Updated course configuration via course editor.'
        : 'Created and saved as course template.'
    });

    if (res.success) {
      this.skipUnsavedGuard.set(true);
      this.router.navigate(this.getExitRoute());
    }
  }

  // Legacy alias kept for template compatibility
  publishCourse() {
    this.saveCourseFinal();
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if ((control as any).controls) {
        this.markFormGroupTouched(control as FormGroup);
      }
    });
  }

  private scrollTop() {
    if (typeof window === 'undefined') return;
    const scrollFn = () => {
      const mainEl = document.querySelector('main');
      if (mainEl) {
        mainEl.scrollTo({ top: 0, behavior: 'instant' });
        mainEl.scrollTop = 0;
      }
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const topEl = document.getElementById('course-wizard-top');
      if (topEl) {
        topEl.scrollIntoView({ behavior: 'instant', block: 'start' });
      }
    };
    scrollFn();
    setTimeout(scrollFn, 30);
  }

  private scrollToFirstError() {
    if (typeof window === 'undefined') return;
    setTimeout(() => {
      const errorEl = document.querySelector(
        '#validation-errors-panel, input.ng-invalid, select.ng-invalid, textarea.ng-invalid, app-custom-select.ng-invalid, .border-rose-500, .border-red-500, [aria-invalid="true"], [data-error="true"], .text-rose-500:not(:empty), #form-error-banner'
      );
      if (errorEl) {
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if ((errorEl as HTMLElement).focus && typeof (errorEl as HTMLElement).focus === 'function') {
          (errorEl as HTMLElement).focus();
        }
      } else {
        this.scrollTop();
      }
    }, 60);
  }

  // Extract Course Structure as Template Blueprint (kept for compatibility)
  openSaveAsTemplateModal() {
    this.tplName.set(`${this.detailsForm.value.title || 'Course'} Blueprint Template`);
    this.showSaveAsTemplateModal.set(true);
  }

  confirmSaveAsTemplate() {
    const name = this.tplName().trim();
    if (!name) return;

    let targetId = this.editCourseId();
    if (!targetId) {
      const draft = this.lmsService.addCourseEntity(this.courseEntitySnapshot());
      targetId = draft.courseId;
    }

    const res = this.lmsService.saveCourseStructureAsTemplate(targetId, {
      name,
      scope: this.tplScope()
    });

    if (res.success) {
      this.showSaveAsTemplateModal.set(false);
    }
  }
}

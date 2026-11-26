import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { LmsDataService } from '../../../services/lms-data.service';
import {
  OfflineTraining,
  OfflineTrainingPrerequisite,
  OfflineTrainingCompetency,
  OfflineBatch,
  OfflineDaySchedule,
  OfflineVenueRow,
  OfflinePassingRule,
  OfflinePublishingConfig,
  RecurrenceFrequency,
  RecurrenceEndType,
  OFFLINE_CURRICULUM_CATEGORIES,
  formatRecurrenceSummary,
  generateRecurrencePreview,
  parseDDMMYYYY,
  parseTimeToMinutes,
  formatTime12Hour,
  formatTimeRange,
  doTimeRangesOverlap
} from '../../../models/offline-training.model';
import { isScoredAssessmentType, RepositoryItem } from '../../../models/content-repository.model';
import { StepperComponent, StepperStep } from '../../../components/stepper/stepper.component';
import { CustomSelectComponent, SelectOption } from '../../../components/custom-select/custom-select.component';
import { MultiDatePickerComponent } from '../../../components/multi-date-picker/multi-date-picker.component';
import { BatchAssignmentModalComponent } from '../components/batch-assignment-modal.component';

interface ValidationIssue {
  step: number;
  message: string;
}

@Component({
  selector: 'app-offline-training-create',
  imports: [
    CommonModule,
    RouterModule,
    StepperComponent,
    CustomSelectComponent,
    MultiDatePickerComponent,
    BatchAssignmentModalComponent
  ],
  templateUrl: './offline-training-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OfflineTrainingCreateComponent implements OnInit {
  lmsData = inject(LmsDataService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isEditMode = signal<boolean>(false);
  editingTrainingId = signal<string | null>(null);
  currentStep = signal<number>(1);
  completedSteps = signal<number[]>([]);

  readonly steps: StepperStep[] = [
    { id: 1, title: 'Basic information', shortTitle: 'Basic info', sublabel: 'Identity, dates & outcomes', icon: 'info' },
    { id: 2, title: 'Training structure', shortTitle: 'Structure', sublabel: 'Sessions, instructors & batches', icon: 'account_tree' },
    { id: 3, title: 'Passing rule', shortTitle: 'Passing rule', sublabel: 'Attendance & quiz criteria', icon: 'fact_check' },
    { id: 4, title: 'Preview & Edit', shortTitle: 'Preview & Edit', sublabel: 'Review & edit setup', icon: 'preview' },
    { id: 5, title: 'Publishing', shortTitle: 'Publishing', sublabel: 'Cycle & physical entry', icon: 'rocket_launch' }
  ];

  // =========================================================================
  // STEP 1 STATE · BASIC INFORMATION (OT-01, OT-03, OT-04, OT-05)
  // =========================================================================
  title = signal<string>('');
  code = signal<string>('');
  description = signal<string>('');
  curriculumCategory = signal<string>('');
  coverImage = signal<string>('');
  uploadedCoverFileName = signal<string>('');
  uploadedCoverFileSize = signal<string>('');
  isCoverDraggingOver = signal<boolean>(false);
  coverUploadError = signal<string | null>(null);
  tags = signal<string[]>([]);
  tagDraft = signal<string>('');

  // Legacy preserved arrays (no longer displayed in Step 1 UI)
  prerequisites = signal<OfflineTrainingPrerequisite[]>([]);
  prereqCourseId = signal<string>('');
  prereqCustomText = signal<string>('');

  competencies = signal<OfflineTrainingCompetency[]>([]);
  competencySkillId = signal<string>('');
  competencyCustomText = signal<string>('');

  // OT-05: Estimated days + multi-date session schedule
  estimatedDays = signal<number>(2);
  sessionDates = signal<string[]>(['28/03/2026', '30/03/2026']);

  // =========================================================================
  // STEP 2 STATE · TRAINING STRUCTURE (OT-06, OT-07, OT-08, OT-09)
  // =========================================================================
  sharedContentIds = signal<string[]>([]);
  batches = signal<OfflineBatch[]>([]);
  daySchedules = signal<OfflineDaySchedule[]>([]);
  selectedSkillIds = signal<string[]>([]);
  skillSearchQuery = signal<string>('');

  // Batch Modal State
  isBatchModalOpen = signal<boolean>(false);
  editingBatch = signal<OfflineBatch | null>(null);
  pendingVenueRowTarget = signal<{ dayDate: string; rowId: string } | null>(null);

  // =========================================================================
  // STEP 3 STATE · PASSING RULE (OT-10)
  // =========================================================================
  attendanceEnabled = signal<boolean>(true);
  quizScoreEnabled = signal<boolean>(false);
  selectedAssessmentIds = signal<string[]>([]);
  passMarkPercent = signal<number>(75);

  // =========================================================================
  // STEP 4 STATE · PUBLISHING (OT-11, OT-12)
  // =========================================================================
  publishingMode = signal<'once' | 'recurring'>('once');
  recurrenceFrequency = signal<RecurrenceFrequency>('quarterly');
  recurrenceInterval = signal<number>(1);
  recurrenceEndType = signal<RecurrenceEndType>('occurrences');
  recurrenceEndDate = signal<string>('31/12/2026');
  recurrenceOccurrences = signal<number>(4);
  carryForwardVenuesInstructors = signal<boolean>(true);
  carryForwardBatches = signal<boolean>(false);
  physicalEntryBadging = signal<string>('');

  // Credentials (optional preserved linkage)
  certificateTemplateId = signal<string>('');
  badgeTemplateId = signal<string>('');
  transcriptEnabled = signal<boolean>(true);

  // =========================================================================
  // DROPDOWN OPTIONS & DERIVED COMPUTEDS
  // =========================================================================
  readonly categoryOptions: SelectOption[] = OFFLINE_CURRICULUM_CATEGORIES.map(c => ({
    value: c,
    label: c,
    icon: 'category'
  }));

  readonly frequencyOptions: SelectOption[] = [
    { value: 'daily', label: 'Daily', icon: 'today' },
    { value: 'weekly', label: 'Weekly', icon: 'date_range' },
    { value: 'monthly', label: 'Monthly', icon: 'calendar_month' },
    { value: 'quarterly', label: 'Quarterly', icon: 'event_repeat' },
    { value: 'yearly', label: 'Yearly', icon: 'calendar_today' }
  ];

  // 30-minute session start time options (07:00 AM – 09:00 PM)
  readonly startTimeOptions: SelectOption[] = Array.from({ length: 29 }, (_, idx) => {
    const totalMins = 7 * 60 + idx * 30;
    const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');
    const value = `${hh}:${mm}`;
    return {
      value,
      label: formatTime12Hour(value),
      icon: 'schedule'
    };
  });

  coursePrerequisiteOptions = computed<SelectOption[]>(() => {
    const addedCourseIds = new Set(this.prerequisites().map(p => p.courseId).filter(Boolean));
    return this.lmsData.courses().map(c => ({
      value: c.id,
      label: c.title,
      sublabel: c.category,
      icon: 'school',
      disabled: addedCourseIds.has(c.id)
    }));
  });

  competencySkillOptions = computed<SelectOption[]>(() => {
    const addedSkillIds = new Set(this.competencies().map(c => c.skillId).filter(Boolean));
    return this.lmsData.skills().filter(s => s.status === 'active').map(s => ({
      value: s.skillId,
      label: s.name,
      sublabel: s.clusterName || 'General Cluster',
      icon: 'psychology',
      disabled: addedSkillIds.has(s.skillId)
    }));
  });

  // Multi-select dropdown options & selected IDs for Step 1 Key Learning section
  keyLearningDropdownOptions = computed<SelectOption[]>(() => {
    return this.lmsData.skills()
      .filter(s => s.status === 'active')
      .map(s => ({
        value: s.skillId,
        label: s.name,
        sublabel: s.clusterName || 'General Cluster',
        icon: 'psychology'
      }));
  });

  selectedKeyLearningSkillIds = computed<string[]>(() => {
    return this.competencies()
      .map(c => c.skillId)
      .filter((id): id is string => !!id);
  });

  learningRepositoryItems = computed<RepositoryItem[]>(() => {
    return this.lmsData.activeLmsRepositoryItems().filter(
      item => item.family === 'Learning' && item.status === 'Active'
    );
  });

  learningContentOptions = computed<SelectOption[]>(() => {
    return this.learningRepositoryItems().map(item => ({
      value: item.id,
      label: item.title,
      sublabel: item.type,
      icon: this.getContentTypeIcon(item.type)
    }));
  });

  scoredAssessmentItems = computed<RepositoryItem[]>(() => {
    return this.lmsData.activeLmsRepositoryItems().filter(
      item => item.family === 'Assessment' && item.status === 'Active' && isScoredAssessmentType(item.type)
    );
  });

  selectedAssessmentDetails = computed(() => {
    const ids = this.selectedAssessmentIds();
    return ids
      .map(id => this.scoredAssessmentItems().find(item => item.id === id))
      .filter((item): item is RepositoryItem => !!item)
      .map(item => {
        const gradingLabel = this.lmsData.getRepositoryItemGradingLabel(item) || 'Auto';
        return {
          item,
          gradingLabel,
          isManual: gradingLabel === 'Needs manual grading'
        };
      });
  });

  hasManualGradingAssessment = computed<boolean>(() => {
    return this.quizScoreEnabled() && this.selectedAssessmentDetails().some(d => d.isManual);
  });

  // OT-09: Skill search showing ONLY skill name and skill cluster
  filteredSkillsForStep2 = computed(() => {
    const q = this.skillSearchQuery().toLowerCase().trim();
    const activeSkills = this.lmsData.skills().filter(s => s.status === 'active');
    if (!q) return activeSkills;
    return activeSkills.filter(
      s => s.name.toLowerCase().includes(q) || (s.clusterName || '').toLowerCase().includes(q)
    );
  });

  selectedSkillObjects = computed(() => {
    const ids = new Set(this.selectedSkillIds());
    return this.lmsData.skills().filter(s => ids.has(s.skillId));
  });

  certificateOptions = computed<SelectOption[]>(() => [
    { value: '', label: 'None (No certificate linked)', icon: 'block' },
    ...this.lmsData.certificateTemplates().map(c => ({
      value: c.id,
      label: c.name,
      sublabel: c.status,
      icon: 'workspace_premium'
    }))
  ]);

  badgeOptions = computed<SelectOption[]>(() => [
    { value: '', label: 'None (No badge linked)', icon: 'block' },
    ...this.lmsData.badgeTemplates().map(b => ({
      value: b.templateId,
      label: b.name,
      sublabel: b.status,
      icon: 'military_tech'
    }))
  ]);

  publishingConfig = computed<OfflinePublishingConfig>(() => ({
    mode: this.publishingMode(),
    frequency: this.recurrenceFrequency(),
    interval: Math.max(1, Number(this.recurrenceInterval()) || 1),
    endType: this.recurrenceEndType(),
    endDate: this.recurrenceEndDate().trim(),
    occurrences: Math.max(1, Number(this.recurrenceOccurrences()) || 1),
    carryForwardVenuesInstructors: this.carryForwardVenuesInstructors(),
    carryForwardBatches: this.carryForwardBatches()
  }));

  recurrencePlainSummary = computed<string>(() => {
    return formatRecurrenceSummary(this.sessionDates(), this.publishingConfig());
  });

  recurrencePreviewList = computed(() => {
    return generateRecurrencePreview(this.sessionDates(), this.publishingConfig(), 6);
  });

  // =========================================================================
  // COMPREHENSIVE SPEC §10 VALIDATION (BLOCKING + WARNINGS)
  // =========================================================================
  blockingErrors = computed<ValidationIssue[]>(() => {
    const errors: ValidationIssue[] = [];

    // Step 1
    if (!this.title().trim()) {
      errors.push({ step: 1, message: 'Training title is required.' });
    }
    if (!this.curriculumCategory().trim()) {
      errors.push({ step: 1, message: 'Curriculum category must be selected (OT-01).' });
    }
    if (this.sessionDates().length === 0) {
      errors.push({ step: 1, message: 'Pick at least one session date in the Session Schedule calendar (OT-05).' });
    }

    // Step 2 (Time-slot aware: instructors, rooms & batches can run multiple non-overlapping sessions on the same day)
    const days = this.daySchedules();
    for (const day of days) {
      if (day.venues.length === 0) {
        errors.push({ step: 2, message: `Day ${day.dayNumber} (${day.date}) has no session added.` });
        continue;
      }

      for (let i = 0; i < day.venues.length; i++) {
        const vRow = day.venues[i];
        const sessionLabel = `Day ${day.dayNumber} (${day.date}) · Session ${i + 1}`;
        const rowValidTime = this.hasValidTimeRange(vRow);

        if (!vRow.startTime || !vRow.endTime || !rowValidTime) {
          errors.push({ step: 2, message: `${sessionLabel} requires a valid start and end time.` });
        }

        if (!vRow.venueId) {
          errors.push({ step: 2, message: `${sessionLabel} has no venue selected.` });
        } else if (this.venueHasActiveRooms(vRow.venueId) && !vRow.roomId) {
          errors.push({ step: 2, message: `${sessionLabel} requires a room / hall to be selected for ${vRow.venueName}.` });
        }

        if (!vRow.instructorId) {
          errors.push({ step: 2, message: `${sessionLabel} has no instructor assigned.` });
        }

        if (!vRow.batchIds || vRow.batchIds.length === 0) {
          errors.push({ step: 2, message: `${sessionLabel} has no batch assigned.` });
        }

        // Pairwise time-overlap conflict checks against later sessions on the same day
        if (rowValidTime) {
          for (let j = i + 1; j < day.venues.length; j++) {
            const other = day.venues[j];
            if (!this.hasValidTimeRange(other)) continue;
            if (!doTimeRangesOverlap(vRow.startTime, vRow.endTime, other.startTime, other.endTime)) continue;

            const overlapRange = `${formatTimeRange(vRow.startTime, vRow.endTime)} & ${formatTimeRange(other.startTime, other.endTime)}`;

            if (vRow.instructorId && other.instructorId && vRow.instructorId === other.instructorId) {
              errors.push({
                step: 2,
                message: `Instructor time conflict on Day ${day.dayNumber} (${day.date}): ${vRow.instructorName} is double-booked (${overlapRange}).`
              });
            }

            if (vRow.venueId && other.venueId && vRow.venueId === other.venueId) {
              const hasRooms = this.venueHasActiveRooms(vRow.venueId);
              if (hasRooms) {
                if (vRow.roomId && other.roomId && vRow.roomId === other.roomId) {
                  errors.push({
                    step: 2,
                    message: `Room / hall time conflict on Day ${day.dayNumber} (${day.date}): ${vRow.venueName} (${vRow.roomName}) is double-booked (${overlapRange}).`
                  });
                }
              } else {
                errors.push({
                  step: 2,
                  message: `Venue time conflict on Day ${day.dayNumber} (${day.date}): ${vRow.venueName} is double-booked (${overlapRange}).`
                });
              }
            }

            for (const bId of vRow.batchIds) {
              if (other.batchIds.includes(bId)) {
                const bName = this.getBatchName(bId);
                errors.push({
                  step: 2,
                  message: `Batch time conflict on Day ${day.dayNumber} (${day.date}): "${bName}" has overlapping sessions (${overlapRange}).`
                });
              }
            }
          }
        }
      }
    }

    // Step 3
    if (!this.attendanceEnabled() && !this.quizScoreEnabled()) {
      errors.push({ step: 3, message: 'Select at least one passing rule (Attendance or Minimum Quiz Score).' });
    }
    if (this.quizScoreEnabled()) {
      if (this.selectedAssessmentIds().length === 0) {
        errors.push({ step: 3, message: 'Minimum quiz score is enabled, but no assessment content is selected.' });
      }
      const pm = this.passMarkPercent();
      if (pm === null || pm === undefined || isNaN(pm) || pm < 1 || pm > 100) {
        errors.push({ step: 3, message: 'Set a valid minimum quiz pass mark between 1% and 100%.' });
      }
    }

    // Step 5 (Publishing)
    if (this.publishingMode() === 'recurring') {
      const interval = Number(this.recurrenceInterval());
      if (!interval || interval < 1) {
        errors.push({ step: 5, message: 'Recurrence interval must be at least 1.' });
      }
      if (this.recurrenceEndType() === 'occurrences') {
        const occ = Number(this.recurrenceOccurrences());
        if (!occ || occ < 1) {
          errors.push({ step: 5, message: 'Enter the number of recurring occurrences (at least 1).' });
        }
      }
      if (this.recurrenceEndType() === 'date') {
        const parsedEnd = parseDDMMYYYY(this.recurrenceEndDate());
        if (!parsedEnd) {
          errors.push({ step: 5, message: 'Enter a valid recurrence end date in DD/MM/YYYY format.' });
        }
      }
    }

    if (this.physicalEntryBadging().length > 1000) {
      errors.push({ step: 5, message: 'Physical Entry & Badging cannot exceed 1000 characters.' });
    }

    return errors;
  });

  step1To3BlockingErrors = computed<ValidationIssue[]>(() => {
    return this.blockingErrors().filter(e => e.step <= 3);
  });

  previewStats = computed(() => {
    const days = this.daySchedules();
    let totalSessions = 0;
    const venueIds = new Set<string>();
    const instructorIds = new Set<string>();
    for (const d of days) {
      totalSessions += d.venues.length;
      for (const v of d.venues) {
        if (v.venueId) venueIds.add(v.venueId);
        if (v.instructorId) instructorIds.add(v.instructorId);
      }
    }
    const uniqueTraineeEmails = new Set<string>();
    for (const b of this.batches()) {
      for (const m of b.members) {
        uniqueTraineeEmails.add(m.email.toLowerCase());
      }
    }
    return {
      totalDays: days.length,
      totalSessions,
      uniqueVenues: venueIds.size,
      uniqueInstructors: instructorIds.size,
      totalTrainees: uniqueTraineeEmails.size
    };
  });

  nonBlockingWarnings = computed<ValidationIssue[]>(() => {
    const warnings: ValidationIssue[] = [];

    // Estimate vs picked dates mismatch
    const est = Number(this.estimatedDays());
    const count = this.sessionDates().length;
    if (est > 0 && count > 0 && est !== count) {
      warnings.push({
        step: 1,
        message: `Estimated days (${est}) does not match the number of picked session dates (${count}).`
      });
    }

    // Missing content warning & batch size vs room capacity warning
    const hasShared = this.sharedContentIds().length > 0;
    let hasMissingContentRow = false;

    for (const day of this.daySchedules()) {
      for (const vRow of day.venues) {
        const effectiveCount = vRow.contentOverride ? vRow.contentItemIds.length : this.sharedContentIds().length;
        if (!hasShared && effectiveCount === 0) {
          hasMissingContentRow = true;
        }
        const totalTrainees = this.getRowTraineeCount(vRow);
        if (vRow.roomCapacity && vRow.roomCapacity > 0 && totalTrainees > vRow.roomCapacity) {
          warnings.push({
            step: 2,
            message: `Day ${day.dayNumber} · ${vRow.venueName} (${vRow.roomName || 'Room'}): ${totalTrainees} trainees exceed room capacity (${vRow.roomCapacity}).`
          });
        }
      }
    }

    if (hasMissingContentRow && this.daySchedules().some(d => d.venues.length > 0)) {
      warnings.push({
        step: 2,
        message: 'One or more day/venue rows have no content attached and no shared content set (optional).'
      });
    }

    // Parent plan end-date check when recurring
    if (this.publishingMode() === 'recurring' && this.recurrencePreviewList().length > 0) {
      const lastOcc = this.recurrencePreviewList()[this.recurrencePreviewList().length - 1];
      const lastDt = parseDDMMYYYY(lastOcc.endDate);
      const activePlan = this.lmsData.plans().find(p => p.endDate);
      const planEnd = activePlan?.endDate ? parseDDMMYYYY(activePlan.endDate) : null;
      if (lastDt && planEnd && lastDt.getTime() > planEnd.getTime()) {
        warnings.push({
          step: 5,
          message: `Recurring occurrences extend to ${lastOcc.endDate}, which runs past parent plan "${activePlan?.name}" end date (${activePlan?.endDate}).`
        });
      }
    }

    return warnings;
  });

  stepErrors = computed<Record<number, ValidationIssue[]>>(() => {
    const map: Record<number, ValidationIssue[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const err of this.blockingErrors()) {
      map[err.step].push(err);
    }
    return map;
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      const existing = this.lmsData.getOfflineTrainingById(id);
      if (existing) {
        this.isEditMode.set(true);
        this.editingTrainingId.set(existing.id);
        this.loadExistingTraining(existing);
        return;
      }
    }

    // Initialize sensible new-training defaults
    this.code.set(`OFL-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 899))}`);
    this.curriculumCategory.set('Healthcare & Safety');
    this.batches.set([
      {
        id: 'batch-default-1',
        name: 'Batch 1 — Primary Cohort',
        members: this.lmsData.tenantUsers().slice(0, 3).map(u => ({
          userId: u.id,
          name: u.name,
          email: u.email,
          department: u.department,
          avatar: u.avatar,
          source: 'tagged' as const
        }))
      }
    ]);
    this.syncDaySchedulesWithDates(this.sessionDates());
  }

  private loadExistingTraining(t: OfflineTraining): void {
    this.title.set(t.title || '');
    this.code.set(t.code || '');
    this.description.set(t.description || '');
    this.curriculumCategory.set(
      OFFLINE_CURRICULUM_CATEGORIES.includes(t.category || '') ? (t.category || '') : OFFLINE_CURRICULUM_CATEGORIES[0]
    );
    this.coverImage.set(t.coverImage || '');
    this.tags.set([...(t.tags || t.categoryTags || [])]);
    this.prerequisites.set([...(t.prerequisites || [])].slice(0, 3));
    this.competencies.set([...(t.competencies || [])]);
    this.estimatedDays.set(t.estimatedDays || t.sessionDates?.length || t.durationDays || 1);

    const dates = t.sessionDates && t.sessionDates.length > 0
      ? [...t.sessionDates]
      : (t.sessionMeta?.sessionDate ? [t.sessionMeta.sessionDate] : ['28/03/2026']);
    this.sessionDates.set(dates);

    this.sharedContentIds.set([...(t.sharedContentIds || [])]);
    this.batches.set(
      t.batches && t.batches.length > 0
        ? t.batches.map(b => ({ ...b, members: [...b.members] }))
        : []
    );

    if (t.daySchedules && t.daySchedules.length > 0) {
      this.daySchedules.set(
        t.daySchedules.map(d => ({
          ...d,
          venues: d.venues.map(v => ({
            ...v,
            batchIds: [...v.batchIds],
            contentItemIds: [...v.contentItemIds]
          }))
        }))
      );
    } else {
      this.syncDaySchedulesWithDates(dates);
    }

    this.selectedSkillIds.set([...(t.skillIds || [])]);

    if (t.passingRule) {
      this.attendanceEnabled.set(t.passingRule.attendanceEnabled);
      this.quizScoreEnabled.set(t.passingRule.quizScoreEnabled);
      this.selectedAssessmentIds.set([...t.passingRule.assessmentIds]);
      this.passMarkPercent.set(t.passingRule.passMarkPercent ?? 75);
    } else {
      this.attendanceEnabled.set(t.attendance?.required ?? true);
      this.quizScoreEnabled.set((t.assessments?.length || 0) > 0);
    }

    if (t.publishing) {
      this.publishingMode.set(t.publishing.mode);
      this.recurrenceFrequency.set(t.publishing.frequency);
      this.recurrenceInterval.set(t.publishing.interval || 1);
      this.recurrenceEndType.set(t.publishing.endType);
      this.recurrenceEndDate.set(t.publishing.endDate || '31/12/2026');
      this.recurrenceOccurrences.set(t.publishing.occurrences || 4);
      this.carryForwardVenuesInstructors.set(t.publishing.carryForwardVenuesInstructors);
      this.carryForwardBatches.set(t.publishing.carryForwardBatches);
    }

    this.physicalEntryBadging.set((t.physicalEntryBadging || '').slice(0, 1000));
    this.certificateTemplateId.set(t.outputs?.certificateTemplateId || '');
    this.badgeTemplateId.set(t.outputs?.badgeTemplateId || '');
    this.transcriptEnabled.set(t.outputs?.transcriptEnabled ?? true);
    this.completedSteps.set([1, 2, 3, 4, 5]);
  }

  // =========================================================================
  // NAVIGATION BETWEEN 5 STEPS
  // =========================================================================
  goToStep(stepId: number): void {
    if (stepId < 1 || stepId > 5) return;
    if (stepId === 2) {
      this.syncDaySchedulesWithDates(this.sessionDates());
    }
    this.currentStep.set(stepId);
    this.scrollToTop();
  }

  private scrollToTop(): void {
    const resetScroll = () => {
      const mainEl = document.querySelector('main');
      if (mainEl) {
        mainEl.scrollTop = 0;
      }
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetScroll();
    requestAnimationFrame(() => resetScroll());
  }

  nextStep(): void {
    const cur = this.currentStep();
    this.completedSteps.update(list => (list.includes(cur) ? list : [...list, cur]));
    if (cur < 5) {
      this.goToStep(cur + 1);
    }
  }

  prevStep(): void {
    const cur = this.currentStep();
    if (cur > 1) {
      this.goToStep(cur - 1);
    }
  }

  // =========================================================================
  // STEP 1 HANDLERS
  // =========================================================================
  onInputString(target: ReturnType<typeof signal<string>>, event: Event): void {
    target.set((event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }

  onEstimatedDaysInput(event: Event): void {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    this.estimatedDays.set(isNaN(val) || val < 1 ? 1 : val);
  }

  onSessionDatesChange(dates: string[]): void {
    this.sessionDates.set(dates);
    this.syncDaySchedulesWithDates(dates);
  }

  onCoverFileUpload(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.processCoverImageFile(file);
    input.value = '';
  }

  onCoverDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isCoverDraggingOver.set(true);
  }

  onCoverDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isCoverDraggingOver.set(false);
  }

  onCoverDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isCoverDraggingOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.processCoverImageFile(file);
    }
  }

  private processCoverImageFile(file: File): void {
    this.coverUploadError.set(null);
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type) && !file.type.startsWith('image/')) {
      const msg = 'Unsupported format. Please upload a JPEG, JPG, PNG, WebP, or SVG image.';
      this.coverUploadError.set(msg);
      this.lmsData.showToast(msg, 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Image exceeds the 5 MB maximum size limit.';
      this.coverUploadError.set(msg);
      this.lmsData.showToast(msg, 'error');
      return;
    }
    const sizeLabel = file.size >= 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.coverImage.set(reader.result);
        this.uploadedCoverFileName.set(file.name);
        this.uploadedCoverFileSize.set(sizeLabel);
        this.coverUploadError.set(null);
      }
    };
    reader.readAsDataURL(file);
  }

  clearCoverImage(): void {
    this.coverImage.set('');
    this.uploadedCoverFileName.set('');
    this.uploadedCoverFileSize.set('');
    this.coverUploadError.set(null);
  }

  addTag(): void {
    const val = this.tagDraft().trim();
    if (!val) return;
    if (!this.tags().some(t => t.toLowerCase() === val.toLowerCase())) {
      this.tags.update(list => [...list, val]);
    }
    this.tagDraft.set('');
  }

  onTagKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.addTag();
    }
  }

  removeTag(tag: string): void {
    this.tags.update(list => list.filter(t => t !== tag));
  }

  // OT-02: Course prerequisites (max 3)
  addPrerequisiteFromCourse(): void {
    if (this.prerequisites().length >= 3) return;
    const courseId = this.prereqCourseId();
    if (!courseId) return;
    const course = this.lmsData.courses().find(c => c.id === courseId);
    if (!course) return;
    if (this.prerequisites().some(p => p.courseId === courseId)) return;

    this.prerequisites.update(list => [
      ...list,
      { id: `pre-${Date.now()}`, courseId: course.id, title: course.title }
    ]);
    this.prereqCourseId.set('');
  }

  addCustomPrerequisite(): void {
    if (this.prerequisites().length >= 3) return;
    const text = this.prereqCustomText().trim();
    if (!text) return;
    this.prerequisites.update(list => [
      ...list,
      { id: `pre-${Date.now()}`, title: text }
    ]);
    this.prereqCustomText.set('');
  }

  removePrerequisite(id: string): void {
    this.prerequisites.update(list => list.filter(p => p.id !== id));
  }

  // OT-02: Key learning competencies (max 4)
  addCompetencyFromSkill(): void {
    if (this.competencies().length >= 4) return;
    const skillId = this.competencySkillId();
    if (!skillId) return;
    const skill = this.lmsData.skills().find(s => s.skillId === skillId);
    if (!skill) return;
    if (this.competencies().some(c => c.skillId === skillId)) return;

    this.competencies.update(list => [
      ...list,
      { id: `comp-${Date.now()}`, skillId: skill.skillId, label: skill.name, clusterName: skill.clusterName }
    ]);
    this.competencySkillId.set('');
  }

  addCustomCompetency(): void {
    if (this.competencies().length >= 4) return;
    const text = this.competencyCustomText().trim();
    if (!text) return;
    this.competencies.update(list => [
      ...list,
      { id: `comp-${Date.now()}`, label: text }
    ]);
    this.competencyCustomText.set('');
  }

  onKeyLearningSelectionChange(skillIds: string[]): void {
    const selectedIds = Array.isArray(skillIds) ? skillIds : [];
    const skills = this.lmsData.skills();
    const existingBySkillId = new Map(
      this.competencies()
        .filter(c => !!c.skillId)
        .map(c => [c.skillId!, c])
    );
    const customCompetencies = this.competencies().filter(c => !c.skillId);

    const mappedSkillCompetencies: OfflineTrainingCompetency[] = selectedIds
      .map((skillId): OfflineTrainingCompetency | null => {
        const existing = existingBySkillId.get(skillId);
        if (existing) return existing;
        const skill = skills.find(s => s.skillId === skillId);
        if (!skill) return null;
        return {
          id: `comp-${skill.skillId}`,
          skillId: skill.skillId,
          label: skill.name,
          clusterName: skill.clusterName
        };
      })
      .filter((c): c is OfflineTrainingCompetency => c !== null);

    this.competencies.set([...mappedSkillCompetencies, ...customCompetencies]);
  }

  removeCompetency(id: string): void {
    this.competencies.update(list => list.filter(c => c.id !== id));
  }

  // =========================================================================
  // STEP 2 HANDLERS · DAY → VENUE → INSTRUCTOR → BATCH → CONTENT (OT-07/08/09)
  // =========================================================================
  private syncDaySchedulesWithDates(dates: string[]): void {
    const existingByDate = new Map(this.daySchedules().map(d => [d.date, d]));
    const next: OfflineDaySchedule[] = dates.map((date, idx) => {
      const found = existingByDate.get(date);
      if (found) {
        return { ...found, dayNumber: idx + 1 };
      }
      return {
        dayNumber: idx + 1,
        date,
        venues: [this.createBlankVenueRow()]
      };
    });
    this.daySchedules.set(next);
  }

  private createBlankVenueRow(): OfflineVenueRow {
    return {
      id: `vrow-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      venueId: '',
      venueName: '',
      roomId: '',
      roomName: '',
      roomCapacity: undefined,
      startTime: '',
      endTime: '',
      instructorId: '',
      instructorName: '',
      batchIds: [],
      contentOverride: false,
      contentItemIds: []
    };
  }

  hasValidTimeRange(row: OfflineVenueRow): boolean {
    const start = parseTimeToMinutes(row.startTime);
    const end = parseTimeToMinutes(row.endTime);
    return start !== null && end !== null && end > start;
  }

  formatRowTimeRange(row: OfflineVenueRow): string {
    return formatTimeRange(row.startTime, row.endTime);
  }

  getEndTimeOptions(startTime?: string): SelectOption[] {
    const startMins = parseTimeToMinutes(startTime);
    if (startMins === null) return [];
    const options: SelectOption[] = [];
    for (let mins = startMins + 30; mins <= 22 * 60; mins += 30) {
      const hh = String(Math.floor(mins / 60)).padStart(2, '0');
      const mm = String(mins % 60).padStart(2, '0');
      const value = `${hh}:${mm}`;
      const diff = mins - startMins;
      const hrs = Math.floor(diff / 60);
      const rem = diff % 60;
      const durationLabel = hrs > 0 && rem > 0
        ? `${hrs}h ${rem}m`
        : hrs > 0
          ? `${hrs}h`
          : `${rem}m`;
      options.push({
        value,
        label: formatTime12Hour(value),
        sublabel: `Duration: ${durationLabel}`,
        icon: 'schedule'
      });
    }
    return options;
  }

  onStartTimeChange(dayDate: string, rowId: string, startTime: string): void {
    const startMins = parseTimeToMinutes(startTime);
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => {
          if (v.id !== rowId) return v;
          if (!startTime || startMins === null) {
            return {
              ...v,
              startTime: '',
              endTime: '',
              instructorId: '',
              instructorName: '',
              instructorEmail: '',
              instructorAvatar: undefined,
              venueId: '',
              venueName: '',
              roomId: '',
              roomName: '',
              roomCapacity: undefined
            };
          }
          const endMins = parseTimeToMinutes(v.endTime);
          const keepEnd = endMins !== null && endMins > startMins;
          return {
            ...v,
            startTime,
            endTime: keepEnd ? v.endTime : '',
            ...(keepEnd ? {} : {
              instructorId: '',
              instructorName: '',
              instructorEmail: '',
              instructorAvatar: undefined,
              venueId: '',
              venueName: '',
              roomId: '',
              roomName: '',
              roomCapacity: undefined
            })
          };
        })
      };
    }));
    this.reconcileTimeConflicts(dayDate, rowId);
  }

  onEndTimeChange(dayDate: string, rowId: string, endTime: string): void {
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => {
          if (v.id !== rowId) return v;
          if (!endTime) {
            return {
              ...v,
              endTime: '',
              instructorId: '',
              instructorName: '',
              instructorEmail: '',
              instructorAvatar: undefined,
              venueId: '',
              venueName: '',
              roomId: '',
              roomName: '',
              roomCapacity: undefined
            };
          }
          return { ...v, endTime };
        })
      };
    }));
    this.reconcileTimeConflicts(dayDate, rowId);
  }

  private reconcileTimeConflicts(dayDate: string, rowId: string): void {
    const day = this.daySchedules().find(d => d.date === dayDate);
    if (!day) return;
    const row = day.venues.find(v => v.id === rowId);
    if (!row || !this.hasValidTimeRange(row)) return;

    const overlappingRows = day.venues.filter(
      v => v.id !== rowId && this.hasValidTimeRange(v) && doTimeRangesOverlap(row.startTime, row.endTime, v.startTime, v.endTime)
    );
    if (overlappingRows.length === 0) return;

    const conflictingInstRow = row.instructorId
      ? overlappingRows.find(v => v.instructorId === row.instructorId)
      : undefined;

    let clearWholeVenue = false;
    let clearRoomOnly = false;
    let conflictingRoomRow: OfflineVenueRow | undefined;
    let conflictingVenueRow: OfflineVenueRow | undefined;

    if (row.venueId) {
      const venue = this.lmsData.getVenueById(row.venueId);
      const activeRooms = (venue?.rooms || []).filter(r => r.status === 'active');
      const overlappingSameVenue = overlappingRows.filter(v => v.venueId === row.venueId);

      if (activeRooms.length > 0) {
        const bookedRoomIds = new Set(overlappingSameVenue.map(v => v.roomId).filter((id): id is string => !!id));
        const freeRooms = activeRooms.filter(r => !bookedRoomIds.has(r.roomId));

        if (freeRooms.length === 0) {
          clearWholeVenue = true;
          conflictingVenueRow = overlappingSameVenue[0];
        } else if (row.roomId && bookedRoomIds.has(row.roomId)) {
          clearRoomOnly = true;
          conflictingRoomRow = overlappingSameVenue.find(v => v.roomId === row.roomId);
        }
      } else if (overlappingSameVenue.length > 0) {
        clearWholeVenue = true;
        conflictingVenueRow = overlappingSameVenue[0];
      }
    }

    const conflictingBatchIds = row.batchIds.filter(bId =>
      overlappingRows.some(v => v.batchIds.includes(bId))
    );

    if (!conflictingInstRow && !clearWholeVenue && !clearRoomOnly && conflictingBatchIds.length === 0) return;

    if (conflictingInstRow) {
      this.lmsData.showToast(
        `${row.instructorName} is unavailable for ${formatTimeRange(row.startTime, row.endTime)} (busy ${formatTimeRange(conflictingInstRow.startTime, conflictingInstRow.endTime)}). Please select an available instructor.`,
        'warning',
        4200,
        'Instructor Unavailable'
      );
    }

    if (clearWholeVenue && conflictingVenueRow) {
      const hasRooms = this.venueHasActiveRooms(row.venueId);
      this.lmsData.showToast(
        hasRooms
          ? `All rooms at ${row.venueName} are booked for ${formatTimeRange(row.startTime, row.endTime)}. Please select another available venue.`
          : `${row.venueName} is unavailable for ${formatTimeRange(row.startTime, row.endTime)} (booked ${formatTimeRange(conflictingVenueRow.startTime, conflictingVenueRow.endTime)}). Please select an available venue.`,
        'warning',
        4200,
        hasRooms ? 'Venue Fully Booked' : 'Venue Unavailable'
      );
    } else if (clearRoomOnly && conflictingRoomRow) {
      this.lmsData.showToast(
        `${row.roomName} at ${row.venueName} is unavailable for ${formatTimeRange(row.startTime, row.endTime)} (booked ${formatTimeRange(conflictingRoomRow.startTime, conflictingRoomRow.endTime)}). Please select another available room.`,
        'warning',
        4200,
        'Room / Hall Unavailable'
      );
    }

    if (conflictingBatchIds.length > 0) {
      const names = conflictingBatchIds.map(id => this.getBatchName(id)).join(', ');
      this.lmsData.showToast(
        `Removed overlapping batch (${names}) for ${formatTimeRange(row.startTime, row.endTime)}.`,
        'warning',
        3600,
        'Batch Time Conflict'
      );
    }

    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => {
          if (v.id !== rowId) return v;
          return {
            ...v,
            ...(conflictingInstRow ? {
              instructorId: '',
              instructorName: '',
              instructorEmail: '',
              instructorAvatar: undefined
            } : {}),
            ...(clearWholeVenue ? {
              venueId: '',
              venueName: '',
              roomId: '',
              roomName: '',
              roomCapacity: undefined
            } : clearRoomOnly ? {
              roomId: '',
              roomName: '',
              roomCapacity: undefined
            } : {}),
            batchIds: v.batchIds.filter(bId => !conflictingBatchIds.includes(bId))
          };
        })
      };
    }));
  }

  addVenueToDay(dayDate: string): void {
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return { ...d, venues: [...d.venues, this.createBlankVenueRow()] };
    }));
  }

  removeVenueRow(dayDate: string, rowId: string): void {
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return { ...d, venues: d.venues.filter(v => v.id !== rowId) };
    }));
  }

  venueHasActiveRooms(venueId?: string): boolean {
    if (!venueId) return false;
    const venue = this.lmsData.getVenueById(venueId);
    return !!venue && Array.isArray(venue.rooms) && venue.rooms.some(r => r.status === 'active');
  }

  getVenueOptionsForRow(day: OfflineDaySchedule, currentRowId: string): SelectOption[] {
    const currentRow = day.venues.find(v => v.id === currentRowId);
    if (!currentRow || !this.hasValidTimeRange(currentRow)) {
      return [];
    }

    const activeVenues = this.lmsData.activeVenues();
    const availableOptions: SelectOption[] = [];
    const unavailableOptions: SelectOption[] = [];

    for (const v of activeVenues) {
      const activeRooms = (v.rooms || []).filter(r => r.status === 'active');
      const otherSessions = day.venues.filter(
        other => other.id !== currentRowId && other.venueId === v.venueId && this.hasValidTimeRange(other)
      );

      const overlappingSessions = otherSessions.filter(other =>
        doTimeRangesOverlap(currentRow.startTime, currentRow.endTime, other.startTime, other.endTime)
      );

      if (activeRooms.length > 0) {
        const bookedRoomIds = new Set(
          overlappingSessions.map(s => s.roomId).filter((id): id is string => !!id)
        );
        const freeRooms = activeRooms.filter(r => !bookedRoomIds.has(r.roomId));

        if (freeRooms.length === 0) {
          const bookedRanges = Array.from(
            new Set(overlappingSessions.map(s => formatTimeRange(s.startTime, s.endTime)))
          ).join(', ');
          unavailableOptions.push({
            value: v.venueId,
            label: v.name,
            sublabel: `All ${activeRooms.length} room${activeRooms.length === 1 ? '' : 's'} booked (${bookedRanges})`,
            icon: 'location_city',
            disabled: true,
            badge: 'Unavailable',
            badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
          });
        } else {
          const bookedCount = activeRooms.length - freeRooms.length;
          const nonOverlappingTimes = Array.from(
            new Set(
              otherSessions
                .filter(s => !doTimeRangesOverlap(currentRow.startTime, currentRow.endTime, s.startTime, s.endTime))
                .map(s => formatTimeRange(s.startTime, s.endTime))
            )
          ).join(', ');

          let sublabel = `${v.address?.city || 'Bangladesh'} • ${activeRooms.length} room${activeRooms.length === 1 ? '' : 's'} free`;
          if (bookedCount > 0) {
            sublabel = `${freeRooms.length} of ${activeRooms.length} rooms free • ${bookedCount} booked this slot`;
          } else if (nonOverlappingTimes) {
            sublabel = `All ${activeRooms.length} room${activeRooms.length === 1 ? '' : 's'} free • Earlier/later: ${nonOverlappingTimes}`;
          }

          availableOptions.push({
            value: v.venueId,
            label: v.name,
            sublabel,
            icon: 'location_city',
            disabled: false,
            badge: bookedCount > 0 ? `${freeRooms.length}/${activeRooms.length} Free` : 'Available',
            badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
          });
        }
      } else {
        // Venue has no individual rooms configured — treat the venue itself as a single bookable space
        const overlappingSession = overlappingSessions[0];
        if (overlappingSession) {
          const bookedRange = formatTimeRange(overlappingSession.startTime, overlappingSession.endTime);
          unavailableOptions.push({
            value: v.venueId,
            label: v.name,
            sublabel: `Booked ${bookedRange}`,
            icon: 'location_city',
            disabled: true,
            badge: 'Unavailable',
            badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
          });
        } else {
          const otherTimes = otherSessions.map(s => formatTimeRange(s.startTime, s.endTime)).join(', ');
          availableOptions.push({
            value: v.venueId,
            label: v.name,
            sublabel: otherTimes
              ? `Free this slot • Earlier/later: ${otherTimes}`
              : `${v.address?.city || 'Bangladesh'} • Main Venue`,
            icon: 'location_city',
            disabled: false,
            badge: 'Available',
            badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
          });
        }
      }
    }

    // Show Available venues first, followed by Unavailable venues
    return [...availableOptions, ...unavailableOptions];
  }

  getVenueAvailabilitySummary(day: OfflineDaySchedule, currentRowId: string): { available: number; unavailable: number } {
    const options = this.getVenueOptionsForRow(day, currentRowId);
    let available = 0;
    let unavailable = 0;
    for (const opt of options) {
      if (opt.disabled) unavailable++;
      else available++;
    }
    return { available, unavailable };
  }

  getRoomOptionsForRow(day: OfflineDaySchedule, currentRowId: string, venueId: string): SelectOption[] {
    if (!venueId) return [];
    const venue = this.lmsData.getVenueById(venueId);
    if (!venue) return [];
    const currentRow = day.venues.find(v => v.id === currentRowId);
    if (!currentRow || !this.hasValidTimeRange(currentRow)) return [];

    const activeRooms = (venue.rooms || []).filter(r => r.status === 'active');
    const availableOptions: SelectOption[] = [];
    const unavailableOptions: SelectOption[] = [];

    for (const r of activeRooms) {
      const otherRoomSessions = day.venues.filter(
        other =>
          other.id !== currentRowId &&
          other.venueId === venueId &&
          other.roomId === r.roomId &&
          this.hasValidTimeRange(other)
      );

      const overlappingSession = otherRoomSessions.find(other =>
        doTimeRangesOverlap(currentRow.startTime, currentRow.endTime, other.startTime, other.endTime)
      );

      if (overlappingSession) {
        unavailableOptions.push({
          value: r.roomId,
          label: r.name,
          sublabel: `Booked ${formatTimeRange(overlappingSession.startTime, overlappingSession.endTime)} • ${r.capacity} seats`,
          icon: 'meeting_room',
          disabled: true,
          badge: 'Unavailable',
          badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
        });
      } else {
        const otherTimes = otherRoomSessions.map(s => formatTimeRange(s.startTime, s.endTime)).join(', ');
        availableOptions.push({
          value: r.roomId,
          label: r.name,
          sublabel: otherTimes
            ? `Capacity: ${r.capacity} seats • Earlier/later: ${otherTimes}`
            : `Capacity: ${r.capacity} seats`,
          icon: 'meeting_room',
          disabled: false,
          badge: 'Available',
          badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
        });
      }
    }

    // Show Available rooms first, followed by Unavailable rooms
    return [...availableOptions, ...unavailableOptions];
  }

  getRoomAvailabilitySummary(day: OfflineDaySchedule, currentRowId: string, venueId: string): { available: number; unavailable: number } {
    const options = this.getRoomOptionsForRow(day, currentRowId, venueId);
    let available = 0;
    let unavailable = 0;
    for (const opt of options) {
      if (opt.disabled) unavailable++;
      else available++;
    }
    return { available, unavailable };
  }

  getInstructorOptionsForRow(day: OfflineDaySchedule, currentRowId: string): SelectOption[] {
    const currentRow = day.venues.find(v => v.id === currentRowId);
    if (!currentRow || !this.hasValidTimeRange(currentRow)) {
      return [];
    }

    const activeInstructors = this.lmsData.instructors().filter(i => i.status === 'Active');
    const availableOptions: SelectOption[] = [];
    const unavailableOptions: SelectOption[] = [];

    for (const inst of activeInstructors) {
      const otherSessions = day.venues.filter(
        v => v.id !== currentRowId && v.instructorId === inst.id && this.hasValidTimeRange(v)
      );

      const overlappingSession = otherSessions.find(v =>
        doTimeRangesOverlap(currentRow.startTime, currentRow.endTime, v.startTime, v.endTime)
      );

      if (overlappingSession) {
        const busyRange = formatTimeRange(overlappingSession.startTime, overlappingSession.endTime);
        const venueSuffix = overlappingSession.venueName ? ` • ${overlappingSession.venueName}` : '';
        unavailableOptions.push({
          value: inst.id,
          label: inst.name,
          sublabel: `Busy ${busyRange}${venueSuffix}`,
          avatar: inst.avatar,
          disabled: true,
          badge: 'Unavailable',
          badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
        });
      } else {
        const otherTimes = otherSessions.map(s => formatTimeRange(s.startTime, s.endTime)).join(', ');
        availableOptions.push({
          value: inst.id,
          label: inst.name,
          sublabel: otherTimes
            ? `Free this slot • Earlier/later: ${otherTimes}`
            : inst.email,
          avatar: inst.avatar,
          disabled: false,
          badge: 'Available',
          badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
        });
      }
    }

    // Show Available instructors first, followed by Unavailable instructors
    return [...availableOptions, ...unavailableOptions];
  }

  getInstructorAvailabilitySummary(day: OfflineDaySchedule, currentRowId: string): { available: number; unavailable: number } {
    const options = this.getInstructorOptionsForRow(day, currentRowId);
    let available = 0;
    let unavailable = 0;
    for (const opt of options) {
      if (opt.disabled) unavailable++;
      else available++;
    }
    return { available, unavailable };
  }

  onVenueChange(dayDate: string, rowId: string, venueId: string): void {
    if (!venueId) {
      this.daySchedules.update(days => days.map(d => {
        if (d.date !== dayDate) return d;
        return {
          ...d,
          venues: d.venues.map(v => v.id !== rowId ? v : {
            ...v,
            venueId: '',
            venueName: '',
            roomId: '',
            roomName: '',
            roomCapacity: undefined
          })
        };
      }));
      return;
    }

    const venue = this.lmsData.getVenueById(venueId);
    const day = this.daySchedules().find(d => d.date === dayDate);
    const currentRow = day?.venues.find(v => v.id === rowId);
    const activeRooms = (venue?.rooms || []).filter(r => r.status === 'active');

    // Pick first room not booked during an overlapping time slot (never fall back to a booked room)
    const firstAvailableRoom = activeRooms.find(r => {
      if (!day || !currentRow || !this.hasValidTimeRange(currentRow)) return true;
      return !day.venues.some(
        other =>
          other.id !== rowId &&
          other.venueId === venueId &&
          other.roomId === r.roomId &&
          this.hasValidTimeRange(other) &&
          doTimeRangesOverlap(currentRow.startTime, currentRow.endTime, other.startTime, other.endTime)
      );
    });

    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => v.id !== rowId ? v : {
          ...v,
          venueId,
          venueName: venue?.name || '',
          roomId: firstAvailableRoom?.roomId || '',
          roomName: firstAvailableRoom?.name || '',
          roomCapacity: firstAvailableRoom?.capacity
        })
      };
    }));
  }

  onRoomChange(dayDate: string, rowId: string, venueId: string, roomId: string): void {
    const venue = this.lmsData.getVenueById(venueId);
    const room = venue?.rooms.find(r => r.roomId === roomId);
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => v.id !== rowId ? v : {
          ...v,
          roomId,
          roomName: room?.name || '',
          roomCapacity: room?.capacity
        })
      };
    }));
  }

  onInstructorChange(dayDate: string, rowId: string, instructorId: string): void {
    const inst = instructorId ? this.lmsData.getInstructorById(instructorId) : undefined;
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => v.id !== rowId ? v : {
          ...v,
          instructorId: instructorId || '',
          instructorName: inst?.name || '',
          instructorEmail: inst?.email || '',
          instructorAvatar: inst?.avatar
        })
      };
    }));
  }

  isBatchUsedElsewhereOnDay(day: OfflineDaySchedule, currentRowId: string, batchId: string): boolean {
    const currentRow = day.venues.find(v => v.id === currentRowId);
    const currentHasTime = currentRow ? this.hasValidTimeRange(currentRow) : false;

    return day.venues.some(other => {
      if (other.id === currentRowId || !other.batchIds.includes(batchId)) return false;
      if (currentRow && currentHasTime && this.hasValidTimeRange(other)) {
        return doTimeRangesOverlap(currentRow.startTime, currentRow.endTime, other.startTime, other.endTime);
      }
      return false;
    });
  }

  toggleBatchOnRow(dayDate: string, rowId: string, batchId: string): void {
    const day = this.daySchedules().find(d => d.date === dayDate);
    if (!day) return;
    const row = day.venues.find(v => v.id === rowId);
    if (!row) return;

    const alreadySelected = row.batchIds.includes(batchId);
    if (!alreadySelected && this.isBatchUsedElsewhereOnDay(day, rowId, batchId)) {
      this.lmsData.showToast(
        `"${this.getBatchName(batchId)}" is already scheduled in an overlapping session on ${dayDate}.`,
        'warning',
        3200,
        'Batch Time Conflict'
      );
      return;
    }

    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => {
          if (v.id !== rowId) return v;
          const nextBatches = alreadySelected
            ? v.batchIds.filter(id => id !== batchId)
            : [...v.batchIds, batchId];
          return { ...v, batchIds: nextBatches };
        })
      };
    }));
  }

  openCreateBatchModal(dayDate?: string, rowId?: string): void {
    this.editingBatch.set(null);
    this.pendingVenueRowTarget.set(dayDate && rowId ? { dayDate, rowId } : null);
    this.isBatchModalOpen.set(true);
  }

  openEditBatchModal(batch: OfflineBatch): void {
    this.editingBatch.set(batch);
    this.pendingVenueRowTarget.set(null);
    this.isBatchModalOpen.set(true);
  }

  onBatchSaved(savedBatch: OfflineBatch): void {
    const exists = this.batches().some(b => b.id === savedBatch.id);
    if (exists) {
      this.batches.update(list => list.map(b => b.id === savedBatch.id ? savedBatch : b));
    } else {
      this.batches.update(list => [...list, savedBatch]);
      const target = this.pendingVenueRowTarget();
      if (target) {
        this.toggleBatchOnRow(target.dayDate, target.rowId, savedBatch.id);
      }
    }
    this.isBatchModalOpen.set(false);
    this.editingBatch.set(null);
    this.pendingVenueRowTarget.set(null);
  }

  deleteBatch(batchId: string): void {
    this.batches.update(list => list.filter(b => b.id !== batchId));
    this.daySchedules.update(days => days.map(d => ({
      ...d,
      venues: d.venues.map(v => ({
        ...v,
        batchIds: v.batchIds.filter(id => id !== batchId)
      }))
    })));
  }

  getBatchName(batchId: string): string {
    return this.batches().find(b => b.id === batchId)?.name || batchId;
  }

  getBatchMemberCount(batchId: string): number {
    return this.batches().find(b => b.id === batchId)?.members.length || 0;
  }

  getRowTraineeCount(row: OfflineVenueRow): number {
    return row.batchIds.reduce((sum, bId) => sum + this.getBatchMemberCount(bId), 0);
  }

  // Content Attachment & Overrides
  onSharedContentChange(ids: string[]): void {
    this.sharedContentIds.set(Array.isArray(ids) ? ids : []);
  }

  toggleRowContentOverride(dayDate: string, rowId: string): void {
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => {
          if (v.id !== rowId) return v;
          const nextOverride = !v.contentOverride;
          return {
            ...v,
            contentOverride: nextOverride,
            contentItemIds: nextOverride && v.contentItemIds.length === 0 ? [...this.sharedContentIds()] : v.contentItemIds
          };
        })
      };
    }));
  }

  onRowContentChange(dayDate: string, rowId: string, ids: string[]): void {
    this.daySchedules.update(days => days.map(d => {
      if (d.date !== dayDate) return d;
      return {
        ...d,
        venues: d.venues.map(v => v.id !== rowId ? v : {
          ...v,
          contentOverride: true,
          contentItemIds: Array.isArray(ids) ? ids : []
        })
      };
    }));
  }

  getContentItemTitle(itemId: string): string {
    return this.lmsData.activeLmsRepositoryItems().find(i => i.id === itemId)?.title || itemId;
  }

  // OT-09: Skills multi-select
  toggleSkill(skillId: string): void {
    this.selectedSkillIds.update(list =>
      list.includes(skillId) ? list.filter(id => id !== skillId) : [...list, skillId]
    );
  }

  isSkillSelected(skillId: string): boolean {
    return this.selectedSkillIds().includes(skillId);
  }

  // =========================================================================
  // STEP 3 HANDLERS · PASSING RULE (OT-10)
  // =========================================================================
  toggleAssessmentSelection(repoId: string): void {
    this.selectedAssessmentIds.update(list =>
      list.includes(repoId) ? list.filter(id => id !== repoId) : [...list, repoId]
    );
  }

  isAssessmentSelected(repoId: string): boolean {
    return this.selectedAssessmentIds().includes(repoId);
  }

  onPassMarkInput(event: Event): void {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    if (isNaN(val)) {
      this.passMarkPercent.set(0);
    } else {
      this.passMarkPercent.set(Math.max(0, Math.min(100, val)));
    }
  }

  getAssessmentGradingBadge(item: RepositoryItem): { label: string; isManual: boolean } {
    const label = this.lmsData.getRepositoryItemGradingLabel(item) || 'Auto';
    return { label, isManual: label === 'Needs manual grading' };
  }

  getAssessmentQuestionCount(item: RepositoryItem): number {
    const cfg = item.contentConfig as Record<string, any> | undefined;
    return Number(cfg?.['questionCount']) || 10;
  }

  // =========================================================================
  // STEP 4 HANDLERS · PUBLISHING & PHYSICAL ENTRY (OT-11, OT-12)
  // =========================================================================
  onIntervalInput(event: Event): void {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    this.recurrenceInterval.set(isNaN(val) || val < 1 ? 1 : val);
  }

  onOccurrencesInput(event: Event): void {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    this.recurrenceOccurrences.set(isNaN(val) || val < 1 ? 1 : Math.min(52, val));
  }

  onPhysicalEntryInput(event: Event): void {
    const val = (event.target as HTMLTextAreaElement).value;
    this.physicalEntryBadging.set(val.slice(0, 1000));
  }

  // =========================================================================
  // SAVE DRAFT / PUBLISH
  // =========================================================================
  saveTraining(status: 'draft' | 'published'): void {
    if (status === 'published' && this.blockingErrors().length > 0) {
      const firstErr = this.blockingErrors()[0];
      this.lmsData.showToast(firstErr.message, 'error', 4000, 'Cannot Publish Yet');
      this.goToStep(firstErr.step);
      return;
    }

    if (status === 'draft' && !this.title().trim()) {
      this.lmsData.showToast('Please provide a training title before saving a draft.', 'warning', 3000);
      this.goToStep(1);
      return;
    }

    const passingRule: OfflinePassingRule = {
      attendanceEnabled: this.attendanceEnabled(),
      quizScoreEnabled: this.quizScoreEnabled(),
      assessmentIds: this.quizScoreEnabled() ? [...this.selectedAssessmentIds()] : [],
      passMarkPercent: this.passMarkPercent(),
      combinator: 'AND'
    };

    const certTpl = this.lmsData.certificateTemplates().find(c => c.id === this.certificateTemplateId());
    const badgeTpl = this.lmsData.badgeTemplates().find(b => b.templateId === this.badgeTemplateId());

    // Build reusable content mirror from shared + overridden items
    const allContentIds = new Set<string>(this.sharedContentIds());
    this.daySchedules().forEach(d => d.venues.forEach(v => {
      if (v.contentOverride) v.contentItemIds.forEach(id => allContentIds.add(id));
    }));
    const contentItems = Array.from(allContentIds).map(id => {
      const repo = this.lmsData.activeLmsRepositoryItems().find(r => r.id === id);
      const cfg = repo?.contentConfig as Record<string, any> | undefined;
      return {
        contentId: id,
        source: 'repository' as const,
        family: 'learning' as const,
        subtype: (repo?.type || 'document').toLowerCase(),
        title: repo?.title || id,
        urlOrRef: cfg?.['fileUrl'] || cfg?.['videoUrl'] || '#',
        fileSizeOrDuration: cfg?.['fileSize'] || (cfg?.['durationMinutes'] ? `${cfg['durationMinutes']} mins` : 'Repository Asset'),
        isRequired: true
      };
    });

    const assessmentItems = passingRule.assessmentIds.map(id => {
      const repo = this.scoredAssessmentItems().find(r => r.id === id);
      return {
        id: `asm-${id}`,
        mode: 'reference' as const,
        assessmentId: id,
        assessmentTitle: repo?.title || id,
        passMarkPercent: passingRule.passMarkPercent,
        weightagePercent: Math.round(100 / Math.max(1, passingRule.assessmentIds.length))
      };
    });

    const payload: Partial<OfflineTraining> = {
      title: this.title().trim(),
      code: this.code().trim().toUpperCase(),
      description: this.description().trim(),
      category: this.curriculumCategory(),
      categoryTags: [this.curriculumCategory(), ...this.tags()].filter(Boolean),
      coverImage: this.coverImage() || undefined,
      tags: [...this.tags()],
      prerequisites: [...this.prerequisites()],
      competencies: [...this.competencies()],
      estimatedDays: this.estimatedDays(),
      sessionDates: [...this.sessionDates()],
      sharedContentIds: [...this.sharedContentIds()],
      batches: this.batches().map(b => ({ ...b, members: [...b.members] })),
      daySchedules: this.daySchedules().map(d => ({
        ...d,
        venues: d.venues.map(v => ({ ...v, batchIds: [...v.batchIds], contentItemIds: [...v.contentItemIds] }))
      })),
      skillIds: [...this.selectedSkillIds()],
      passingRule,
      publishing: this.publishingConfig(),
      physicalEntryBadging: this.physicalEntryBadging().trim(),
      content: contentItems,
      assessments: assessmentItems,
      attendance: {
        required: passingRule.attendanceEnabled,
        requiredForCompletion: passingRule.attendanceEnabled,
        minimumAttendancePercentage: passingRule.attendanceEnabled ? 100 : 0
      },
      outputs: {
        certificateTemplateId: this.certificateTemplateId() || null,
        certificateTemplateName: certTpl?.name,
        badgeTemplateId: this.badgeTemplateId() || null,
        badgeTemplateName: badgeTpl?.name,
        transcriptEnabled: this.transcriptEnabled()
      },
      status
    };

    if (this.isEditMode() && this.editingTrainingId()) {
      this.lmsData.updateOfflineTraining(this.editingTrainingId()!, payload);
      this.router.navigate(['/offline-trainings/view', this.editingTrainingId()!]);
    } else {
      const created = this.lmsData.createOfflineTraining(payload);
      this.router.navigate(['/offline-trainings/view', created.id]);
    }
  }

  getContentTypeIcon(type: string): string {
    const t = (type || '').toLowerCase();
    if (t.includes('video') || t.includes('recorded')) return 'play_circle';
    if (t.includes('audio')) return 'headphones';
    if (t.includes('slide')) return 'slideshow';
    if (t.includes('link')) return 'link';
    return 'description';
  }
}

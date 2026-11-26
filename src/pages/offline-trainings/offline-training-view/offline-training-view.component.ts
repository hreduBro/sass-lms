import { Component, signal, computed, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { LmsDataService } from '../../../services/lms-data.service';
import {
  OfflineTraining,
  OfflineTrainingEmbedding,
  OfflineTraineeResult,
  formatRecurrenceSummary,
  generateRecurrencePreview,
  formatTimeRange
} from '../../../models/offline-training.model';
import { ModalOverlayComponent } from '../../../components/modal-overlay/modal-overlay.component';

export type ViewTab = 'overview' | 'structure' | 'passing' | 'materials' | 'embeddings' | 'roster';

@Component({
  selector: 'app-offline-training-view',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    ModalOverlayComponent
  ],
  templateUrl: './offline-training-view.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OfflineTrainingViewComponent implements OnInit {
  lmsData = inject(LmsDataService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);

  trainingId = signal<string>('');
  training = computed<OfflineTraining | undefined>(() => this.lmsData.getOfflineTrainingById(this.trainingId()));

  activeTab = signal<ViewTab>('overview');
  rosterFilter = signal<'all' | 'present' | 'absent' | 'passed'>('all');
  copied = signal<boolean>(false);

  // Derived multi-day / multi-venue counts
  totalScheduledDays = computed<number>(() => {
    const t = this.training();
    if (!t) return 0;
    return t.daySchedules?.length || t.sessionDates?.length || t.durationDays || 1;
  });

  uniqueVenuesCount = computed<number>(() => {
    const t = this.training();
    if (!t) return 0;
    if (t.daySchedules && t.daySchedules.length > 0) {
      const ids = new Set<string>();
      t.daySchedules.forEach(d => d.venues.forEach(v => { if (v.venueId) ids.add(v.venueId); }));
      return ids.size;
    }
    return t.venueId ? 1 : 0;
  });

  uniqueInstructorsCount = computed<number>(() => {
    const t = this.training();
    if (!t) return 0;
    if (t.daySchedules && t.daySchedules.length > 0) {
      const ids = new Set<string>();
      t.daySchedules.forEach(d => d.venues.forEach(v => { if (v.instructorId) ids.add(v.instructorId); }));
      return ids.size;
    }
    return t.defaultTrainerId ? 1 : 0;
  });

  totalBatchTrainees = computed<number>(() => {
    const t = this.training();
    if (!t || !t.batches) return 0;
    const uniqueIds = new Set<string>();
    t.batches.forEach(b => b.members.forEach(m => uniqueIds.add(m.email.toLowerCase())));
    return uniqueIds.size;
  });

  mappedSkills = computed(() => {
    const t = this.training();
    if (!t || !t.skillIds || t.skillIds.length === 0) return [];
    const set = new Set(t.skillIds);
    return this.lmsData.skills().filter(s => set.has(s.skillId));
  });

  recurrenceSummary = computed<string>(() => {
    const t = this.training();
    if (!t) return '';
    return formatRecurrenceSummary(t.sessionDates || [], t.publishing);
  });

  recurrencePreview = computed(() => {
    const t = this.training();
    if (!t) return [];
    return generateRecurrencePreview(t.sessionDates || [], t.publishing, 6);
  });

  passingRuleAssessments = computed(() => {
    const t = this.training();
    if (!t?.passingRule?.quizScoreEnabled) return [];
    const repo = this.lmsData.activeLmsRepositoryItems();
    return (t.passingRule.assessmentIds || []).map(id => {
      const item = repo.find(r => r.id === id);
      const gradingLabel = item ? (this.lmsData.getRepositoryItemGradingLabel(item) || 'Auto') : 'Auto';
      return {
        id,
        title: item?.title || id,
        type: item?.type || 'Assessment',
        gradingLabel,
        isManual: gradingLabel === 'Needs manual grading'
      };
    });
  });

  hasManualGrading = computed<boolean>(() => {
    return this.passingRuleAssessments().some(a => a.isManual);
  });

  resolvedMaterials = computed(() => {
    const t = this.training();
    if (!t) return [];
    const repo = this.lmsData.activeLmsRepositoryItems();
    const sharedIds = t.sharedContentIds || [];
    const result: Array<{ id: string; title: string; type: string; scope: string; sizeOrDuration: string }> = [];
    const seen = new Set<string>();

    sharedIds.forEach(id => {
      const item = repo.find(r => r.id === id);
      if (item && !seen.has(id)) {
        seen.add(id);
        const cfg = item.contentConfig as Record<string, any> | undefined;
        result.push({
          id,
          title: item.title,
          type: item.type,
          scope: 'Shared across all venues',
          sizeOrDuration: cfg?.['fileSize'] || (cfg?.['durationMinutes'] ? `${cfg['durationMinutes']} mins` : 'Repository Asset')
        });
      }
    });

    (t.daySchedules || []).forEach(d => {
      d.venues.forEach(v => {
        if (v.contentOverride) {
          v.contentItemIds.forEach(id => {
            const item = repo.find(r => r.id === id);
            const cfg = item?.contentConfig as Record<string, any> | undefined;
            result.push({
              id: `${d.date}-${v.id}-${id}`,
              title: item?.title || id,
              type: item?.type || 'Learning Asset',
              scope: `Overridden · Day ${d.dayNumber} (${v.venueName})`,
              sizeOrDuration: cfg?.['fileSize'] || 'Repository Asset'
            });
          });
        }
      });
    });

    if (result.length === 0 && t.content && t.content.length > 0) {
      t.content.forEach(c => {
        result.push({
          id: c.contentId || c.title,
          title: c.title,
          type: c.subtype || 'Document',
          scope: 'Shared Training Material',
          sizeOrDuration: c.fileSizeOrDuration || 'Resource'
        });
      });
    }

    return result;
  });

  embeddings = computed<OfflineTrainingEmbedding[]>(() => {
    const t = this.training();
    const id = this.trainingId();
    return this.lmsData.offlineTrainingEmbeddings().filter(e =>
      e.offlineTrainingId === id || (t && (e.offlineTrainingId === t.trainingId || e.offlineTrainingId === t.id))
    );
  });

  traineeResults = computed<OfflineTraineeResult[]>(() => {
    const t = this.training();
    const id = this.trainingId();
    return this.lmsData.offlineTraineeResults().filter(r =>
      r.offlineTrainingId === id || (t && (r.offlineTrainingId === t.trainingId || r.offlineTrainingId === t.id))
    );
  });

  filteredTraineeResults = computed<OfflineTraineeResult[]>(() => {
    const list = this.traineeResults();
    const filter = this.rosterFilter();
    if (filter === 'all') return list;
    if (filter === 'present') return list.filter(r => r.attendance?.status === 'present');
    if (filter === 'absent') return list.filter(r => r.attendance?.status !== 'present');
    if (filter === 'passed') return list.filter(r => r.passed);
    return list;
  });

  // Embed Modal
  isEmbedModalOpen = signal<boolean>(false);
  embedForm!: FormGroup;

  // Confirmation dialog
  confirmDialog = signal<{
    isOpen: boolean;
    title: string;
    message: string;
    action: 'publish' | 'deactivate' | 'reactivate' | null;
    confirmLabel?: string;
  }>({
    isOpen: false,
    title: '',
    message: '',
    action: null,
    confirmLabel: 'Proceed'
  });

  ngOnInit(): void {
    this.initEmbedForm();
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.trainingId.set(params['id']);
      }
    });
  }

  initEmbedForm(): void {
    this.embedForm = this.fb.group({
      hostEntityType: ['course', Validators.required],
      hostEntityId: ['CRS-001', Validators.required],
      hostEntityTitle: ['Humanitarian Leadership Fundamentals', Validators.required],
      overrideTrainer: [false],
      customTrainerName: [''],
      customScheduledDate: ['28/03/2026'],
      customScheduledStartTime: ['09:00']
    });
  }

  getBatchLabel(t: OfflineTraining, batchId: string): string {
    const b = (t.batches || []).find(item => item.id === batchId);
    return b ? `${b.name} (${b.members.length})` : batchId;
  }

  formatSessionTime(startTime?: string, endTime?: string): string {
    return formatTimeRange(startTime, endTime);
  }

  getContentTitles(ids: string[]): string[] {
    const repo = this.lmsData.activeLmsRepositoryItems();
    return ids.map(id => repo.find(r => r.id === id)?.title || id);
  }

  getPassingRuleLabel(t: OfflineTraining): string {
    const pr = t.passingRule;
    if (!pr) return 'Attendance & Assessment';
    if (pr.attendanceEnabled && pr.quizScoreEnabled) return `Attendance + ${pr.passMarkPercent}% Quiz Score`;
    if (pr.quizScoreEnabled) return `Min ${pr.passMarkPercent}% Quiz Score`;
    if (pr.attendanceEnabled) return 'Attendance Only';
    return 'Not Configured';
  }

  copyCode(code: string): void {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  printTraining(): void {
    window.print();
  }

  openEmbedModal(): void {
    const t = this.training();
    this.embedForm.reset({
      hostEntityType: 'course',
      hostEntityId: 'CRS-001',
      hostEntityTitle: 'Humanitarian Leadership Fundamentals',
      overrideTrainer: false,
      customTrainerName: '',
      customScheduledDate: t?.sessionDates?.[0] || '28/03/2026',
      customScheduledStartTime: '09:00'
    });
    this.isEmbedModalOpen.set(true);
  }

  closeEmbedModal(): void {
    this.isEmbedModalOpen.set(false);
  }

  submitEmbed(): void {
    if (this.embedForm.invalid || !this.training()) return;
    const val = this.embedForm.value;
    const t = this.training()!;

    this.lmsData.embedOfflineTraining({
      offlineTrainingId: t.id,
      offlineTrainingVersion: t.version || 1,
      hostType: val.hostEntityType || 'course',
      hostId: val.hostEntityId || 'host-01',
      hostTitle: val.hostEntityTitle || 'Host Title',
      effectiveTrainerId: val.overrideTrainer && val.customTrainerName ? 'OVR-01' : t.defaultTrainerId,
      effectiveTrainerName: val.overrideTrainer && val.customTrainerName ? val.customTrainerName : (t.defaultTrainerName || 'Trainer'),
      trainerOverridden: !!(val.overrideTrainer && val.customTrainerName),
      customSessionDate: val.customScheduledDate,
      customSessionTime: val.customScheduledStartTime,
      embeddedBy: 'Admin'
    });

    this.closeEmbedModal();
  }

  promptPublish(): void {
    const t = this.training();
    if (!t) return;
    this.confirmDialog.set({
      isOpen: true,
      title: 'Publish Offline Training',
      message: `Publish "${t.title}" so instructors and learners can access it?`,
      action: 'publish',
      confirmLabel: 'Publish'
    });
  }

  promptDeactivate(): void {
    const t = this.training();
    if (!t) return;
    this.confirmDialog.set({
      isOpen: true,
      title: 'Deactivate Training',
      message: `Deactivate "${t.title}"? Existing embeddings and trainee records will be preserved.`,
      action: 'deactivate',
      confirmLabel: 'Deactivate'
    });
  }

  promptReactivate(): void {
    const t = this.training();
    if (!t) return;
    this.confirmDialog.set({
      isOpen: true,
      title: 'Reactivate Training',
      message: `Reactivate "${t.title}" to restore it to the active catalog?`,
      action: 'reactivate',
      confirmLabel: 'Reactivate'
    });
  }

  executeConfirm(): void {
    const d = this.confirmDialog();
    const t = this.training();
    if (!t) return;
    const targetId = t.trainingId || t.id;
    if (d.action === 'publish') this.lmsData.publishOfflineTraining(targetId);
    else if (d.action === 'deactivate') this.lmsData.deactivateOfflineTraining(targetId);
    else if (d.action === 'reactivate') this.lmsData.reactivateOfflineTraining(targetId);
    this.closeConfirm();
  }

  closeConfirm(): void {
    this.confirmDialog.set({ isOpen: false, title: '', message: '', action: null, confirmLabel: 'Proceed' });
  }
}

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { LmsDataService } from '../../services/lms-data.service';
import {
  OfflineTraining,
  AttendanceStatus,
  OfflineBatchMember,
  formatRecurrenceSummary
} from '../../models/offline-training.model';
import {
  InstructorBulkUploadModalComponent,
  BulkAttendanceEntry,
  BulkMarkEntry
} from '../offline-trainings/components/instructor-bulk-upload-modal.component';

type WorkspaceActionTab = 'download' | 'upload' | 'attendance' | 'add_users' | 'marks';

@Component({
  selector: 'app-instructor-offline-workspace',
  imports: [CommonModule, RouterModule, InstructorBulkUploadModalComponent],
  templateUrl: './instructor-offline-workspace.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InstructorOfflineWorkspaceComponent implements OnInit {
  lmsData = inject(LmsDataService);
  private route = inject(ActivatedRoute);

  trainingId = signal<string>('');
  training = computed<OfflineTraining | undefined>(() => this.lmsData.getOfflineTrainingById(this.trainingId()));

  activeAction = signal<WorkspaceActionTab>('download');

  // Passing rule flags (drive strict OT-14 conditional visibility)
  attendanceEnabled = computed<boolean>(() => {
    const t = this.training();
    if (!t) return false;
    return t.passingRule ? t.passingRule.attendanceEnabled : (t.attendance?.required ?? true);
  });

  quizScoreEnabled = computed<boolean>(() => {
    const t = this.training();
    if (!t) return false;
    return t.passingRule ? t.passingRule.quizScoreEnabled : (t.assessments?.length || 0) > 0;
  });

  linkedAssessments = computed(() => {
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

  // OT-14 Rule: Where an assessment is system-graded, marks post automatically and instructor sees results only.
  isSystemGradedOnly = computed<boolean>(() => {
    const list = this.linkedAssessments();
    if (list.length === 0) return false;
    return list.every(a => !a.isManual);
  });

  recurrenceSummary = computed<string>(() => {
    const t = this.training();
    if (!t) return '';
    return formatRecurrenceSummary(t.sessionDates || [], t.publishing);
  });

  // Action 1: Downloadable Content List (Shared + Venue Overridden)
  downloadableMaterials = computed(() => {
    const t = this.training();
    if (!t) return [];
    const repo = this.lmsData.activeLmsRepositoryItems();
    const list: Array<{ id: string; title: string; type: string; scope: string; size: string; fileName: string }> = [];

    (t.sharedContentIds || []).forEach(id => {
      const item = repo.find(r => r.id === id);
      if (item) {
        const cfg = item.contentConfig as Record<string, any> | undefined;
        list.push({
          id: `shared-${id}`,
          title: item.title,
          type: item.type,
          scope: 'Shared Default (All Venues)',
          size: cfg?.['fileSize'] || (cfg?.['durationMinutes'] ? `${cfg['durationMinutes']} mins` : '4.2 MB'),
          fileName: cfg?.['fileName'] || `${item.title.slice(0, 32).replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`
        });
      }
    });

    (t.daySchedules || []).forEach(d => {
      d.venues.forEach(v => {
        if (v.contentOverride) {
          v.contentItemIds.forEach(id => {
            const item = repo.find(r => r.id === id);
            const cfg = item?.contentConfig as Record<string, any> | undefined;
            list.push({
              id: `ovr-${d.date}-${v.id}-${id}`,
              title: item?.title || id,
              type: item?.type || 'Resource',
              scope: `Day ${d.dayNumber} (${d.date}) · ${v.venueName} [Overridden]`,
              size: cfg?.['fileSize'] || '2.8 MB',
              fileName: cfg?.['fileName'] || `venue_override_${id}.pdf`
            });
          });
        }
      });
    });

    return list;
  });

  // All trainees across all batches + existing results
  rosterTrainees = computed<Array<{
    userId: string;
    name: string;
    email: string;
    bracPin?: string;
    batchId: string;
    batchName: string;
    source: string;
    attendanceStatus: AttendanceStatus;
    score?: number;
    passed: boolean;
  }>>(() => {
    const t = this.training();
    if (!t) return [];
    const results = this.lmsData.offlineTraineeResults().filter(
      r => r.offlineTrainingId === t.id || r.offlineTrainingId === t.trainingId
    );
    const byEmail = new Map<string, {
      userId: string;
      name: string;
      email: string;
      bracPin?: string;
      batchId: string;
      batchName: string;
      source: string;
      attendanceStatus: AttendanceStatus;
      score?: number;
      passed: boolean;
    }>();

    (t.batches || []).forEach(b => {
      b.members.forEach(m => {
        const res = results.find(
          r => r.traineeId === m.userId || r.traineeEmail.toLowerCase() === m.email.toLowerCase()
        );
        byEmail.set(m.email.toLowerCase(), {
          userId: m.userId,
          name: m.name,
          email: m.email,
          bracPin: m.bracPin,
          batchId: b.id,
          batchName: b.name,
          source: m.source,
          attendanceStatus: res?.attendance?.status || 'present',
          score: res?.overallScore ?? res?.onlineScore,
          passed: res?.passed ?? false
        });
      });
    });

    results.forEach(r => {
      const key = r.traineeEmail.toLowerCase();
      if (!byEmail.has(key)) {
        byEmail.set(key, {
          userId: r.traineeId,
          name: r.traineeName,
          email: r.traineeEmail,
          batchId: r.batchId || (t.batches?.[0]?.id || 'default'),
          batchName: r.batchName || 'Assigned Cohort',
          source: 'tagged',
          attendanceStatus: r.attendance?.status || 'present',
          score: r.overallScore ?? r.onlineScore,
          passed: r.passed
        });
      }
    });

    return Array.from(byEmail.values());
  });

  knownTraineesForCsv = computed(() =>
    this.rosterTrainees().map(r => ({ email: r.email, name: r.name }))
  );

  // =========================================================================
  // ACTION 2 STATE: UPLOAD DAY-OF CONTENT (Photos, Handouts, Recordings)
  // =========================================================================
  uploadTitle = signal<string>('');
  uploadType = signal<'photo' | 'handout' | 'recording' | 'document'>('handout');
  uploadDayDate = signal<string>('');
  uploadFileName = signal<string>('');
  uploadFileSize = signal<string>('');
  uploadNotes = signal<string>('');

  // =========================================================================
  // ACTION 3 STATE: ATTENDANCE (Manual + Bulk CSV)
  // =========================================================================
  selectedAttendanceDate = signal<string>('');
  draftAttendance = signal<Record<string, AttendanceStatus>>({});
  isBulkAttendanceOpen = signal<boolean>(false);

  // =========================================================================
  // ACTION 4 STATE: ADD WALK-IN / UNSCHEDULED USERS
  // =========================================================================
  selectedTargetBatchId = signal<string>('');
  directorySearch = signal<string>('');
  walkInName = signal<string>('');
  walkInEmail = signal<string>('');
  walkInPin = signal<string>('');
  walkInDesignation = signal<string>('');

  filteredDirectoryCandidates = computed(() => {
    const q = this.directorySearch().toLowerCase().trim();
    const existingEmails = new Set(this.rosterTrainees().map(r => r.email.toLowerCase()));
    const list = this.lmsData.tenantUsers().filter(u => !existingEmails.has(u.email.toLowerCase()));
    if (!q) return list.slice(0, 6);
    return list.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)).slice(0, 8);
  });

  // =========================================================================
  // ACTION 5 STATE: MARK SHEET (Manual + Bulk CSV / Read-Only if Auto)
  // =========================================================================
  draftMarks = signal<Record<string, number>>({});
  draftMaxMark = signal<number>(100);
  isBulkMarksOpen = signal<boolean>(false);

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id') || '';
      this.trainingId.set(id);
      const t = this.training();
      if (t) {
        const firstDate = t.sessionDates?.[0] || t.sessionMeta?.sessionDate || '28/03/2026';
        this.selectedAttendanceDate.set(firstDate);
        this.uploadDayDate.set(firstDate);
        this.selectedTargetBatchId.set(t.batches?.[0]?.id || '');

        // Initialize draft attendance & marks maps
        const attMap: Record<string, AttendanceStatus> = {};
        const markMap: Record<string, number> = {};
        this.rosterTrainees().forEach(r => {
          attMap[r.userId] = r.attendanceStatus;
          if (r.score !== undefined) markMap[r.userId] = r.score;
        });
        this.draftAttendance.set(attMap);
        this.draftMarks.set(markMap);
      }
    });
  }

  // Action 1: Download offline content
  downloadMaterial(mat: { title: string; fileName: string; scope: string }): void {
    const content = `OneLMS Offline Venue Delivery Pack\nTraining: ${this.training()?.title}\nMaterial: ${mat.title}\nScope: ${mat.scope}\nDownloaded for offline classroom use.\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = mat.fileName;
    a.click();
    URL.revokeObjectURL(url);
    this.lmsData.showToast(`Downloaded "${mat.title}" for offline venue use.`, 'success', 2500);
  }

  downloadAllMaterials(): void {
    const items = this.downloadableMaterials();
    if (items.length === 0) return;
    const manifest = [
      `OneLMS Offline Bundle Manifest — ${this.training()?.title}`,
      `Code: ${this.training()?.code}`,
      '',
      ...items.map((m, i) => `${i + 1}. ${m.title} (${m.type}) — ${m.scope}`)
    ].join('\n');
    const blob = new Blob([manifest], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.training()?.code || 'offline'}-venue-bundle.txt`;
    a.click();
    URL.revokeObjectURL(url);
    this.lmsData.showToast(`Downloaded offline venue bundle (${items.length} items).`, 'success', 2500);
  }

  // Action 2: Upload on-the-day material
  onDayOfFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadFileName.set(file.name);
    const kb = Math.max(1, Math.round(file.size / 1024));
    this.uploadFileSize.set(kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
    if (!this.uploadTitle().trim()) {
      this.uploadTitle.set(file.name.replace(/\.[^/.]+$/, ''));
    }
    input.value = '';
  }

  submitDayOfUpload(): void {
    const t = this.training();
    if (!t || !this.uploadTitle().trim()) return;
    this.lmsData.addInstructorOfflineUpload(t.id, {
      title: this.uploadTitle().trim(),
      fileName: this.uploadFileName() || `${this.uploadTitle().trim().replace(/\s+/g, '_')}.pdf`,
      fileType: this.uploadType(),
      fileSize: this.uploadFileSize() || '1.8 MB',
      uploadedBy: this.lmsData.activeUser().name || 'Instructor',
      dayDate: this.uploadDayDate() || t.sessionDates?.[0],
      notes: this.uploadNotes().trim() || undefined
    });
    this.uploadTitle.set('');
    this.uploadFileName.set('');
    this.uploadFileSize.set('');
    this.uploadNotes.set('');
  }

  removeUpload(uploadId: string): void {
    const t = this.training();
    if (!t) return;
    this.lmsData.removeInstructorOfflineUpload(t.id, uploadId);
  }

  // Action 3: Manual & Bulk Attendance
  getTraineeAttendance(userId: string): AttendanceStatus {
    return this.draftAttendance()[userId] || 'present';
  }

  setTraineeAttendance(userId: string, status: AttendanceStatus): void {
    this.draftAttendance.update(map => ({ ...map, [userId]: status }));
  }

  saveManualAttendance(): void {
    const t = this.training();
    if (!t) return;
    const date = this.selectedAttendanceDate() || t.sessionDates?.[0] || '28/03/2026';
    const records = this.rosterTrainees().map(r => ({
      traineeId: r.userId,
      traineeName: r.name,
      traineeEmail: r.email,
      dayDate: date,
      status: this.getTraineeAttendance(r.userId)
    }));
    this.lmsData.saveOfflineSessionAttendance(t.id, records);
  }

  onBulkAttendanceCommit(entries: BulkAttendanceEntry[]): void {
    const t = this.training();
    if (!t) return;
    const roster = this.rosterTrainees();
    const mapped = entries.map(e => {
      const found = roster.find(r => r.email.toLowerCase() === e.email.toLowerCase());
      return {
        traineeId: found?.userId || `usr-att-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        traineeName: found?.name || e.name,
        traineeEmail: e.email,
        dayDate: e.dayDate,
        status: e.status,
        remarks: e.remarks
      };
    });
    this.lmsData.saveOfflineSessionAttendance(t.id, mapped);
    // Reflect in local draft map
    const nextMap = { ...this.draftAttendance() };
    mapped.forEach(m => { nextMap[m.traineeId] = m.status; });
    this.draftAttendance.set(nextMap);
    this.isBulkAttendanceOpen.set(false);
  }

  // Action 4: Add unscheduled / walk-in trainees
  addDirectoryUserToBatch(user: { id: string; name: string; email: string; department?: string; avatar?: string }): void {
    const t = this.training();
    if (!t) return;
    const batchId = this.selectedTargetBatchId() || t.batches?.[0]?.id || '';
    const member: OfflineBatchMember = {
      userId: user.id,
      name: user.name,
      email: user.email,
      department: user.department,
      avatar: user.avatar,
      source: 'walk_in'
    };
    this.lmsData.addWalkInTraineeToOfflineTraining(t.id, batchId, member);
  }

  addWalkInManually(): void {
    const t = this.training();
    if (!t || !this.walkInName().trim() || !this.walkInEmail().trim()) return;
    const batchId = this.selectedTargetBatchId() || t.batches?.[0]?.id || '';
    const member: OfflineBatchMember = {
      userId: `usr-walkin-${Date.now()}`,
      name: this.walkInName().trim(),
      email: this.walkInEmail().trim(),
      bracPin: this.walkInPin().trim() || undefined,
      designation: this.walkInDesignation().trim() || 'Field Trainee',
      source: 'walk_in'
    };
    const ok = this.lmsData.addWalkInTraineeToOfflineTraining(t.id, batchId, member);
    if (ok) {
      this.walkInName.set('');
      this.walkInEmail.set('');
      this.walkInPin.set('');
      this.walkInDesignation.set('');
    }
  }

  // Action 5: Manual & Bulk Mark Sheet
  getTraineeMark(userId: string): string {
    const val = this.draftMarks()[userId];
    return val !== undefined ? String(val) : '';
  }

  onTraineeMarkInput(userId: string, event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const num = Number(raw);
    if (raw === '' || isNaN(num)) {
      this.draftMarks.update(map => {
        const copy = { ...map };
        delete copy[userId];
        return copy;
      });
    } else {
      const clamped = Math.max(0, Math.min(this.draftMaxMark(), num));
      this.draftMarks.update(map => ({ ...map, [userId]: clamped }));
    }
  }

  saveManualMarks(): void {
    const t = this.training();
    if (!t || this.isSystemGradedOnly()) return;
    const ref = this.linkedAssessments()[0]?.id || 'manual-marksheet';
    const maxMark = this.draftMaxMark();
    const records = this.rosterTrainees()
      .filter(r => this.draftMarks()[r.userId] !== undefined)
      .map(r => ({
        traineeId: r.userId,
        traineeName: r.name,
        traineeEmail: r.email,
        mark: this.draftMarks()[r.userId],
        maxMark
      }));
    if (records.length === 0) {
      this.lmsData.showToast('Enter at least one trainee score before saving.', 'warning');
      return;
    }
    this.lmsData.saveOfflineMarksBatch(t.id, ref, records);
  }

  onBulkMarksCommit(entries: BulkMarkEntry[]): void {
    const t = this.training();
    if (!t || this.isSystemGradedOnly()) return;
    const ref = this.linkedAssessments()[0]?.id || 'manual-marksheet';
    const roster = this.rosterTrainees();
    const mapped = entries.map(e => {
      const found = roster.find(r => r.email.toLowerCase() === e.email.toLowerCase());
      return {
        traineeId: found?.userId || `usr-mrk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        traineeName: found?.name || e.name,
        traineeEmail: e.email,
        mark: e.mark,
        maxMark: e.maxMark,
        remark: e.remark
      };
    });
    this.lmsData.saveOfflineMarksBatch(t.id, ref, mapped);
    const nextMap = { ...this.draftMarks() };
    mapped.forEach(m => { nextMap[m.traineeId] = m.mark; });
    this.draftMarks.set(nextMap);
    this.isBulkMarksOpen.set(false);
  }

  onInputString(target: ReturnType<typeof signal<string>>, event: Event): void {
    target.set((event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value);
  }

  onUploadTypeChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as 'photo' | 'handout' | 'recording' | 'document';
    this.uploadType.set(val);
  }
}

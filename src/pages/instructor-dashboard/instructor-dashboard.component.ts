import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LmsDataService } from '../../services/lms-data.service';
import { formatRecurrenceSummary, OfflineTraining } from '../../models/offline-training.model';
import { Course } from '../../models/lms.model';

interface InstructorDeliveryItem {
  id: string;
  kind: 'offline' | 'online';
  title: string;
  code: string;
  category: string;
  coverImage?: string;
  whenItRuns: string;
  whereAssigned: string;
  scheduleBadges: string[];
  passingSummary: string;
  actionCountLabel: string;
  hasManualGrading: boolean;
  attendanceActive: boolean;
  quizScoreActive: boolean;
  route: string[];
  queryParams?: Record<string, string>;
  instructorNames: string[];
}

@Component({
  selector: 'app-instructor-dashboard',
  imports: [CommonModule, RouterModule],
  templateUrl: './instructor-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InstructorDashboardComponent {
  lmsData = inject(LmsDataService);

  filterKind = signal<'all' | 'offline' | 'online'>('all');
  searchQuery = signal<string>('');
  selectedInstructorFilter = signal<string>('all');

  instructorFilterList = computed(() => {
    return this.lmsData.instructors().filter(i => i.status === 'Active');
  });

  // Unified list of Offline Trainings + Online Courses assigned to instructors (OT-14)
  allDeliveries = computed<InstructorDeliveryItem[]>(() => {
    const items: InstructorDeliveryItem[] = [];

    // 1. Offline Trainings
    const offlineList: OfflineTraining[] = this.lmsData.offlineTrainings().filter(t => t.status !== 'inactive');
    for (const t of offlineList) {
      const venuesSet = new Set<string>();
      const instructorsSet = new Set<string>();
      const batchCount = t.batches?.length || 0;

      if (t.daySchedules && t.daySchedules.length > 0) {
        t.daySchedules.forEach(d => {
          d.venues.forEach(v => {
            if (v.venueName) venuesSet.add(v.roomName ? `${v.venueName} (${v.roomName})` : v.venueName);
            if (v.instructorName) instructorsSet.add(v.instructorName);
          });
        });
      } else {
        if (t.venueName) venuesSet.add(t.roomName ? `${t.venueName} (${t.roomName})` : t.venueName);
        if (t.defaultTrainerName) instructorsSet.add(t.defaultTrainerName);
      }

      const pr = t.passingRule;
      const attOn = pr ? pr.attendanceEnabled : (t.attendance?.required ?? true);
      const quizOn = pr ? pr.quizScoreEnabled : (t.assessments?.length || 0) > 0;
      const repo = this.lmsData.activeLmsRepositoryItems();
      const hasManual = quizOn && (pr?.assessmentIds || []).some(id => {
        const repoItem = repo.find(r => r.id === id);
        return repoItem ? this.lmsData.getRepositoryItemGradingLabel(repoItem) === 'Needs manual grading' : false;
      });

      const passingSummary = attOn && quizOn
        ? `Attendance + ${pr?.passMarkPercent ?? 75}% Quiz`
        : quizOn
          ? `Min ${pr?.passMarkPercent ?? 75}% Quiz (${hasManual ? 'Manual' : 'Auto'})`
          : 'Attendance Only';

      const dates = t.sessionDates && t.sessionDates.length > 0
        ? t.sessionDates
        : (t.sessionMeta?.sessionDate ? [t.sessionMeta.sessionDate] : []);

      items.push({
        id: t.id,
        kind: 'offline',
        title: t.title,
        code: t.code,
        category: t.category || 'Offline Training',
        coverImage: t.coverImage,
        whenItRuns: t.publishing?.mode === 'recurring'
          ? formatRecurrenceSummary(dates, t.publishing)
          : (dates.length > 0 ? `${dates.length} day${dates.length === 1 ? '' : 's'} · ${dates.join(', ')}` : 'Schedule pending'),
        whereAssigned: venuesSet.size > 0
          ? `${Array.from(venuesSet).slice(0, 2).join(' · ')}${venuesSet.size > 2 ? ` +${venuesSet.size - 2} more` : ''}`
          : 'Physical Venue Assigned',
        scheduleBadges: [
          `${venuesSet.size || 1} Venue${venuesSet.size === 1 ? '' : 's'}`,
          `${batchCount} Batch${batchCount === 1 ? '' : 'es'}`
        ],
        passingSummary,
        actionCountLabel: 'Open Delivery Workspace',
        hasManualGrading: hasManual,
        attendanceActive: attOn,
        quizScoreActive: quizOn,
        route: ['/instructor/offline-training', t.id],
        instructorNames: Array.from(instructorsSet)
      });
    }

    // 2. Online Courses (View-only trainee perspective for instructors per OT-14)
    const onlineCourses: Course[] = this.lmsData.courses();
    for (const c of onlineCourses) {
      const moduleCount = c.modules?.length || 0;
      const lessonCount = c.modules?.reduce((sum, m) => sum + (m.lessons?.length || 0), 0) || 0;
      const hasQuizLesson = c.modules?.some(m => m.lessons?.some(l => l.type === 'quiz')) || false;

      items.push({
        id: c.id,
        kind: 'online',
        title: c.title,
        code: c.id.toUpperCase(),
        category: c.category || 'Online Course',
        coverImage: c.thumbnail,
        whenItRuns: 'Self-paced · Continuous online availability',
        whereAssigned: `Online Course · ${moduleCount} modules (${lessonCount} units)`,
        scheduleBadges: [`${c.durationMinutes || 60} mins`, 'View-Only Preview'],
        passingSummary: hasQuizLesson ? 'System-delivered with quiz checkpoints' : 'Self-paced completion',
        actionCountLabel: 'View as Trainee (Read-Only)',
        hasManualGrading: false,
        attendanceActive: false,
        quizScoreActive: hasQuizLesson,
        route: ['/courses', c.id, 'learn'],
        queryParams: { mode: 'instructor-preview' },
        instructorNames: [c.instructorName || 'Assigned Faculty']
      });
    }

    return items;
  });

  filteredDeliveries = computed<InstructorDeliveryItem[]>(() => {
    let list = this.allDeliveries();
    const kind = this.filterKind();
    const q = this.searchQuery().toLowerCase().trim();
    const instName = this.selectedInstructorFilter();

    if (kind !== 'all') {
      list = list.filter(i => i.kind === kind);
    }
    if (instName !== 'all') {
      const needle = instName.toLowerCase();
      list = list.filter(i => i.instructorNames.some(n => n.toLowerCase().includes(needle)));
    }
    if (q) {
      list = list.filter(i =>
        i.title.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.whereAssigned.toLowerCase().includes(q) ||
        i.whenItRuns.toLowerCase().includes(q)
      );
    }
    return list;
  });

  offlineCount = computed(() => this.allDeliveries().filter(i => i.kind === 'offline').length);
  onlineCount = computed(() => this.allDeliveries().filter(i => i.kind === 'online').length);
  manualGradingCount = computed(() => this.allDeliveries().filter(i => i.hasManualGrading).length);

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  onInstructorFilterChange(event: Event): void {
    this.selectedInstructorFilter.set((event.target as HTMLSelectElement).value);
  }
}

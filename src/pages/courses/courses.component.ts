import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { LmsDataService } from '../../services/lms-data.service';
import { CourseEntity, summarizeCourseMetrics, validateCourseEntity, formatCourseDuration, isCourseScheduled } from '../../models/course.model';
import { CourseStructureDrawerComponent } from './course-structure-drawer/course-structure-drawer.component';
import { CourseVersionModalComponent } from './course-version-modal/course-version-modal.component';
import { CustomSelectComponent, SelectOption } from '../../components/custom-select/custom-select.component';
import { CustomAvatarComponent } from '../../components/custom-avatar/custom-avatar.component';
import { DataGridComponent } from '../../components/data-grid';

@Component({
  selector: 'app-courses',
  imports: [
    CommonModule, 
    FormsModule, 
    RouterModule, 
    CourseStructureDrawerComponent, 
    CourseVersionModalComponent,
    CustomSelectComponent,
    CustomAvatarComponent,
    DataGridComponent
  ],
  templateUrl: './courses.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoursesComponent {
  lms = inject(LmsDataService);
  router = inject(Router);
  Math = Math;

  // Search & Filter state
  searchQuery = signal<string>('');
  selectedStatus = signal<string>('All'); // All, published, draft, inactive, superseded
  selectedCategory = signal<string>('All');
  selectedLayerCount = signal<string>('All'); // All, 1, 2, 3
  selectedFamily = signal<string>('All'); // All, learning, assessment
  selectedGradingMode = signal<string>('All'); // All, manual, auto

  // Draft filter state for drawer
  draftStatus = signal<string>('All');
  draftCategory = signal<string>('All');
  draftLayerCount = signal<string>('All');
  draftFamily = signal<string>('All');
  draftGradingMode = signal<string>('All');
  draftSortBy = signal<string>('latest');

  // Filter Drawer toggle
  showFilterDrawer = signal<boolean>(false);

  // View Mode: 'grid' | 'table'
  viewMode = signal<'grid' | 'table'>('grid');
  sortBy = signal<string>('latest');

  // Pagination
  currentPage = signal<number>(1);
  pageSize = signal<number>(8);

  // Active Interactive Drawers & Modals
  activeStructureCourse = signal<CourseEntity | null>(null);
  activeVersionCourse = signal<CourseEntity | null>(null);

  // Save as Template Modal State
  showSaveTemplateModal = signal<boolean>(false);
  targetCourseForTemplate = signal<CourseEntity | null>(null);
  templateForm = signal<{ name: string; code: string; description: string; scope: 'lms' | 'organization' }>({
    name: '',
    code: '',
    description: '',
    scope: 'lms'
  });

  templateScopeOptions: SelectOption[] = [
    { value: 'lms', label: 'Current LMS Instance Only' },
    { value: 'organization', label: 'Entire Organization' }
  ];

  // Action Confirmation Modal
  confirmModal = signal<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary' | 'warning';
    action: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    variant: 'primary',
    action: () => {}
  });

  // Filter options
  categories = [
    'All',
    'Compliance & Security',
    'Enterprise Leadership',
    'Healthcare & Safety',
    'Financial Inclusion & Microfinance',
    'Climate & Humanitarian Action',
    'Digital Transformation',
    'Operations & Field Management',
    'Customer Experience'
  ];

  statusOptions: SelectOption[] = [
    { value: 'All', label: 'All Statuses' },
    { value: 'published', label: 'Published (Live)', badge: 'Live', badgeClass: 'bg-emerald-500/10 text-emerald-600' },
    { value: 'scheduled', label: 'Scheduled', badge: 'Scheduled', badgeClass: 'bg-indigo-500/10 text-indigo-600' },
    { value: 'draft', label: 'Incomplete', badge: 'Incomplete', badgeClass: 'bg-sky-500/10 text-sky-600' },
    { value: 'inactive', label: 'Inactive' }
  ];

  categoryOptions: SelectOption[] = this.categories.map(c => ({ value: c, label: c }));

  layerOptions: SelectOption[] = [
    { value: 'All', label: 'All Depths' },
    { value: '1', label: '1-Tier (Flat)' },
    { value: '2', label: '2-Tier (Two-Level)' },
    { value: '3', label: '3-Tier (Deep 3-Level)' }
  ];

  familyOptions: SelectOption[] = [
    { value: 'All', label: 'All Content Types' },
    { value: 'learning', label: 'Contains Learning Units' },
    { value: 'assessment', label: 'Contains Assessments' }
  ];

  gradingOptions: SelectOption[] = [
    { value: 'All', label: 'All Grading Modes' },
    { value: 'manual', label: 'Has Manual Graded Items' },
    { value: 'auto', label: 'Auto-Graded Only' }
  ];

  sortOptions: SelectOption[] = [
    { value: 'latest', label: 'Recently Created' },
    { value: 'title', label: 'Title (A-Z)' },
    { value: 'duration', label: 'Duration (High-Low)' }
  ];

  courseLibraryStats = computed(() => {
    const list = this.allCourses();
    const published = list.filter(c => c.status === 'published').length;
    const draft = list.filter(c => c.status === 'draft').length;
    const inactive = list.filter(c => c.status === 'inactive').length;
    const totalDuration = list.reduce((acc, c) => acc + c.durationMinutes, 0);
    return {
      total: list.length,
      published,
      draft,
      inactive,
      avgDuration: list.length ? Math.round(totalDuration / list.length) : 0
    };
  });

  // Base list of courses
  allCourses = computed<CourseEntity[]>(() => {
    return this.lms.activeLmsCourseEntities();
  });

  // Filtered courses
  filteredCourses = computed<CourseEntity[]>(() => {
    const list = this.allCourses();
    const q = this.searchQuery().toLowerCase().trim();
    const status = this.selectedStatus().toLowerCase();
    const cat = this.selectedCategory();
    const layers = this.selectedLayerCount();
    const fam = this.selectedFamily();
    const grading = this.selectedGradingMode();

    const filtered = list.filter(c => {
      // Search (title, description, category, tags)
      const matchQuery = !q || (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.tags.some(t => t.toLowerCase().includes(q))
      );

      // Status (supports scheduled state when published with future publishFrom)
      const scheduled = isCourseScheduled(c);
      const matchStatus =
        status === 'all' ||
        (status === 'scheduled' ? scheduled : (status === 'published' ? (c.status === 'published' && !scheduled) : c.status.toLowerCase() === status));

      // Category
      const matchCat = cat === 'All' || c.category === cat;

      // Layers Count
      const matchLayers = layers === 'All' || c.structureConfig.layerCount.toString() === layers;

      // Metrics for Family & Grading
      const metrics = summarizeCourseMetrics(c);
      const matchFamily = fam === 'All' || 
        (fam === 'learning' && metrics.learningCount > 0) || 
        (fam === 'assessment' && metrics.assessmentCount > 0);

      const matchGrading = grading === 'All' || 
        (grading === 'manual' && metrics.manualGradingCount > 0) || 
        (grading === 'auto' && metrics.manualGradingCount === 0 && metrics.assessmentCount > 0);

      return matchQuery && matchStatus && matchCat && matchLayers && matchFamily && matchGrading;
    });

    const sorted = [...filtered];
    const s = this.sortBy();
    if (s === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (s === 'duration') {
      sorted.sort((a, b) => b.durationMinutes - a.durationMinutes);
    } else {
      sorted.sort((a, b) => (b.courseId || '').localeCompare(a.courseId || ''));
    }
    return sorted;
  });

  // Active filter count for badge
  activeFilterCount = computed<number>(() => {
    let count = 0;
    if (this.selectedStatus() !== 'All') count++;
    if (this.selectedCategory() !== 'All') count++;
    if (this.selectedLayerCount() !== 'All') count++;
    if (this.selectedFamily() !== 'All') count++;
    if (this.selectedGradingMode() !== 'All') count++;
    return count;
  });

  // Empty state type determination
  emptyStateType = computed<'none' | 'true_empty' | 'search_miss' | 'filter_miss'>(() => {
    if (this.filteredCourses().length > 0) return 'none';
    if (this.allCourses().length === 0) return 'true_empty';
    if (this.searchQuery().trim().length > 0) return 'search_miss';
    return 'filter_miss';
  });

  // Pagination
  totalPages = computed(() => {
    return Math.max(1, Math.ceil(this.filteredCourses().length / this.pageSize()));
  });

  paginatedCourses = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredCourses().slice(start, start + this.pageSize());
  });

  pagesList = computed(() => {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  });

  onSearchChange(val: string) {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  onFilterToggle(isOpen: boolean) {
    this.showFilterDrawer.set(isOpen);
    if (isOpen) {
      this.draftStatus.set(this.selectedStatus());
      this.draftCategory.set(this.selectedCategory());
      this.draftLayerCount.set(this.selectedLayerCount());
      this.draftFamily.set(this.selectedFamily());
      this.draftGradingMode.set(this.selectedGradingMode());
      this.draftSortBy.set(this.sortBy());
    }
  }

  applyFilters() {
    this.selectedStatus.set(this.draftStatus());
    this.selectedCategory.set(this.draftCategory());
    this.selectedLayerCount.set(this.draftLayerCount());
    this.selectedFamily.set(this.draftFamily());
    this.selectedGradingMode.set(this.draftGradingMode());
    this.sortBy.set(this.draftSortBy());
    this.currentPage.set(1);
    this.showFilterDrawer.set(false);
  }

  cancelFilters() {
    this.showFilterDrawer.set(false);
  }

  clearFilters() {
    this.draftStatus.set('All');
    this.draftCategory.set('All');
    this.draftLayerCount.set('All');
    this.draftFamily.set('All');
    this.draftGradingMode.set('All');
    this.draftSortBy.set('latest');
    this.resetAllFilters();
    this.showFilterDrawer.set(false);
  }

  resetAllFilters() {
    this.searchQuery.set('');
    this.selectedStatus.set('All');
    this.selectedCategory.set('All');
    this.selectedLayerCount.set('All');
    this.selectedFamily.set('All');
    this.selectedGradingMode.set('All');
    this.sortBy.set('latest');
    this.draftStatus.set('All');
    this.draftCategory.set('All');
    this.draftLayerCount.set('All');
    this.draftFamily.set('All');
    this.draftGradingMode.set('All');
    this.draftSortBy.set('latest');
    this.currentPage.set(1);
  }

  goToPage(p: number) {
    if (p >= 1 && p <= this.totalPages()) {
      this.currentPage.set(p);
    }
  }

  // Quick Action Handlers
  openStructureDrawer(course: CourseEntity) {
    this.activeStructureCourse.set(course);
  }

  openVersionModal(course: CourseEntity) {
    this.activeVersionCourse.set(course);
  }

  editCourse(course: CourseEntity) {
    this.router.navigate(['/courses/edit', course.courseId]);
  }

  publishCourse(course: CourseEntity) {
    const val = validateCourseEntity(course);
    if (!val.publishable) {
      const err = val.warnings[0] || val.missingMandatoryFields[0] || 'Course failed publish validation gates.';
      this.lms.showToast(err, 'error', 5000, 'Publish Gate Blocked');
      return;
    }
    this.lms.publishCourseEntity(course.courseId);
  }

  duplicateCourse(course: CourseEntity) {
    this.lms.duplicateCourseEntity(course.courseId);
  }

  triggerNewVersion(course: CourseEntity) {
    this.lms.createNewCourseVersion(course.courseId);
    this.activeVersionCourse.set(null);
  }

  confirmDeactivate(course: CourseEntity) {
    this.confirmModal.set({
      isOpen: true,
      title: `Deactivate Course "${course.title}"?`,
      message: `Deactivating this course will hide it from new plan catalogs. Running plan phases (${course.usedInPhasesCount || 0} active phases) pinned to this snapshot will continue without disruption.`,
      confirmLabel: 'Deactivate Course',
      variant: 'warning',
      action: () => {
        this.lms.deactivateCourseEntity(course.courseId);
        this.closeConfirmModal();
      }
    });
  }

  confirmReactivate(course: CourseEntity) {
    this.lms.reactivateCourseEntity(course.courseId);
  }

  closeConfirmModal() {
    this.confirmModal.update(m => ({ ...m, isOpen: false }));
  }

  // Save as Template Modal
  openSaveAsTemplate(course: CourseEntity) {
    this.targetCourseForTemplate.set(course);
    const rand = Math.floor(1000 + Math.random() * 9000);
    this.templateForm.set({
      name: `${course.title} Blueprint`,
      code: `TMP-${course.category.substring(0, 3).toUpperCase()}-${rand}`,
      description: `Instructional blueprint extracted from course "${course.title}".`,
      scope: 'lms'
    });
    this.showSaveTemplateModal.set(true);
  }

  confirmSaveAsTemplate() {
    const course = this.targetCourseForTemplate();
    if (!course) return;

    const form = this.templateForm();
    if (!form.name.trim()) {
      this.lms.showToast('Please provide a template name.', 'error', 3500, 'Name Required');
      return;
    }

    this.lms.saveCourseStructureAsTemplate(course.courseId, {
      name: form.name.trim(),
      code: form.code.trim() || `TMP-${Date.now()}`,
      description: form.description.trim(),
      scope: form.scope
    });

    this.showSaveTemplateModal.set(false);
    this.targetCourseForTemplate.set(null);
  }

  formatDuration(minutes: number): string {
    return formatCourseDuration(minutes);
  }

  isScheduled(course: CourseEntity): boolean {
    return isCourseScheduled(course);
  }

  getDisplayStatus(course: CourseEntity): string {
    if (isCourseScheduled(course)) return 'Scheduled';
    if (course.status === 'draft') return 'Incomplete';
    if (course.status === 'published') return 'Published';
    return course.status;
  }

  getAccessLabel(course: CourseEntity): string {
    if (course.userTagging?.accessType === 'closed_batch') return 'Closed Batch';
    if (course.userTagging?.accessType === 'open_to_all') return 'Open to All';
    return 'Open to All';
  }

  getMetrics(course: CourseEntity) {
    return summarizeCourseMetrics(course);
  }

  getStatusBadgeClass(course: CourseEntity): string {
    if (isCourseScheduled(course)) {
      return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800';
    }
    switch (course.status.toLowerCase()) {
      case 'published':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      case 'draft':
        return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800';
      case 'inactive':
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-base-200 dark:text-slate-300 dark:border-base-300';
      case 'superseded':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-base-200 dark:text-slate-300 dark:border-base-300';
    }
  }
}

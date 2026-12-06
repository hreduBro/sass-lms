import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { LmsDataService } from '../../../services/lms-data.service';
import { ConfirmationModalService } from '../../../services/confirmation-modal.service';
import {
  CertificateTemplate,
  CertificateTemplateStatus,
  CertificateMapping,
  CertificateTargetType,
  CertificateCurriculumLevel,
  CertificateSlotLayout,
  ensureSlotLayout
} from '../../../models/certificate-template.model';
import { CustomSelectComponent, SelectOption } from '../../../components/custom-select/custom-select.component';
import { CustomSwitchComponent } from '../../../components/custom-switch/custom-switch.component';
import { DataGridComponent } from '../../../components/data-grid/data-grid.component';
import { FilterSectionComponent } from '../../../components/data-grid/filter-section.component';
import { CertificateRendererComponent } from '../../../components/certificate-renderer/certificate-renderer.component';

@Component({
  selector: 'app-certificate-template-grid',
  imports: [
    CommonModule,
    RouterModule,
    CustomSelectComponent,
    CustomSwitchComponent,
    DataGridComponent,
    FilterSectionComponent,
    CertificateRendererComponent
  ],
  templateUrl: './template-grid.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(window:resize)': 'onWindowChange()',
    '(window:scroll)': 'onWindowChange()'
  }
})
export class CertificateTemplateGridComponent {
  lms = inject(LmsDataService);
  private router = inject(Router);
  private confirmModal = inject(ConfirmationModalService);

  // View Layout Mode
  viewMode = signal<'grid' | 'table'>('grid');

  // Search & Filter State (CT-03 & CT-05: Sharing Scope & Credential Type removed)
  searchQuery = signal<string>('');
  selectedStatus = signal<string>('all');
  selectedTargetType = signal<string>('all');
  selectedMappingState = signal<string>('all');
  sortBy = signal<'updated_desc' | 'updated_asc' | 'name_asc' | 'usage_desc'>('updated_desc');
  isFilterPanelOpen = signal<boolean>(false);

  toggleFilterPanel() {
    this.isFilterPanelOpen.update(v => !v);
  }

  closeFilterPanel() {
    this.isFilterPanelOpen.set(false);
  }

  // CT-10: Read-only Individual Mapping Modal State
  isMappingModalOpen = signal<boolean>(false);
  mappingTemplate = signal<CertificateTemplate | null>(null);

  // Floating Action Menu State
  activeMenuTemplate = signal<CertificateTemplate | null>(null);
  menuPosition = signal<{ top: number; left: number }>({ top: 0, left: 0 });

  // Custom Select Options for Filter Drawer
  statusOptions: SelectOption[] = [
    { value: 'all', label: 'All Statuses', icon: 'all_inclusive' },
    { value: 'published', label: 'Published & Active', icon: 'verified', badge: 'Active', badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' },
    { value: 'draft', label: 'In Draft', icon: 'edit_note', badge: 'Draft', badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300' },
    { value: 'archived', label: 'Archived', icon: 'archive', badge: 'Archived', badgeClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' }
  ];

  targetTypeFilterOptions: SelectOption[] = [
    { value: 'all', label: 'All Curriculum Levels', icon: 'account_tree' },
    { value: 'course', label: 'Course', icon: 'school' },
    { value: 'phase', label: 'Phase', icon: 'step' },
    { value: 'plan', label: 'Plan', icon: 'assignment' }
  ];

  mappingStateFilterOptions: SelectOption[] = [
    { value: 'all', label: 'All Templates (Mapped & Unmapped)' },
    { value: 'mapped', label: 'Mapped Templates Only' },
    { value: 'unmapped', label: 'Unmapped Templates Only' }
  ];

  sortOptions: SelectOption[] = [
    { value: 'updated_desc', label: 'Recently Updated', icon: 'schedule' },
    { value: 'updated_asc', label: 'Oldest Updated', icon: 'history' },
    { value: 'name_asc', label: 'Name (A-Z)', icon: 'sort_by_alpha' },
    { value: 'usage_desc', label: 'Most Used', icon: 'trending_up' }
  ];

  // Preview Modal State
  previewModalTemplate = signal<CertificateTemplate | null>(null);
  previewSampleData = signal<boolean>(true);
  previewLevel = signal<CertificateCurriculumLevel>('course');

  // Role permissions
  permissions = this.lms.certificateTemplatePermissions;

  // Active User / Tenant info
  activeTenant = this.lms.activeTenant;
  activeLms = this.lms.activeLms;

  // Filtered & Sorted Templates
  filteredTemplates = computed<CertificateTemplate[]>(() => {
    let list = this.lms.scopedCertificateTemplates();
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.selectedStatus();
    const targetType = this.selectedTargetType();
    const mappingState = this.selectedMappingState();
    const sort = this.sortBy();

    if (query) {
      list = list.filter(t =>
        t.name.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        t.createdBy.toLowerCase().includes(query) ||
        (t.description && t.description.toLowerCase().includes(query))
      );
    }

    if (status !== 'all') {
      list = list.filter(t => t.status === status);
    }

    if (targetType !== 'all') {
      const templateIdsWithTarget = new Set(
        this.lms.certificateMappings()
          .filter(m => this.normalizeLevelType(m.targetType) === targetType)
          .map(m => m.templateId)
      );
      list = list.filter(t => templateIdsWithTarget.has(t.id));
    }

    if (mappingState === 'mapped') {
      const mappedIds = new Set(
        this.lms.certificateMappings()
          .filter(m => this.isCurriculumMapping(m.targetType))
          .map(m => m.templateId)
      );
      list = list.filter(t => mappedIds.has(t.id));
    } else if (mappingState === 'unmapped') {
      const mappedIds = new Set(
        this.lms.certificateMappings()
          .filter(m => this.isCurriculumMapping(m.targetType))
          .map(m => m.templateId)
      );
      list = list.filter(t => !mappedIds.has(t.id));
    }

    return [...list].sort((a, b) => {
      if (sort === 'updated_desc') {
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      } else if (sort === 'updated_asc') {
        return (a.updatedAt || '').localeCompare(b.updatedAt || '');
      } else if (sort === 'name_asc') {
        return a.name.localeCompare(b.name);
      } else if (sort === 'usage_desc') {
        return (b.usageCount || 0) - (a.usageCount || 0);
      }
      return 0;
    });
  });

  // KPI counts
  kpi = this.lms.certificateKpis;

  // Pagination State
  currentPage = signal<number>(1);
  pageSize = signal<number>(12);

  paginatedTemplates = computed<CertificateTemplate[]>(() => {
    const list = this.filteredTemplates();
    const start = (this.currentPage() - 1) * this.pageSize();
    return list.slice(start, start + this.pageSize());
  });

  emptyStateType = computed<'none' | 'true_empty' | 'search_miss' | 'filter_miss'>(() => {
    if (this.filteredTemplates().length > 0) return 'none';
    if (this.lms.scopedCertificateTemplates().length === 0) return 'true_empty';
    if (this.searchQuery().trim().length > 0) return 'search_miss';
    return 'filter_miss';
  });

  onSearchChange(val: string) {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  onStatusFilterChange(val: string | string[] | null) {
    this.selectedStatus.set(typeof val === 'string' && val ? val : 'all');
    this.currentPage.set(1);
  }

  onTargetTypeFilterChange(val: string | string[] | null) {
    this.selectedTargetType.set(typeof val === 'string' && val ? val : 'all');
    this.currentPage.set(1);
  }

  onMappingStateFilterChange(val: string | string[] | null) {
    this.selectedMappingState.set(typeof val === 'string' && val ? val : 'all');
    this.currentPage.set(1);
  }

  onSortByChange(val: string | string[] | null) {
    const valid = val === 'updated_asc' || val === 'name_asc' || val === 'usage_desc' ? val : 'updated_desc';
    this.sortBy.set(valid);
    this.currentPage.set(1);
  }

  // Active Filter Count
  activeFilterCount = computed<number>(() => {
    let count = 0;
    if (this.selectedStatus() !== 'all') count++;
    if (this.selectedTargetType() !== 'all') count++;
    if (this.selectedMappingState() !== 'all') count++;
    return count;
  });

  clearAllFilters() {
    this.searchQuery.set('');
    this.selectedStatus.set('all');
    this.selectedTargetType.set('all');
    this.selectedMappingState.set('all');
    this.sortBy.set('updated_desc');
    this.currentPage.set(1);
  }

  // Slot layout helper for CertificateRenderer
  getSlotLayout(tmpl: CertificateTemplate): CertificateSlotLayout {
    return ensureSlotLayout(tmpl);
  }

  hasArtworkImage(tmpl: CertificateTemplate): boolean {
    const url = tmpl.background?.fileUrl || '';
    const mime = tmpl.background?.mime || '';
    return Boolean(url) && !mime.includes('pdf');
  }

  // Floating Action Menu Handlers
  toggleTemplateActionMenu(template: CertificateTemplate, event: MouseEvent, buttonEl?: HTMLElement) {
    event.stopPropagation();
    if (this.activeMenuTemplate()?.id === template.id) {
      this.closeActionMenu();
      return;
    }

    const button = buttonEl || (event.currentTarget as HTMLElement) || (event.target as HTMLElement);
    const rect = button.getBoundingClientRect();
    const menuHeight = 250;
    const menuWidth = 220;

    const spaceBelow = window.innerHeight - rect.bottom;
    const placeAbove = spaceBelow < menuHeight && rect.top > menuHeight;

    const top = placeAbove ? Math.max(8, rect.top - menuHeight - 4) : (rect.bottom + 4);
    let left = rect.right - menuWidth;
    if (left < 10) left = 10;
    if (left + menuWidth > window.innerWidth - 10) {
      left = window.innerWidth - menuWidth - 10;
    }

    this.menuPosition.set({ top, left });
    this.activeMenuTemplate.set({ ...template });
  }

  closeActionMenu() {
    this.activeMenuTemplate.set(null);
  }

  isTemplateActionMenuOpen(id: string): boolean {
    return this.activeMenuTemplate()?.id === id;
  }

  previewTemplateFromMenu(template?: CertificateTemplate | null) {
    const t = template || this.activeMenuTemplate();
    if (t) this.openPreview(t);
    this.closeActionMenu();
  }

  editTemplateFromMenu(template?: CertificateTemplate | null) {
    const t = template || this.activeMenuTemplate();
    if (t) this.openEditWizard(t);
    this.closeActionMenu();
  }

  duplicateTemplateFromMenu(template?: CertificateTemplate | null) {
    const t = template || this.activeMenuTemplate();
    if (t) this.duplicateTemplate(t);
    this.closeActionMenu();
  }

  publishTemplateFromMenu(template?: CertificateTemplate | null) {
    const t = template || this.activeMenuTemplate();
    if (t) this.publishTemplate(t);
    this.closeActionMenu();
  }

  archiveTemplateFromMenu(template?: CertificateTemplate | null) {
    const t = template || this.activeMenuTemplate();
    if (t) this.archiveTemplate(t);
    this.closeActionMenu();
  }

  deleteTemplateFromMenu(template?: CertificateTemplate | null) {
    const t = template || this.activeMenuTemplate();
    if (t) this.deleteDraftTemplate(t);
    this.closeActionMenu();
  }

  viewIndividualMappingFromMenu(template?: CertificateTemplate | null) {
    const t = template || this.activeMenuTemplate();
    if (t) this.openIndividualMappingModal(t);
    this.closeActionMenu();
  }

  // CT-10: Read-only Individual Mapping Modal Methods
  openIndividualMappingModal(template: CertificateTemplate) {
    this.mappingTemplate.set(template);
    this.isMappingModalOpen.set(true);
    this.closeActionMenu();
  }

  closeMappingModal() {
    this.isMappingModalOpen.set(false);
    this.mappingTemplate.set(null);
  }

  onMappingBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.closeMappingModal();
    }
  }

  private isCurriculumMapping(targetType: CertificateTargetType): boolean {
    return targetType === 'course' || targetType === 'class' || targetType === 'phase' || targetType === 'plan';
  }

  private normalizeLevelType(targetType: CertificateTargetType): 'course' | 'phase' | 'plan' {
    if (targetType === 'plan') return 'plan';
    if (targetType === 'phase') return 'phase';
    return 'course';
  }

  getMappingsForTemplate(templateId: string): CertificateMapping[] {
    return this.lms.certificateMappings().filter(
      m => m.templateId === templateId && this.isCurriculumMapping(m.targetType)
    );
  }

  getMappingLevelLabel(targetType: CertificateTargetType): 'Course' | 'Phase' | 'Plan' {
    const normalized = this.normalizeLevelType(targetType);
    if (normalized === 'plan') return 'Plan';
    if (normalized === 'phase') return 'Phase';
    return 'Course';
  }

  getMappingLevelIcon(targetType: CertificateTargetType): string {
    const normalized = this.normalizeLevelType(targetType);
    if (normalized === 'plan') return 'assignment';
    if (normalized === 'phase') return 'step';
    return 'school';
  }

  getTargetTypeColor(targetType: CertificateTargetType): string {
    const normalized = this.normalizeLevelType(targetType);
    switch (normalized) {
      case 'plan':
        return 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'course':
        return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'phase':
        return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800';
    }
  }

  getMappingLmsLabel(mapping: CertificateMapping): string {
    return mapping.lmsName || this.activeLms()?.basicInfo?.lmsName || 'OneLMS Workspace';
  }

  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (!target.closest('.template-action-menu-dropdown') && !target.closest('.template-action-menu-btn')) {
      this.closeActionMenu();
    }
  }

  onWindowChange() {
    if (this.activeMenuTemplate()) {
      this.closeActionMenu();
    }
  }

  // Action Handlers (CT-01: Create Template button here is the primary entry point)
  openCreateWizard() {
    this.router.navigate(['/certificates/templates/create']);
  }

  openEditWizard(template: CertificateTemplate) {
    if (template.status === 'published') {
      this.confirmModal.confirm({
        title: 'Edit Published Certificate Template?',
        message: `"${template.name}" is currently active and attached to ${this.getMappingsForTemplate(template.id).length} curriculum target(s). Any changes will immediately apply to future certificate issuances. Would you like to proceed?`,
        iconType: 'warning',
        confirmText: 'Proceed with Edit'
      }).then(confirmed => {
        if (confirmed) {
          this.router.navigate(['/certificates/templates/edit', template.id]);
        }
      });
    } else {
      this.router.navigate(['/certificates/templates/edit', template.id]);
    }
  }

  duplicateTemplate(template: CertificateTemplate) {
    const copy = this.lms.duplicateCertificateTemplate(template.id);
    this.router.navigate(['/certificates/templates/edit', copy.id]);
  }

  publishTemplate(template: CertificateTemplate) {
    this.confirmModal.confirm({
      title: 'Publish Certificate Template?',
      message: `Publishing "${template.name}" will make it selectable from Course, Phase, and Plan configurations for automated issuance.`,
      iconType: 'success',
      confirmText: 'Publish Template'
    }).then(ok => {
      if (ok) {
        this.lms.publishCertificateTemplate(template.id);
      }
    });
  }

  archiveTemplate(template: CertificateTemplate) {
    this.confirmModal.confirm({
      title: 'Archive Certificate Template?',
      message: `Are you sure you want to archive "${template.name}"? Archived templates remain verifiable for existing graduates but cannot be attached to new courses, phases, or plans.`,
      iconType: 'warning',
      confirmText: 'Archive Template'
    }).then(ok => {
      if (ok) {
        this.lms.archiveCertificateTemplate(template.id);
      }
    });
  }

  deleteDraftTemplate(template: CertificateTemplate) {
    const activeMappings = this.getMappingsForTemplate(template.id);
    if (activeMappings.length > 0) {
      this.confirmModal.confirm({
        title: 'Cannot Delete Attached Template',
        message: `Template "${template.name}" is currently attached to ${activeMappings.length} curriculum target(s) (${activeMappings.map(m => m.targetName).slice(0, 2).join(', ')}${activeMappings.length > 2 ? '...' : ''}). Detach it from the respective Course, Phase, or Plan before deleting.`,
        iconType: 'danger',
        confirmText: 'View Individual Mapping'
      }).then(ok => {
        if (ok) {
          this.openIndividualMappingModal(template);
        }
      });
      return;
    }

    this.confirmModal.confirm({
      title: 'Delete Draft Template?',
      message: `Are you sure you want to permanently delete draft template "${template.name}"? This action cannot be undone.`,
      iconType: 'danger',
      confirmText: 'Delete Draft'
    }).then(ok => {
      if (ok) {
        try {
          this.lms.deleteCertificateTemplate(template.id);
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : 'Could not delete template.';
          this.confirmModal.confirm({
            title: 'Deletion Failed',
            message,
            iconType: 'danger',
            confirmText: 'OK'
          });
        }
      }
    });
  }

  // Preview Modal
  openPreview(template: CertificateTemplate) {
    this.previewModalTemplate.set(template);
    this.previewSampleData.set(true);
    this.previewLevel.set('course');
  }

  closePreview() {
    this.previewModalTemplate.set(null);
  }

  // Status Badge Class Helper
  getStatusBadgeClass(status: CertificateTemplateStatus): string {
    switch (status) {
      case 'published':
        return 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/40';
      case 'draft':
        return 'bg-amber-50 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/40';
      case 'archived':
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  }
}

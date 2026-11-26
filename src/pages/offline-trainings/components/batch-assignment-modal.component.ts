import { Component, ChangeDetectionStrategy, inject, input, output, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LmsDataService } from '../../../services/lms-data.service';
import { OfflineBatch, OfflineBatchMember } from '../../../models/offline-training.model';
import { ModalOverlayComponent } from '../../../components/modal-overlay/modal-overlay.component';

interface CsvBatchRow {
  rowNum: number;
  name: string;
  email: string;
  bracPin: string;
  designation: string;
  status: 'ready' | 'error' | 'already_assigned';
  errorReason?: string;
  matchedUserId?: string;
  avatar?: string;
}

@Component({
  selector: 'app-batch-assignment-modal',
  imports: [CommonModule, ModalOverlayComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-overlay
      [isOpen]="isOpen()"
      [title]="editingBatch() ? 'Manage Batch & Trainees' : 'Create Batch & Assign Trainees'"
      [subtitle]="'Tag trainees directly from the user directory or bulk upload a validated CSV roster.'"
      maxWidth="3xl"
      (close)="closed.emit()">

      <div class="space-y-5">
        <!-- Batch Name Input -->
        <div>
          <label class="block text-xs font-bold text-text-primary mb-1.5">
            Batch Name <span class="text-rose-500">*</span>
          </label>
          <input
            type="text"
            [value]="batchName()"
            (input)="onBatchNameInput($event)"
            placeholder="e.g. Batch 3 — Sylhet Rural Health Supervisors"
            class="w-full px-3.5 py-2.5 rounded-xl bg-base-100 border border-base-300 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-tenant-500/30 focus:border-tenant-500 transition-all" />
        </div>

        <!-- Mode Switcher Tabs -->
        <div class="flex items-center justify-between gap-3 border-b border-base-200 pb-3 flex-wrap">
          <div class="flex items-center gap-1.5 bg-base-200/70 p-1 rounded-xl border border-base-300">
            <button
              type="button"
              (click)="activeTab.set('tag')"
              class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              [class]="activeTab() === 'tag'
                ? 'bg-base-100 text-text-primary shadow-xs border border-base-300'
                : 'text-text-secondary hover:text-text-primary'">
              <span class="material-symbols-outlined text-sm">person_search</span>
              <span>Tag Users</span>
            </button>
            <button
              type="button"
              (click)="activeTab.set('bulk')"
              class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              [class]="activeTab() === 'bulk'
                ? 'bg-base-100 text-text-primary shadow-xs border border-base-300'
                : 'text-text-secondary hover:text-text-primary'">
              <span class="material-symbols-outlined text-sm">upload_file</span>
              <span>Bulk Upload (.CSV)</span>
            </button>
          </div>

          <div class="text-xs font-semibold text-text-secondary tabular-nums">
            Selected in batch: <strong class="text-text-primary font-mono">{{ selectedMembers().length }}</strong> trainee{{ selectedMembers().length === 1 ? '' : 's' }}
          </div>
        </div>

        <!-- TAB 1: USER TAGGING -->
        @if (activeTab() === 'tag') {
          <div class="space-y-3">
            <div class="relative">
              <span class="material-symbols-outlined text-base text-text-secondary absolute left-3 top-1/2 -translate-y-1/2">search</span>
              <input
                type="text"
                [value]="searchQuery()"
                (input)="onSearchInput($event)"
                placeholder="Search users by name, email, or department..."
                class="w-full pl-9 pr-3.5 py-2 rounded-xl bg-base-100 border border-base-300 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-tenant-500/30 focus:border-tenant-500" />
            </div>

            <div class="max-h-64 overflow-y-auto rounded-xl border border-base-300 divide-y divide-base-200 bg-base-100">
              @for (user of filteredDirectoryUsers(); track user.id) {
                @let isChecked = isUserSelected(user.id, user.email);
                <label
                  class="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-base-200/50 transition-colors cursor-pointer">
                  <div class="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      [checked]="isChecked"
                      (change)="toggleDirectoryUser(user)"
                      class="w-4 h-4 rounded accent-tenant-600 cursor-pointer shrink-0" />
                    <div class="w-8 h-8 rounded-full bg-base-200 border border-base-300 overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold text-text-secondary">
                      @if (user.avatar) {
                        <img [src]="user.avatar" [alt]="user.name" referrerpolicy="no-referrer" class="w-full h-full object-cover" />
                      } @else {
                        <span>{{ user.name.charAt(0) }}</span>
                      }
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-text-primary truncate">{{ user.name }}</div>
                      <div class="text-[11px] text-text-secondary truncate">{{ user.email }} • {{ user.department || 'Field Operations' }}</div>
                    </div>
                  </div>
                  @if (isChecked) {
                    <span class="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800 shrink-0">
                      Selected
                    </span>
                  }
                </label>
              } @empty {
                <div class="p-6 text-center text-xs text-text-secondary">
                  No users match "{{ searchQuery() }}".
                </div>
              }
            </div>
          </div>
        }

        <!-- TAB 2: BULK UPLOAD (.CSV) WITH ATOMIC VALIDATION -->
        @if (activeTab() === 'bulk') {
          <div class="space-y-4">
            <div class="p-4 rounded-xl bg-base-200/50 border border-base-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div class="text-xs font-bold text-text-primary">Upload Batch Roster CSV</div>
                <div class="text-[11px] text-text-secondary mt-0.5">
                  Columns: <code class="font-mono text-text-primary">Name, Email, BRAC_PIN, Designation</code>. All rows are validated before commit — valid rows are never partially committed if errors exist.
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  (click)="downloadTemplate()"
                  class="px-3 py-1.5 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-xs font-semibold text-text-primary flex items-center gap-1.5 cursor-pointer">
                  <span class="material-symbols-outlined text-sm">download</span>
                  <span>Template CSV</span>
                </button>
                <button
                  type="button"
                  (click)="loadSampleCsv(false)"
                  class="px-3 py-1.5 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-xs font-semibold text-tenant-600 flex items-center gap-1.5 cursor-pointer">
                  <span class="material-symbols-outlined text-sm">science</span>
                  <span>Load Valid Sample</span>
                </button>
                <button
                  type="button"
                  (click)="loadSampleCsv(true)"
                  class="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer">
                  <span class="material-symbols-outlined text-sm">bug_report</span>
                  <span>Test With Errors</span>
                </button>
              </div>
            </div>

            <!-- Dropzone / File Input -->
            <label class="block p-5 rounded-xl border-2 border-dashed border-base-300 hover:border-tenant-500/60 bg-base-100 text-center cursor-pointer transition-colors">
              <input type="file" accept=".csv,text/csv" class="hidden" (change)="onFileSelected($event)" />
              <span class="material-symbols-outlined text-2xl text-tenant-600">cloud_upload</span>
              <div class="text-xs font-bold text-text-primary mt-1">
                {{ uploadedFileName() ? uploadedFileName() : 'Click to upload a .CSV roster file' }}
              </div>
              <div class="text-[11px] text-text-secondary mt-0.5">UTF-8 CSV with header row</div>
            </label>

            <!-- Preview & Validation Summary -->
            @if (csvRows().length > 0) {
              <div class="space-y-3">
                <div class="grid grid-cols-3 gap-3">
                  <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Ready to Add</div>
                    <div class="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums mt-0.5">{{ readyRows().length }}</div>
                  </div>
                  <div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/70">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">Rows With Errors</div>
                    <div class="text-lg font-extrabold text-rose-700 dark:text-rose-300 font-mono tabular-nums mt-0.5">{{ errorRows().length }}</div>
                  </div>
                  <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70">
                    <div class="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Already Assigned</div>
                    <div class="text-lg font-extrabold text-amber-700 dark:text-amber-300 font-mono tabular-nums mt-0.5">{{ duplicateRows().length }}</div>
                  </div>
                </div>

                @if (errorRows().length > 0) {
                  <div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
                      <span class="material-symbols-outlined text-base shrink-0 mt-0.5">error</span>
                      <span>
                        <strong>Commit blocked:</strong> {{ errorRows().length }} row(s) contain validation errors. Valid rows are never partially committed. Download the error rows, fix them, and re-upload.
                      </span>
                    </div>
                    <button
                      type="button"
                      (click)="downloadErrorRows()"
                      class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer">
                      <span class="material-symbols-outlined text-sm">download</span>
                      <span>Download Error Rows</span>
                    </button>
                  </div>
                }

                <div class="max-h-52 overflow-auto rounded-xl border border-base-300">
                  <table class="w-full text-left text-xs">
                    <thead class="bg-base-200/80 text-[10px] uppercase tracking-wider text-text-secondary sticky top-0">
                      <tr>
                        <th class="px-3 py-2 font-bold">#</th>
                        <th class="px-3 py-2 font-bold">Name</th>
                        <th class="px-3 py-2 font-bold">Email</th>
                        <th class="px-3 py-2 font-bold">PIN</th>
                        <th class="px-3 py-2 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-base-200 bg-base-100">
                      @for (row of csvRows(); track row.rowNum) {
                        <tr>
                          <td class="px-3 py-2 font-mono text-text-secondary">{{ row.rowNum }}</td>
                          <td class="px-3 py-2 font-semibold text-text-primary">{{ row.name || '—' }}</td>
                          <td class="px-3 py-2 text-text-secondary font-mono">{{ row.email || '—' }}</td>
                          <td class="px-3 py-2 text-text-secondary font-mono">{{ row.bracPin || '—' }}</td>
                          <td class="px-3 py-2">
                            @if (row.status === 'ready') {
                              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                                Ready
                              </span>
                            } @else if (row.status === 'already_assigned') {
                              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                                Already assigned
                              </span>
                            } @else {
                              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-bold text-[10px]">
                                {{ row.errorReason }}
                              </span>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    (click)="clearCsv()"
                    class="px-3 py-1.5 rounded-lg border border-base-300 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
                    Clear File
                  </button>
                  <button
                    type="button"
                    [disabled]="errorRows().length > 0 || readyRows().length === 0"
                    (click)="commitCsvRows()"
                    class="px-4 py-1.5 rounded-lg bg-tenant-600 hover:bg-tenant-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                    <span class="material-symbols-outlined text-sm">check_circle</span>
                    <span>Commit {{ readyRows().length }} Valid Row{{ readyRows().length === 1 ? '' : 's' }} to Batch</span>
                  </button>
                </div>
              </div>
            }
          </div>
        }

        <!-- Current Members Summary Strip -->
        @if (selectedMembers().length > 0) {
          <div class="pt-3 border-t border-base-200 space-y-2">
            <div class="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
              Assigned Batch Members ({{ selectedMembers().length }})
            </div>
            <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              @for (m of selectedMembers(); track m.userId) {
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-base-200/80 border border-base-300 text-xs text-text-primary">
                  <span class="font-medium">{{ m.name }}</span>
                  @if (m.source === 'bulk_upload') {
                    <span class="text-[9px] font-bold uppercase px-1 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">CSV</span>
                  }
                  <button
                    type="button"
                    (click)="removeMember(m.userId)"
                    class="text-text-secondary hover:text-rose-600 cursor-pointer flex items-center">
                    <span class="material-symbols-outlined text-sm">close</span>
                  </button>
                </span>
              }
            </div>
          </div>
        }

      </div>

      <!-- Modal Footer -->
      <div modal-footer class="px-6 py-4 border-t border-base-300 bg-base-200/40 flex items-center justify-end gap-2.5">
        <button
          type="button"
          (click)="closed.emit()"
          class="px-4 py-2 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 text-xs font-semibold text-text-primary cursor-pointer">
          Cancel
        </button>
        <button
          type="button"
          [disabled]="!canSaveBatch()"
          (click)="saveBatch()"
          class="px-5 py-2 rounded-xl bg-tenant-600 hover:bg-tenant-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs">
          <span class="material-symbols-outlined text-sm">save</span>
          <span>{{ editingBatch() ? 'Update Batch' : 'Save Batch' }}</span>
        </button>
      </div>
    </app-modal-overlay>
  `
})
export class BatchAssignmentModalComponent implements OnInit {
  private lmsData = inject(LmsDataService);

  isOpen = input<boolean>(false);
  editingBatch = input<OfflineBatch | null>(null);
  defaultBatchName = input<string>('Batch 1');

  closed = output<void>();
  saved = output<OfflineBatch>();

  activeTab = signal<'tag' | 'bulk'>('tag');
  batchName = signal<string>('');
  searchQuery = signal<string>('');
  selectedMembers = signal<OfflineBatchMember[]>([]);

  uploadedFileName = signal<string>('');
  csvRows = signal<CsvBatchRow[]>([]);

  readyRows = computed(() => this.csvRows().filter(r => r.status === 'ready'));
  errorRows = computed(() => this.csvRows().filter(r => r.status === 'error'));
  duplicateRows = computed(() => this.csvRows().filter(r => r.status === 'already_assigned'));

  filteredDirectoryUsers = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const users = this.lmsData.tenantUsers();
    if (!q) return users;
    return users.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q)
    );
  });

  canSaveBatch = computed(() => {
    return this.batchName().trim().length > 0 && this.selectedMembers().length > 0;
  });

  ngOnInit(): void {
    const existing = this.editingBatch();
    if (existing) {
      this.batchName.set(existing.name);
      this.selectedMembers.set([...existing.members]);
    } else {
      this.batchName.set(this.defaultBatchName() || 'Batch 1');
      this.selectedMembers.set([]);
    }
  }

  onBatchNameInput(event: Event): void {
    this.batchName.set((event.target as HTMLInputElement).value);
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  isUserSelected(userId: string, email: string): boolean {
    return this.selectedMembers().some(
      m => m.userId === userId || m.email.toLowerCase() === email.toLowerCase()
    );
  }

  toggleDirectoryUser(user: { id: string; name: string; email: string; department?: string; avatar?: string }): void {
    const exists = this.isUserSelected(user.id, user.email);
    if (exists) {
      this.selectedMembers.update(list => list.filter(m => m.userId !== user.id && m.email.toLowerCase() !== user.email.toLowerCase()));
    } else {
      this.selectedMembers.update(list => [
        ...list,
        {
          userId: user.id,
          name: user.name,
          email: user.email,
          department: user.department,
          avatar: user.avatar,
          source: 'tagged'
        }
      ]);
    }
  }

  removeMember(userId: string): void {
    this.selectedMembers.update(list => list.filter(m => m.userId !== userId));
  }

  downloadTemplate(): void {
    const csv = [
      'Name,Email,BRAC_PIN,Designation',
      'Tahmid Rahman,tahmid.rahman@brac.net,BRAC-20114,Field Health Coordinator',
      'Farjana Yasmin,farjana.yasmin@brac.net,BRAC-20115,Community Trainer'
    ].join('\n');
    this.triggerCsvDownload(csv, 'offline-training-batch-template.csv');
  }

  loadSampleCsv(includeErrors: boolean): void {
    const existingEmails = new Set(this.selectedMembers().map(m => m.email.toLowerCase()));
    const firstExisting = this.selectedMembers()[0];
    const lines = [
      'Name,Email,BRAC_PIN,Designation',
      'Tahmid Rahman,tahmid.rahman@brac.net,BRAC-20114,Field Health Coordinator',
      'Farjana Yasmin,farjana.yasmin@brac.net,BRAC-20115,Community Trainer',
      'Sajjadul Haque,sajjadul.haque@brac.net,BRAC-20116,Area Supervisor'
    ];
    if (firstExisting) {
      lines.push(`${firstExisting.name},${firstExisting.email},${firstExisting.bracPin || 'BRAC-10421'},Field Officer`);
    } else if (existingEmails.size === 0) {
      lines.push('Tahmid Rahman,tahmid.rahman@brac.net,BRAC-20114,Field Health Coordinator');
    }
    if (includeErrors) {
      lines.push(',missing.name@brac.net,BRAC-20199,Health Worker');
      lines.push('Invalid Email User,not-an-email,BRAC-20200,Field Officer');
    }
    this.uploadedFileName.set(includeErrors ? 'sample_roster_with_errors.csv' : 'sample_roster_valid.csv');
    this.parseCsvContent(lines.join('\n'));
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadedFileName.set(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      this.parseCsvContent(String(reader.result || ''));
    };
    reader.readAsText(file);
    input.value = '';
  }

  private parseCsvContent(content: string): void {
    const lines = content
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.length > 0);
    if (lines.length <= 1) {
      this.csvRows.set([]);
      return;
    }

    const existingEmails = new Set(this.selectedMembers().map(m => m.email.toLowerCase()));
    const seenInFile = new Set<string>();
    const directory = this.lmsData.tenantUsers();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const parsed: CsvBatchRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim());
      const name = cols[0] || '';
      const email = cols[1] || '';
      const bracPin = cols[2] || '';
      const designation = cols[3] || '';
      const lowerEmail = email.toLowerCase();

      if (!name) {
        parsed.push({ rowNum: i + 1, name, email, bracPin, designation, status: 'error', errorReason: 'Missing trainee name' });
        continue;
      }
      if (!email || !emailRegex.test(email)) {
        parsed.push({ rowNum: i + 1, name, email, bracPin, designation, status: 'error', errorReason: 'Invalid email address' });
        continue;
      }
      if (existingEmails.has(lowerEmail) || seenInFile.has(lowerEmail)) {
        parsed.push({ rowNum: i + 1, name, email, bracPin, designation, status: 'already_assigned' });
        continue;
      }

      seenInFile.add(lowerEmail);
      const matched = directory.find(u => u.email.toLowerCase() === lowerEmail);
      parsed.push({
        rowNum: i + 1,
        name,
        email,
        bracPin,
        designation,
        status: 'ready',
        matchedUserId: matched?.id || `usr-csv-${Date.now()}-${i}`,
        avatar: matched?.avatar
      });
    }

    this.csvRows.set(parsed);
  }

  downloadErrorRows(): void {
    const errors = this.errorRows();
    if (errors.length === 0) return;
    const header = 'Row,Name,Email,BRAC_PIN,Designation,Error_Reason';
    const body = errors.map(r => `${r.rowNum},"${r.name}","${r.email}","${r.bracPin}","${r.designation}","${r.errorReason || ''}"`);
    this.triggerCsvDownload([header, ...body].join('\n'), 'batch-upload-error-rows.csv');
  }

  commitCsvRows(): void {
    // Atomic rule: never partially commit if any error row exists
    if (this.errorRows().length > 0 || this.readyRows().length === 0) return;
    const toAdd: OfflineBatchMember[] = this.readyRows().map(r => ({
      userId: r.matchedUserId || `usr-csv-${Date.now()}-${r.rowNum}`,
      name: r.name,
      email: r.email,
      bracPin: r.bracPin,
      designation: r.designation,
      avatar: r.avatar,
      source: 'bulk_upload'
    }));
    this.selectedMembers.update(list => [...list, ...toAdd]);
    this.clearCsv();
    this.activeTab.set('tag');
  }

  clearCsv(): void {
    this.uploadedFileName.set('');
    this.csvRows.set([]);
  }

  saveBatch(): void {
    if (!this.canSaveBatch()) return;
    const existing = this.editingBatch();
    this.saved.emit({
      id: existing?.id || `batch-${Date.now()}`,
      name: this.batchName().trim(),
      members: [...this.selectedMembers()]
    });
  }

  private triggerCsvDownload(csvText: string, fileName: string): void {
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }
}

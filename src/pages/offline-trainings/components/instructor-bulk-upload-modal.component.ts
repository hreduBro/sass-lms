import { Component, ChangeDetectionStrategy, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalOverlayComponent } from '../../../components/modal-overlay/modal-overlay.component';
import { AttendanceStatus } from '../../../models/offline-training.model';

export interface BulkAttendanceEntry {
  email: string;
  name: string;
  dayDate: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface BulkMarkEntry {
  email: string;
  name: string;
  mark: number;
  maxMark: number;
  remark?: string;
}

interface ParsedRow {
  rowNum: number;
  email: string;
  name: string;
  col3: string; // dayDate (attendance) or mark (marks)
  col4: string; // status (attendance) or maxMark (marks)
  col5: string; // remarks
  status: 'ready' | 'error';
  errorReason?: string;
}

@Component({
  selector: 'app-instructor-bulk-upload-modal',
  imports: [CommonModule, ModalOverlayComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-overlay
      [isOpen]="isOpen()"
      [title]="mode() === 'attendance' ? 'Bulk Upload Attendance (.CSV)' : 'Bulk Upload Mark Sheet (.CSV)'"
      [subtitle]="mode() === 'attendance'
        ? 'Validate attendance rows across trainees and commit atomically. Error rows can be downloaded for correction.'
        : 'Validate trainee scores against maximum marks and commit atomically. Valid rows are never partially committed.'"
      maxWidth="3xl"
      (close)="closed.emit()">

      <div class="space-y-4">
        <div class="p-4 rounded-xl bg-base-200/60 border border-base-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="text-xs font-bold text-text-primary">Expected CSV Format</div>
            <div class="text-[11px] text-text-secondary mt-0.5 font-mono">
              @if (mode() === 'attendance') {
                Email, Name, Session_Date (DD/MM/YYYY), Status (present|absent|late|excused), Remarks
              } @else {
                Email, Name, Score, Max_Marks, Remarks
              }
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              (click)="downloadTemplate()"
              class="px-3 py-1.5 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-xs font-semibold text-text-primary flex items-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-sm">download</span>
              <span>Template</span>
            </button>
            <button
              type="button"
              (click)="loadSample(false)"
              class="px-3 py-1.5 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 text-xs font-semibold text-tenant-600 flex items-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-sm">science</span>
              <span>Valid Sample</span>
            </button>
            <button
              type="button"
              (click)="loadSample(true)"
              class="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-sm">bug_report</span>
              <span>Sample w/ Errors</span>
            </button>
          </div>
        </div>

        <label class="block p-5 rounded-xl border-2 border-dashed border-base-300 hover:border-tenant-500/60 bg-base-100 text-center cursor-pointer transition-colors">
          <input type="file" accept=".csv,text/csv" class="hidden" (change)="onFileSelected($event)" />
          <span class="material-symbols-outlined text-2xl text-tenant-600">upload_file</span>
          <div class="text-xs font-bold text-text-primary mt-1">
            {{ fileName() ? fileName() : 'Click to select CSV file' }}
          </div>
          <div class="text-[11px] text-text-secondary mt-0.5">All rows are checked before saving</div>
        </label>

        @if (rows().length > 0) {
          <div class="grid grid-cols-2 gap-3">
            <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Ready Rows</div>
              <div class="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">{{ readyRows().length }}</div>
            </div>
            <div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
              <div class="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">Error Rows</div>
              <div class="text-lg font-extrabold text-rose-700 dark:text-rose-300 font-mono tabular-nums">{{ errorRows().length }}</div>
            </div>
          </div>

          @if (errorRows().length > 0) {
            <div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="text-xs text-rose-800 dark:text-rose-200">
                <strong>Upload blocked:</strong> Fix {{ errorRows().length }} error row(s) and re-upload. Valid rows will not be partially committed.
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

          <div class="max-h-56 overflow-auto rounded-xl border border-base-300">
            <table class="w-full text-left text-xs">
              <thead class="bg-base-200/80 text-[10px] uppercase tracking-wider text-text-secondary sticky top-0">
                <tr>
                  <th class="px-3 py-2 font-bold">#</th>
                  <th class="px-3 py-2 font-bold">Trainee</th>
                  <th class="px-3 py-2 font-bold">{{ mode() === 'attendance' ? 'Session Date' : 'Score' }}</th>
                  <th class="px-3 py-2 font-bold">{{ mode() === 'attendance' ? 'Attendance' : 'Max Marks' }}</th>
                  <th class="px-3 py-2 font-bold">Validation</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-base-200 bg-base-100">
                @for (r of rows(); track r.rowNum) {
                  <tr>
                    <td class="px-3 py-2 font-mono text-text-secondary">{{ r.rowNum }}</td>
                    <td class="px-3 py-2">
                      <div class="font-semibold text-text-primary">{{ r.name || '—' }}</div>
                      <div class="text-[11px] font-mono text-text-secondary">{{ r.email || '—' }}</div>
                    </td>
                    <td class="px-3 py-2 font-mono text-text-primary">{{ r.col3 || '—' }}</td>
                    <td class="px-3 py-2 font-mono text-text-primary">{{ r.col4 || '—' }}</td>
                    <td class="px-3 py-2">
                      @if (r.status === 'ready') {
                        <span class="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">Ready</span>
                      } @else {
                        <span class="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[10px] font-bold">{{ r.errorReason }}</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-base-200">
          <button
            type="button"
            (click)="closed.emit()"
            class="px-4 py-2 rounded-xl border border-base-300 bg-base-100 hover:bg-base-200 text-xs font-semibold text-text-primary cursor-pointer">
            Cancel
          </button>
          <button
            type="button"
            [disabled]="errorRows().length > 0 || readyRows().length === 0"
            (click)="commit()"
            class="px-5 py-2 rounded-xl bg-tenant-600 hover:bg-tenant-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-sm">check_circle</span>
            <span>Commit {{ readyRows().length }} Row{{ readyRows().length === 1 ? '' : 's' }}</span>
          </button>
        </div>
      </div>
    </app-modal-overlay>
  `
})
export class InstructorBulkUploadModalComponent {
  isOpen = input<boolean>(false);
  mode = input<'attendance' | 'marks'>('attendance');
  defaultDate = input<string>('28/03/2026');
  knownTrainees = input<Array<{ email: string; name: string }>>([]);

  closed = output<void>();
  commitAttendance = output<BulkAttendanceEntry[]>();
  commitMarks = output<BulkMarkEntry[]>();

  fileName = signal<string>('');
  rows = signal<ParsedRow[]>([]);

  readyRows = computed(() => this.rows().filter(r => r.status === 'ready'));
  errorRows = computed(() => this.rows().filter(r => r.status === 'error'));

  downloadTemplate(): void {
    const trainees = this.knownTrainees();
    const t1 = trainees[0] || { email: 'shakil.ahmed@brac.net', name: 'Shakil Ahmed' };
    const t2 = trainees[1] || { email: 'rashedul.karim@brac.net', name: 'Rashedul Karim' };
    if (this.mode() === 'attendance') {
      const csv = [
        'Email,Name,Session_Date,Status,Remarks',
        `${t1.email},${t1.name},${this.defaultDate()},present,Checked in on time`,
        `${t2.email},${t2.name},${this.defaultDate()},present,Checked in on time`
      ].join('\n');
      this.downloadCsv(csv, 'attendance-upload-template.csv');
    } else {
      const csv = [
        'Email,Name,Score,Max_Marks,Remarks',
        `${t1.email},${t1.name},88,100,Strong practical performance`,
        `${t2.email},${t2.name},76,100,Meets standard`
      ].join('\n');
      this.downloadCsv(csv, 'marksheet-upload-template.csv');
    }
  }

  loadSample(withErrors: boolean): void {
    const trainees = this.knownTrainees();
    const t1 = trainees[0] || { email: 'shakil.ahmed@brac.net', name: 'Shakil Ahmed' };
    const t2 = trainees[1] || { email: 'rashedul.karim@brac.net', name: 'Rashedul Karim' };
    const t3 = trainees[2] || { email: 'mahmuda.akter@brac.net', name: 'Mahmuda Akter' };

    if (this.mode() === 'attendance') {
      const lines = [
        'Email,Name,Session_Date,Status,Remarks',
        `${t1.email},${t1.name},${this.defaultDate()},present,On time`,
        `${t2.email},${t2.name},${this.defaultDate()},late,Arrived 10m late`,
        `${t3.email},${t3.name},${this.defaultDate()},present,On time`
      ];
      if (withErrors) {
        lines.push(`unknown-email,Missing Status User,${this.defaultDate()},maybe,Invalid status`);
      }
      this.fileName.set(withErrors ? 'attendance_with_errors.csv' : 'attendance_sample.csv');
      this.parseCsv(lines.join('\n'));
    } else {
      const lines = [
        'Email,Name,Score,Max_Marks,Remarks',
        `${t1.email},${t1.name},91,100,Excellent triage drill`,
        `${t2.email},${t2.name},82,100,Solid execution`,
        `${t3.email},${t3.name},96,100,Top scorer`
      ];
      if (withErrors) {
        lines.push(`${t1.email},${t1.name},145,100,Exceeds max marks`);
      }
      this.fileName.set(withErrors ? 'marksheet_with_errors.csv' : 'marksheet_sample.csv');
      this.parseCsv(lines.join('\n'));
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.fileName.set(file.name);
    const reader = new FileReader();
    reader.onload = () => this.parseCsv(String(reader.result || ''));
    reader.readAsText(file);
    input.value = '';
  }

  private parseCsv(content: string): void {
    const lines = content.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length <= 1) {
      this.rows.set([]);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validStatuses = ['present', 'absent', 'late', 'excused'];
    const parsed: ParsedRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim());
      const email = cols[0] || '';
      const name = cols[1] || '';
      const col3 = cols[2] || '';
      const col4 = cols[3] || '';
      const col5 = cols[4] || '';

      if (!email || !emailRegex.test(email)) {
        parsed.push({ rowNum: i + 1, email, name, col3, col4, col5, status: 'error', errorReason: 'Invalid email' });
        continue;
      }

      if (this.mode() === 'attendance') {
        if (!col3) {
          parsed.push({ rowNum: i + 1, email, name, col3, col4, col5, status: 'error', errorReason: 'Missing session date' });
          continue;
        }
        if (!validStatuses.includes(col4.toLowerCase())) {
          parsed.push({ rowNum: i + 1, email, name, col3, col4, col5, status: 'error', errorReason: 'Status must be present/absent/late/excused' });
          continue;
        }
        parsed.push({ rowNum: i + 1, email, name: name || email.split('@')[0], col3, col4: col4.toLowerCase(), col5, status: 'ready' });
      } else {
        const score = Number(col3);
        const max = Number(col4 || 100);
        if (isNaN(score) || score < 0) {
          parsed.push({ rowNum: i + 1, email, name, col3, col4, col5, status: 'error', errorReason: 'Score must be a valid number >= 0' });
          continue;
        }
        if (isNaN(max) || max <= 0) {
          parsed.push({ rowNum: i + 1, email, name, col3, col4, col5, status: 'error', errorReason: 'Max marks must be > 0' });
          continue;
        }
        if (score > max) {
          parsed.push({ rowNum: i + 1, email, name, col3, col4, col5, status: 'error', errorReason: 'Score exceeds max marks' });
          continue;
        }
        parsed.push({ rowNum: i + 1, email, name: name || email.split('@')[0], col3: String(score), col4: String(max), col5, status: 'ready' });
      }
    }

    this.rows.set(parsed);
  }

  downloadErrorRows(): void {
    const errors = this.errorRows();
    if (errors.length === 0) return;
    const header = this.mode() === 'attendance'
      ? 'Row,Email,Name,Session_Date,Status,Remarks,Error'
      : 'Row,Email,Name,Score,Max_Marks,Remarks,Error';
    const body = errors.map(r => `${r.rowNum},"${r.email}","${r.name}","${r.col3}","${r.col4}","${r.col5}","${r.errorReason || ''}"`);
    this.downloadCsv([header, ...body].join('\n'), `${this.mode()}-error-rows.csv`);
  }

  commit(): void {
    if (this.errorRows().length > 0 || this.readyRows().length === 0) return;
    if (this.mode() === 'attendance') {
      this.commitAttendance.emit(
        this.readyRows().map(r => ({
          email: r.email,
          name: r.name,
          dayDate: r.col3,
          status: r.col4 as AttendanceStatus,
          remarks: r.col5
        }))
      );
    } else {
      this.commitMarks.emit(
        this.readyRows().map(r => ({
          email: r.email,
          name: r.name,
          mark: Number(r.col3),
          maxMark: Number(r.col4),
          remark: r.col5
        }))
      );
    }
    this.rows.set([]);
    this.fileName.set('');
  }

  private downloadCsv(csvText: string, name: string): void {
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }
}

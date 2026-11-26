import { Component, ChangeDetectionStrategy, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { formatDDMMYYYY, parseDDMMYYYY } from '../../models/offline-training.model';

interface CalendarCell {
  date: Date;
  formatted: string;
  dayNum: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  orderIndex: number; // 1-based Day # if selected, 0 otherwise
}

@Component({
  selector: 'app-multi-date-picker',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-2xl border border-base-300 bg-base-100 overflow-hidden shadow-xs">
      <div class="grid grid-cols-1 lg:grid-cols-12">

        <!-- Calendar Grid -->
        <div class="lg:col-span-7 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-base-200">
          <!-- Month Header -->
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                (click)="prevMonth()"
                class="w-8 h-8 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                aria-label="Previous month">
                <span class="material-symbols-outlined text-base">chevron_left</span>
              </button>
              <span class="text-sm font-bold text-text-primary min-w-[140px] text-center">
                {{ monthLabel() }}
              </span>
              <button
                type="button"
                (click)="nextMonth()"
                class="w-8 h-8 rounded-lg border border-base-300 bg-base-100 hover:bg-base-200 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                aria-label="Next month">
                <span class="material-symbols-outlined text-base">chevron_right</span>
              </button>
            </div>

            <button
              type="button"
              (click)="jumpToToday()"
              class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-base-300 bg-base-100 hover:bg-base-200 text-text-secondary hover:text-text-primary transition-colors cursor-pointer">
              Today
            </button>
          </div>

          <!-- Weekday Headers -->
          <div class="grid grid-cols-7 gap-1 mb-1.5">
            @for (wd of weekdays; track wd) {
              <div class="text-center text-[10px] font-bold uppercase tracking-wider text-text-secondary py-1">
                {{ wd }}
              </div>
            }
          </div>

          <!-- Calendar Days -->
          <div class="grid grid-cols-7 gap-1">
            @for (cell of calendarCells(); track cell.formatted) {
              <button
                type="button"
                (click)="toggleDate(cell.formatted)"
                class="relative h-10 rounded-xl text-xs font-semibold transition-all flex flex-col items-center justify-center cursor-pointer tabular-nums"
                [class]="cell.isSelected
                  ? 'bg-tenant-600 text-white shadow-xs ring-2 ring-tenant-500/20'
                  : cell.isCurrentMonth
                    ? (cell.isToday
                      ? 'bg-tenant-50 dark:bg-tenant-500/15 text-tenant-700 dark:text-tenant-300 border border-tenant-500/40 hover:bg-tenant-100'
                      : 'text-text-primary hover:bg-base-200')
                    : 'text-text-secondary/40 hover:bg-base-200/50'">
                <span>{{ cell.dayNum }}</span>
                @if (cell.isSelected) {
                  <span class="text-[9px] font-bold leading-none opacity-90">D{{ cell.orderIndex }}</span>
                }
              </button>
            }
          </div>

          <p class="text-[11px] text-text-secondary mt-3 flex items-center gap-1.5">
            <span class="material-symbols-outlined text-sm text-tenant-600">touch_app</span>
            <span>Click dates to add or remove session days. Non-consecutive dates are supported.</span>
          </p>
        </div>

        <!-- Selected Schedule List -->
        <div class="lg:col-span-5 p-4 sm:p-5 bg-base-200/30 flex flex-col justify-between gap-4">
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h4 class="text-xs font-bold uppercase tracking-wider text-text-primary">Selected Session Dates</h4>
                <p class="text-[11px] text-text-secondary mt-0.5 tabular-nums">
                  {{ sortedDates().length }} day{{ sortedDates().length === 1 ? '' : 's' }} scheduled
                </p>
              </div>
              @if (sortedDates().length > 0) {
                <button
                  type="button"
                  (click)="clearAll()"
                  class="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer">
                  Clear all
                </button>
              }
            </div>

            @if (sortedDates().length === 0) {
              <div class="p-5 rounded-xl border border-dashed border-base-300 bg-base-100/70 text-center space-y-1.5">
                <span class="material-symbols-outlined text-2xl text-text-secondary/50">event_busy</span>
                <p class="text-xs font-semibold text-text-primary">No session dates picked</p>
                <p class="text-[11px] text-text-secondary">Pick at least one date on the calendar to build your Step 2 day rows.</p>
              </div>
            } @else {
              <div class="space-y-2 max-h-[230px] overflow-y-auto pr-1">
                @for (dt of sortedDates(); track dt; let i = $index) {
                  <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-base-100 border border-base-300 shadow-2xs">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <span class="px-2 py-0.5 rounded-md bg-tenant-50 dark:bg-tenant-500/20 text-tenant-700 dark:text-tenant-300 text-[10px] font-bold uppercase tracking-wider tabular-nums shrink-0">
                        Day {{ i + 1 }}
                      </span>
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-text-primary font-mono tabular-nums">{{ dt }}</div>
                        <div class="text-[10px] text-text-secondary truncate">{{ formatDayName(dt) }}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      (click)="removeDate(dt)"
                      class="p-1 rounded-lg text-text-secondary hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      aria-label="Remove session date">
                      <span class="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Non-blocking mismatch warning (OT-05) -->
          @if (hasMismatchWarning()) {
            <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 flex items-start gap-2.5">
              <span class="material-symbols-outlined text-amber-600 dark:text-amber-400 text-base shrink-0 mt-0.5">warning</span>
              <div class="text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong class="font-bold">Estimate differs from picked dates:</strong>
                Estimated days is <span class="font-mono font-bold">{{ estimatedDays() }}</span>, while you have picked
                <span class="font-mono font-bold">{{ sortedDates().length }}</span> date{{ sortedDates().length === 1 ? '' : 's' }}.
                You may continue — the picked dates will define the training schedule.
              </div>
            </div>
          }
        </div>

      </div>
    </div>
  `
})
export class MultiDatePickerComponent {
  selectedDates = input<string[]>([]);
  estimatedDays = input<number | null>(null);
  datesChange = output<string[]>();

  readonly weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  private readonly monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Default calendar view to March 2026 or the first selected date's month
  viewYear = signal<number>(2026);
  viewMonth = signal<number>(2); // 0-indexed (March 2026)

  sortedDates = computed<string[]>(() => {
    const raw = this.selectedDates() || [];
    const parsed = raw
      .map(str => ({ str, dt: parseDDMMYYYY(str) }))
      .filter((x): x is { str: string; dt: Date } => x.dt !== null)
      .sort((a, b) => a.dt.getTime() - b.dt.getTime());
    return Array.from(new Set(parsed.map(x => formatDDMMYYYY(x.dt))));
  });

  hasMismatchWarning = computed<boolean>(() => {
    const est = this.estimatedDays();
    const count = this.sortedDates().length;
    if (est === null || est === undefined || est <= 0 || count === 0) return false;
    return Number(est) !== count;
  });

  monthLabel = computed<string>(() => `${this.monthNames[this.viewMonth()]} ${this.viewYear()}`);

  calendarCells = computed<CalendarCell[]>(() => {
    const year = this.viewYear();
    const month = this.viewMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startWeekday = firstOfMonth.getDay();
    const todayStr = formatDDMMYYYY(new Date());
    const selectedList = this.sortedDates();

    const cells: CalendarCell[] = [];
    const gridStart = new Date(year, month, 1 - startWeekday);

    for (let i = 0; i < 42; i++) {
      const dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const formatted = formatDDMMYYYY(dt);
      const idx = selectedList.indexOf(formatted);
      cells.push({
        date: dt,
        formatted,
        dayNum: dt.getDate(),
        isCurrentMonth: dt.getMonth() === month && dt.getFullYear() === year,
        isToday: formatted === todayStr,
        isSelected: idx >= 0,
        orderIndex: idx >= 0 ? idx + 1 : 0
      });
    }
    return cells;
  });

  prevMonth(): void {
    const m = this.viewMonth();
    if (m === 0) {
      this.viewMonth.set(11);
      this.viewYear.update(y => y - 1);
    } else {
      this.viewMonth.set(m - 1);
    }
  }

  nextMonth(): void {
    const m = this.viewMonth();
    if (m === 11) {
      this.viewMonth.set(0);
      this.viewYear.update(y => y + 1);
    } else {
      this.viewMonth.set(m + 1);
    }
  }

  jumpToToday(): void {
    const now = new Date();
    this.viewYear.set(now.getFullYear());
    this.viewMonth.set(now.getMonth());
  }

  toggleDate(dateStr: string): void {
    const current = [...this.sortedDates()];
    const existsIdx = current.indexOf(dateStr);
    if (existsIdx >= 0) {
      current.splice(existsIdx, 1);
    } else {
      current.push(dateStr);
    }
    const sorted = current
      .map(s => ({ s, d: parseDDMMYYYY(s) }))
      .filter((x): x is { s: string; d: Date } => x.d !== null)
      .sort((a, b) => a.d.getTime() - b.d.getTime())
      .map(x => formatDDMMYYYY(x.d));
    this.datesChange.emit(sorted);
  }

  removeDate(dateStr: string): void {
    this.datesChange.emit(this.sortedDates().filter(d => d !== dateStr));
  }

  clearAll(): void {
    this.datesChange.emit([]);
  }

  formatDayName(dateStr: string): string {
    const dt = parseDDMMYYYY(dateStr);
    if (!dt) return '';
    return dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  }
}

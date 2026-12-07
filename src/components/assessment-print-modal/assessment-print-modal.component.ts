import { Component, ChangeDetectionStrategy, input, output, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomSwitchComponent } from '../custom-switch/custom-switch.component';

export interface PrintableQuestion {
  questionId: string;
  text: string;
  type: string;
  points: number;
  difficulty?: string;
  options?: Array<{ optionId: string; text: string; correct?: boolean }>;
  acceptedBlankAnswers?: string[];
}

@Component({
  selector: 'app-assessment-print-modal',
  imports: [CommonModule, CustomSwitchComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    @media print {
      .no-print {
        display: none !important;
      }
      .print-modal-backdrop {
        position: static !important;
        background: transparent !important;
        padding: 0 !important;
        display: block !important;
      }
      .print-modal-shell {
        max-height: none !important;
        overflow: visible !important;
        border: none !important;
        box-shadow: none !important;
        max-width: 100% !important;
        width: 100% !important;
        border-radius: 0 !important;
      }
      .print-paper-body {
        padding: 0 !important;
        overflow: visible !important;
      }
      .answer-key-page {
        page-break-before: always;
        break-before: page;
      }
    }
  `],
  template: `
    <div
      class="print-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in"
      (click)="close.emit()">
      <div
        class="print-modal-shell bg-white dark:bg-slate-900 rounded-3xl border border-base-200 dark:border-slate-800 max-w-4xl w-full shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
        (click)="$event.stopPropagation()">

        <!-- Modal Action Toolbar (Hidden when printing) -->
        <div class="no-print px-6 py-4 bg-base-100 dark:bg-slate-900 border-b border-base-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-2xl bg-tenant-50 dark:bg-tenant-950/40 text-tenant-600 dark:text-tenant-400 flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-xl">print</span>
            </div>
            <div class="min-w-0">
              <h3 class="text-sm font-bold text-text-primary truncate">Printable Question Paper Preview</h3>
              <p class="text-[11px] text-text-secondary">
                Outside-system paper assessment &bull; {{ questions().length }} question(s) &bull; {{ totalMarks() }} marks
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <label class="flex items-center gap-2 text-xs font-semibold text-text-primary bg-base-200/70 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-base-300 dark:border-slate-700 cursor-pointer">
              <span>Include Answer Key Sheet</span>
              <app-custom-switch
                [checked]="includeAnswerKey()"
                (checkedChange)="includeAnswerKey.set($event)"
                size="sm">
              </app-custom-switch>
            </label>

            <button
              type="button"
              (click)="triggerPrint()"
              class="px-4 py-2 rounded-xl bg-tenant-600 hover:bg-tenant-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5">
              <span class="material-symbols-outlined text-sm">print</span>
              <span>Print Paper</span>
            </button>

            <button
              type="button"
              (click)="close.emit()"
              class="p-2 rounded-xl text-text-tertiary hover:text-text-primary hover:bg-base-200 transition-colors cursor-pointer"
              title="Close Preview">
              <span class="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </div>

        <!-- Printable Paper Sheet Area -->
        <div class="print-paper-body flex-1 overflow-y-auto bg-slate-100 dark:bg-slate-950/60 p-4 sm:p-8 space-y-6">

          <!-- PAGE 1: CANDIDATE QUESTION PAPER -->
          <div class="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-3xl mx-auto space-y-6">
            <!-- Header -->
            <div class="border-b-2 border-slate-900 pb-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div class="flex items-start gap-3.5">
                <div class="w-11 h-11 rounded-xl bg-slate-900 text-white font-extrabold text-sm flex items-center justify-center shrink-0 tracking-tight">
                  {{ getOrgMonogram() }}
                </div>
                <div class="space-y-1">
                  <div class="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                    {{ organizationName() }}
                  </div>
                  <h1 class="text-xl font-extrabold text-slate-900 leading-tight">
                    {{ assessmentTitle() || 'Untitled Paper Assessment' }}
                  </h1>
                  @if (assessmentCode()) {
                    <div class="text-xs font-mono text-slate-500">Paper Code: {{ assessmentCode() }}</div>
                  }
                </div>
              </div>

              <div class="shrink-0 grid grid-cols-2 gap-x-5 gap-y-1 text-xs border border-slate-300 rounded-xl px-4 py-2.5 bg-slate-50">
                <span class="text-slate-500 font-semibold">Total Marks:</span>
                <strong class="text-slate-900 text-right">{{ totalMarks() }}</strong>
                <span class="text-slate-500 font-semibold">Duration:</span>
                <strong class="text-slate-900 text-right">{{ timeLimitMinutes() ? timeLimitMinutes() + ' mins' : 'Untimed' }}</strong>
                @if (passMarkPercent() !== null && passMarkPercent() !== undefined) {
                  <span class="text-slate-500 font-semibold">Pass Mark:</span>
                  <strong class="text-slate-900 text-right">{{ passMarkPercent() }}%</strong>
                }
              </div>
            </div>

            <!-- Candidate Identification Strip -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl border border-slate-300 bg-slate-50/70 text-xs">
              <div class="space-y-1.5">
                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Candidate Full Name</span>
                <div class="border-b border-dashed border-slate-400 h-5"></div>
              </div>
              <div class="space-y-1.5">
                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Staff / Trainee ID</span>
                <div class="border-b border-dashed border-slate-400 h-5"></div>
              </div>
              <div class="space-y-1.5">
                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Date &amp; Obtained Marks</span>
                <div class="flex items-center justify-between gap-2">
                  <div class="border-b border-dashed border-slate-400 h-5 flex-1"></div>
                  <span class="text-[11px] font-bold text-slate-600 shrink-0">/ {{ totalMarks() }}</span>
                </div>
              </div>
            </div>

            <!-- Instructions -->
            @if (instructions()) {
              <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong class="text-slate-900 uppercase tracking-wider text-[10px] block mb-1">Instructions to Candidates</strong>
                {{ instructions() }}
              </div>
            }

            <!-- Numbered Questions -->
            <div class="space-y-6 pt-1">
              @for (q of questions(); track q.questionId; let idx = $index) {
                <div class="space-y-2.5 pb-5 border-b border-slate-200 last:border-b-0">
                  <div class="flex items-start justify-between gap-4">
                    <div class="flex items-start gap-2.5 text-sm font-semibold text-slate-900 leading-relaxed">
                      <span class="font-extrabold shrink-0">Q{{ idx + 1 }}.</span>
                      <span>{{ q.text || 'Untitled question prompt' }}</span>
                    </div>
                    <span class="shrink-0 text-xs font-bold text-slate-600 whitespace-nowrap">
                      [{{ q.points }} {{ q.points === 1 ? 'mark' : 'marks' }}]
                    </span>
                  </div>

                  <!-- Options for Single Choice (circle) / Multiple Choice (square checkbox) -->
                  @if (q.options && q.options.length > 0) {
                    <div class="pl-7 space-y-2 pt-1">
                      @if (isMultiSelect(q.type)) {
                        <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Multiple choice &mdash; tick all that apply
                        </div>
                      } @else {
                        <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Single choice &mdash; circle one option
                        </div>
                      }
                      @for (opt of q.options; track opt.optionId; let oIdx = $index) {
                        <div class="flex items-start gap-2.5 text-xs text-slate-800">
                          <span
                            class="w-4 h-4 border border-slate-500 inline-flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5"
                            [class.rounded-sm]="isMultiSelect(q.type)"
                            [class.rounded-full]="!isMultiSelect(q.type)">
                            {{ getOptionLetter(oIdx) }}
                          </span>
                          <span class="leading-relaxed">{{ opt.text }}</span>
                        </div>
                      }
                    </div>
                  } @else if (isShortBlank(q.type)) {
                    <div class="pl-7 pt-2">
                      <div class="flex items-end gap-2 text-xs text-slate-500">
                        <span class="font-semibold shrink-0">Answer:</span>
                        <div class="border-b border-slate-400 flex-1 h-5"></div>
                      </div>
                    </div>
                  } @else {
                    <!-- Open / Subjective writing lines -->
                    <div class="pl-7 space-y-4 pt-2">
                      <div class="border-b border-slate-300 h-5"></div>
                      <div class="border-b border-slate-300 h-5"></div>
                      <div class="border-b border-slate-300 h-5"></div>
                      <div class="border-b border-slate-300 h-5"></div>
                    </div>
                  }
                </div>
              } @empty {
                <div class="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-300 rounded-2xl">
                  Add at least one question in the Question Studio to populate the printable question paper.
                </div>
              }
            </div>

            <!-- Paper Footer -->
            <div class="pt-4 border-t border-slate-300 flex items-center justify-between text-[10px] text-slate-500">
              <span>End of Question Paper &bull; Submit to facilitator for manual marking</span>
              <span>{{ organizationName() }}</span>
            </div>
          </div>

          <!-- PAGE 2 (OPTIONAL): SEPARATE INSTRUCTOR ANSWER KEY SHEET -->
          @if (includeAnswerKey() && questions().length > 0) {
            <div class="answer-key-page bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-3xl mx-auto space-y-5">
              <div class="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
                <div>
                  <span class="inline-block px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider mb-1">
                    Facilitator Copy &mdash; Do Not Distribute
                  </span>
                  <h2 class="text-lg font-extrabold text-slate-900">
                    Answer Key &amp; Marking Guide: {{ assessmentTitle() || 'Untitled Paper Assessment' }}
                  </h2>
                </div>
                <div class="text-xs font-bold text-slate-700 shrink-0">
                  Total: {{ totalMarks() }} marks
                </div>
              </div>

              <div class="space-y-3 text-xs">
                @for (q of questions(); track q.questionId; let idx = $index) {
                  <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <strong class="text-slate-900">Q{{ idx + 1 }}. {{ q.text || 'Untitled question' }}</strong>
                      <span class="font-bold text-slate-600 shrink-0">{{ q.points }} pts</span>
                    </div>
                    <div class="text-slate-700">
                      <span class="font-bold text-emerald-700">Expected Answer:</span>
                      <span class="ml-1.5">{{ getAnswerKeySummary(q) }}</span>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

        </div>
      </div>
    </div>
  `
})
export class AssessmentPrintModalComponent {
  assessmentTitle = input<string>('');
  assessmentCode = input<string>('');
  organizationName = input<string>('Organization');
  instructions = input<string>('');
  timeLimitMinutes = input<number | null | undefined>(null);
  passMarkPercent = input<number | null | undefined>(null);
  questions = input<PrintableQuestion[]>([]);
  defaultIncludeAnswerKey = input<boolean>(false);

  close = output<void>();

  includeAnswerKey = signal<boolean>(false);

  totalMarks = computed(() => {
    return this.questions().reduce((acc, q) => acc + (Number(q.points) || 0), 0);
  });

  ngOnInit() {
    this.includeAnswerKey.set(this.defaultIncludeAnswerKey());
  }

  getOrgMonogram(): string {
    const words = (this.organizationName() || 'ORG').trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return (words[0] || 'ORG').slice(0, 3).toUpperCase();
  }

  getOptionLetter(index: number): string {
    return String.fromCharCode(65 + index);
  }

  isMultiSelect(type: string): boolean {
    return type === 'multiSelect' || type === 'Multiple choice';
  }

  isShortBlank(type: string): boolean {
    return type === 'fillBlank' || type === 'shortText' || type === 'Fill in the blank';
  }

  getAnswerKeySummary(q: PrintableQuestion): string {
    if (q.options && q.options.length > 0) {
      const correct = q.options
        .map((opt, idx) => (opt.correct ? `${this.getOptionLetter(idx)}) ${opt.text}` : null))
        .filter((x): x is string => x !== null);
      return correct.length > 0 ? correct.join(' | ') : 'Instructor manual review';
    }
    if (q.acceptedBlankAnswers && q.acceptedBlankAnswers.length > 0) {
      return q.acceptedBlankAnswers.join(', ');
    }
    return 'Open-ended / subjective response — mark per facilitator rubric.';
  }

  triggerPrint() {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }
}

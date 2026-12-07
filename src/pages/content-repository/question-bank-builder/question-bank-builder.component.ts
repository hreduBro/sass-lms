import { Component, ChangeDetectionStrategy, input, output, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  QuestionBankConfig,
  QuestionBankOption,
  QuestionBankQuestion,
  QuestionBankQuestionType,
  V3AssessmentDifficulty
} from '../../../models/content-repository.model';
import { CustomSelectComponent, SelectOption } from '../../../components/custom-select/custom-select.component';

export interface BulkValidationRow {
  rowNumber: number;
  rawText: string;
  questionType: string;
  options: string[];
  correctAnswerRaw: string;
  acceptedAnswersRaw: string;
  marksRaw: string;
  difficultyRaw: string;
  status: 'ready' | 'error' | 'duplicate';
  reasons: string[];
  parsedQuestion?: QuestionBankQuestion;
}

export interface QuestionBankBuilderState {
  questions: QuestionBankQuestion[];
  sourceMode: 'single' | 'bulk' | 'mixed';
  hasUnresolvedBulkErrors: boolean;
  unresolvedErrorCount: number;
}

@Component({
  selector: 'app-question-bank-builder',
  imports: [CommonModule, CustomSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bg-white dark:bg-base-100 rounded-3xl border border-slate-200/80 dark:border-base-300 shadow-xs overflow-hidden">

      <!-- Header & Tabs -->
      <div class="px-6 py-5 bg-slate-50/70 dark:bg-slate-900/40 border-b border-slate-200/80 dark:border-base-300 flex flex-col gap-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-2xl bg-tenant-50 dark:bg-tenant-950/40 border border-tenant-200/60 dark:border-tenant-800 text-tenant-600 dark:text-tenant-400 flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-xl">library_books</span>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h3 class="text-base font-bold text-text-primary tracking-tight">Question Bank Studio</h3>
                <span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-tenant-100 text-tenant-700 dark:bg-tenant-900/60 dark:text-tenant-300 tabular-nums">
                  {{ questions().length }} {{ questions().length === 1 ? 'question' : 'questions' }}
                </span>
              </div>
              <p class="text-xs text-text-secondary mt-0.5">
                Build reusable questions one by one or import a validated CSV batch.
              </p>
            </div>
          </div>

          <!-- Low question count warning pill -->
          @if (questions().length > 0 && questions().length < 5) {
            <div class="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-medium flex items-center gap-1.5">
              <span class="material-symbols-outlined text-sm text-amber-600">warning</span>
              <span>Recommendation: add at least 5 questions for stronger randomization pools.</span>
            </div>
          }
        </div>

        <!-- Two Entry Mode Tabs: Single Add vs Bulk Upload -->
        <div class="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 -mb-5">
          <button
            type="button"
            (click)="activeTab.set('single')"
            class="relative px-4 pb-3.5 pt-2 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
            [class]="activeTab() === 'single' ? 'text-tenant-600 dark:text-tenant-400' : 'text-text-secondary hover:text-text-primary'">
            <span class="material-symbols-outlined text-base">add_box</span>
            <span>Single Add</span>
            @if (activeTab() === 'single') {
              <span class="absolute bottom-0 left-2 right-2 h-0.5 rounded-t-full bg-tenant-500"></span>
            }
          </button>

          <button
            type="button"
            (click)="activeTab.set('bulk')"
            class="relative px-4 pb-3.5 pt-2 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
            [class]="activeTab() === 'bulk' ? 'text-tenant-600 dark:text-tenant-400' : 'text-text-secondary hover:text-text-primary'">
            <span class="material-symbols-outlined text-base">upload_file</span>
            <span>Bulk Upload (CSV)</span>
            @if (bulkSummary().errors > 0) {
              <span class="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold tabular-nums">
                {{ bulkSummary().errors }} err
              </span>
            }
            @if (activeTab() === 'bulk') {
              <span class="absolute bottom-0 left-2 right-2 h-0.5 rounded-t-full bg-tenant-500"></span>
            }
          </button>
        </div>
      </div>

      <div class="p-6 sm:p-8 space-y-6">

        <!-- =================================================================== -->
        <!-- TAB 1: SINGLE ADD                                                   -->
        <!-- =================================================================== -->
        @if (activeTab() === 'single') {
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">

            <!-- Left Form: Compose / Edit Single Question -->
            <div class="lg:col-span-7 bg-base-50/70 dark:bg-slate-900/40 rounded-3xl border border-base-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div class="flex items-center justify-between border-b border-base-200 dark:border-slate-800 pb-3">
                <div class="flex items-center gap-2">
                  <span class="material-symbols-outlined text-tenant-600 text-lg">
                    {{ editingQuestionId() ? 'edit_note' : 'post_add' }}
                  </span>
                  <h4 class="text-sm font-bold text-text-primary">
                    {{ editingQuestionId() ? 'Edit Question' : 'Add a Question' }}
                  </h4>
                </div>
                @if (editingQuestionId()) {
                  <button
                    type="button"
                    (click)="resetSingleForm()"
                    class="text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
                    Cancel Edit
                  </button>
                }
              </div>

              <!-- Question Type, Marks, Difficulty Row -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="space-y-1">
                  <label class="block text-xs font-bold text-text-primary">
                    Question Type <span class="text-rose-500">*</span>
                  </label>
                  <app-custom-select
                    [options]="questionTypeOptions"
                    [value]="draftType()"
                    (valueChange)="onDraftTypeChange($event)"
                    [clearable]="false"
                    [searchable]="false"
                    size="sm"
                    placeholder="Select type">
                  </app-custom-select>
                </div>

                <div class="space-y-1">
                  <label class="block text-xs font-bold text-text-primary">
                    Difficulty <span class="text-rose-500">*</span>
                  </label>
                  <app-custom-select
                    [options]="difficultyOptions"
                    [value]="draftDifficulty()"
                    (valueChange)="draftDifficulty.set($event)"
                    [clearable]="false"
                    [searchable]="false"
                    size="sm"
                    placeholder="Difficulty">
                  </app-custom-select>
                </div>

                <div class="space-y-1">
                  <label class="block text-xs font-bold text-text-primary">
                    Default Marks <span class="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    [value]="draftMarks()"
                    (input)="onDraftMarksInput($event)"
                    class="w-full px-3 py-2 rounded-xl border border-base-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-text-primary focus:ring-2 focus:ring-tenant-500 focus:outline-none" />
                </div>
              </div>

              <!-- Question Text -->
              <div class="space-y-1.5">
                <label class="block text-xs font-bold text-text-primary">
                  Question Text <span class="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  [value]="draftText()"
                  (input)="draftText.set($any($event.target).value); singleError.set(null)"
                  placeholder="Enter a clear, unambiguous question prompt..."
                  class="w-full px-4 py-3 rounded-2xl border border-base-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-text-primary focus:ring-2 focus:ring-tenant-500 focus:outline-none"></textarea>
              </div>

              <!-- Options & Correct Answer(s) (CR-09/CR-10: Single choice = radios, Multiple choice = checkboxes) -->
              @if (draftType() === 'Single choice' || draftType() === 'Multiple choice') {
                <div class="space-y-2.5 pt-2 border-t border-base-200 dark:border-slate-800">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label class="text-xs font-bold text-text-primary">
                        {{ draftType() === 'Single choice' ? 'Options & Correct Answer (Radio — Exactly 1)' : 'Options & Correct Answers (Checkboxes — 1 or More)' }}
                        <span class="text-rose-500">*</span>
                      </label>
                      <p class="text-[11px] text-text-secondary mt-0.5">
                        {{ draftType() === 'Single choice'
                          ? 'Select the radio button next to the single correct option.'
                          : 'Check one or more boxes for every correct option.' }}
                      </p>
                    </div>
                    @if (draftOptions().length < 6) {
                      <button
                        type="button"
                        (click)="addDraftOption()"
                        class="text-xs font-bold text-tenant-600 hover:text-tenant-700 flex items-center gap-1 cursor-pointer">
                        <span class="material-symbols-outlined text-xs">add</span>
                        <span>Add Option</span>
                      </button>
                    }
                  </div>

                  <div class="space-y-2">
                    @for (opt of draftOptions(); track opt.id; let idx = $index) {
                      <div
                        class="flex items-center gap-2.5 p-2 rounded-xl border transition-colors"
                        [class]="opt.isCorrect ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800' : 'bg-white dark:bg-slate-900 border-base-200 dark:border-slate-800'">
                        <input
                          [type]="draftType() === 'Single choice' ? 'radio' : 'checkbox'"
                          name="qbSingleCorrectOpt"
                          [checked]="opt.isCorrect"
                          (change)="toggleDraftOptionCorrect(idx)"
                          class="ml-1.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          [title]="draftType() === 'Single choice' ? 'Mark as the single correct answer' : 'Toggle as a correct answer'" />
                        <span class="text-[11px] font-bold text-text-tertiary w-4 shrink-0">{{ getOptionLetter(idx) }}.</span>
                        <input
                          type="text"
                          [value]="opt.text"
                          (input)="updateDraftOptionText(idx, $any($event.target).value)"
                          [placeholder]="'Option ' + getOptionLetter(idx)"
                          class="flex-1 px-3 py-1.5 rounded-lg border border-base-300 dark:border-slate-700 bg-base-50 dark:bg-slate-800 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-tenant-500" />
                        @if (draftOptions().length > 2) {
                          <button
                            type="button"
                            (click)="removeDraftOption(idx)"
                            class="p-1 text-text-tertiary hover:text-rose-600 cursor-pointer"
                            title="Remove option">
                            <span class="material-symbols-outlined text-sm">close</span>
                          </button>
                        }
                      </div>
                    }
                  </div>
                </div>
              } @else {
                <!-- Fill in the blank: Repeatable Accepted Answers List (CR-09 / CR-10) -->
                <div class="space-y-2.5 pt-2 border-t border-base-200 dark:border-slate-800">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label class="text-xs font-bold text-text-primary">
                        Accepted Answers <span class="text-rose-500">*</span>
                      </label>
                      <p class="text-[11px] text-text-secondary mt-0.5">
                        Supply one or more acceptable text responses (matched <strong>case-insensitively &amp; trimmed</strong>).
                      </p>
                    </div>
                    <button
                      type="button"
                      (click)="addDraftAcceptedAnswer()"
                      class="text-xs font-bold text-tenant-600 hover:text-tenant-700 flex items-center gap-1 cursor-pointer">
                      <span class="material-symbols-outlined text-xs">add</span>
                      <span>Add Accepted Answer</span>
                    </button>
                  </div>

                  <div class="space-y-2">
                    @for (ans of draftAcceptedAnswers(); track $index; let aIdx = $index) {
                      <div class="flex items-center gap-2">
                        <span class="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {{ aIdx + 1 }}
                        </span>
                        <input
                          type="text"
                          [value]="ans"
                          (input)="updateDraftAcceptedAnswer(aIdx, $any($event.target).value)"
                          placeholder="Type an accepted response (e.g. dual custody)..."
                          class="flex-1 px-3.5 py-2 rounded-xl border border-base-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-tenant-500" />
                        <button
                          type="button"
                          [disabled]="draftAcceptedAnswers().length <= 1"
                          (click)="removeDraftAcceptedAnswer(aIdx)"
                          class="p-1 text-text-tertiary hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          title="Remove accepted answer">
                          <span class="material-symbols-outlined text-sm">close</span>
                        </button>
                      </div>
                    }
                  </div>
                </div>
              }

              @if (singleError()) {
                <div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
                  <span class="material-symbols-outlined text-sm shrink-0">error</span>
                  <span>{{ singleError() }}</span>
                </div>
              }

              <div class="pt-2 flex items-center justify-between gap-2">
                <span class="text-[11px] text-text-tertiary">
                  Marks are default values and can be overridden per assessment.
                </span>
                <button
                  type="button"
                  (click)="saveSingleQuestion()"
                  class="px-5 py-2.5 rounded-xl bg-tenant-600 hover:bg-tenant-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0">
                  <span class="material-symbols-outlined text-sm">{{ editingQuestionId() ? 'save' : 'add_circle' }}</span>
                  <span>{{ editingQuestionId() ? 'Update Question' : 'Add to Question Bank' }}</span>
                </button>
              </div>
            </div>

            <!-- Right Panel: Current Question Bank List -->
            <div class="lg:col-span-5 flex flex-col gap-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Bank Questions ({{ questions().length }})
                </span>
                <div class="relative w-44">
                  <span class="material-symbols-outlined text-sm text-text-tertiary absolute left-2.5 top-1/2 -translate-y-1/2">search</span>
                  <input
                    type="text"
                    [value]="bankSearch()"
                    (input)="bankSearch.set($any($event.target).value)"
                    placeholder="Filter questions..."
                    class="w-full pl-8 pr-3 py-1.5 rounded-xl border border-base-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-text-primary focus:outline-none" />
                </div>
              </div>

              <div class="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                @for (q of filteredQuestions(); track q.id; let idx = $index) {
                  <div
                    class="p-3.5 rounded-2xl border transition-all space-y-2"
                    [class]="editingQuestionId() === q.id ? 'border-tenant-500 bg-tenant-50/40 dark:bg-tenant-950/20' : 'border-base-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'">
                    <div class="flex items-start justify-between gap-2">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="w-5 h-5 rounded-full bg-base-200 dark:bg-slate-800 text-[10px] font-bold text-text-primary flex items-center justify-center">
                          {{ idx + 1 }}
                        </span>
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-bold bg-tenant-50 dark:bg-tenant-950/40 text-tenant-700 dark:text-tenant-300">
                          {{ q.type }}
                        </span>
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-base-200 dark:bg-slate-800 text-text-secondary">
                          {{ q.difficulty }} &bull; {{ q.marks }} pts
                        </span>
                      </div>
                      <div class="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          [disabled]="idx === 0 || bankSearch().trim().length > 0"
                          (click)="moveBankQuestion(idx, idx - 1)"
                          class="p-1 text-text-tertiary hover:text-text-primary disabled:opacity-30 cursor-pointer"
                          title="Move up">
                          <span class="material-symbols-outlined text-sm">arrow_upward</span>
                        </button>
                        <button
                          type="button"
                          [disabled]="idx === filteredQuestions().length - 1 || bankSearch().trim().length > 0"
                          (click)="moveBankQuestion(idx, idx + 1)"
                          class="p-1 text-text-tertiary hover:text-text-primary disabled:opacity-30 cursor-pointer"
                          title="Move down">
                          <span class="material-symbols-outlined text-sm">arrow_downward</span>
                        </button>
                        <button
                          type="button"
                          (click)="editBankQuestion(q)"
                          class="p-1 text-text-tertiary hover:text-tenant-600 cursor-pointer"
                          title="Edit question">
                          <span class="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button
                          type="button"
                          (click)="deleteBankQuestion(q.id)"
                          class="p-1 text-text-tertiary hover:text-rose-600 cursor-pointer"
                          title="Delete question">
                          <span class="material-symbols-outlined text-sm">delete</span>
                        </button>
                      </div>
                    </div>

                    <p class="text-xs text-text-primary font-medium leading-relaxed line-clamp-2">
                      {{ q.text }}
                    </p>

                    <div class="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold truncate">
                      {{ q.type === 'Fill in the blank' ? 'Accepted: ' : 'Correct: ' }}{{ getAnswerSummary(q) }}
                    </div>
                  </div>
                } @empty {
                  <div class="p-8 text-center rounded-3xl border-2 border-dashed border-base-300 dark:border-slate-800 text-xs text-text-tertiary space-y-2">
                    <span class="material-symbols-outlined text-3xl">quiz</span>
                    <p class="font-medium">No questions in this bank yet.</p>
                    <p class="text-[11px]">Use the form on the left or switch to Bulk Upload (CSV).</p>
                  </div>
                }
              </div>
            </div>

          </div>
        }

        <!-- =================================================================== -->
        <!-- TAB 2: BULK UPLOAD (CSV WITH ROW-BY-ROW VALIDATION & ERROR EXPORT)  -->
        <!-- =================================================================== -->
        @if (activeTab() === 'bulk') {
          <div class="space-y-5">

            <!-- Template Download + Upload Dropzone -->
            <div class="p-5 rounded-2xl bg-base-50 dark:bg-slate-900/40 border border-base-200 dark:border-slate-800 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-base-200 dark:border-slate-800">
                <div>
                  <h4 class="text-sm font-bold text-text-primary">Bulk CSV Question Upload</h4>
                  <p class="text-xs text-text-secondary mt-0.5">
                    Covers all three question types (<strong>Single choice</strong>, <strong>Multiple choice</strong>, and <strong>Fill in the blank</strong>) with unused columns left blank per row. All-or-nothing import: every error row must be resolved before committing.
                  </p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    (click)="downloadCsvTemplate()"
                    class="px-3.5 py-2 rounded-xl border border-base-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-base-100 text-xs font-bold text-text-primary flex items-center gap-1.5 cursor-pointer">
                    <span class="material-symbols-outlined text-sm text-tenant-600">download</span>
                    <span>Download CSV Template</span>
                  </button>
                  <button
                    type="button"
                    (click)="loadSampleCsvWithErrors()"
                    class="px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer">
                    <span class="material-symbols-outlined text-sm">science</span>
                    <span>Test Demo CSV (with Errors)</span>
                  </button>
                  <button
                    type="button"
                    (click)="loadCleanSampleCsv()"
                    class="px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 cursor-pointer">
                    <span class="material-symbols-outlined text-sm">verified</span>
                    <span>Test Clean CSV</span>
                  </button>
                </div>
              </div>

              <!-- Dropzone -->
              <div
                (dragover)="onCsvDragOver($event)"
                (dragleave)="onCsvDragLeave($event)"
                (drop)="onCsvDrop($event)"
                [class.border-tenant-500]="isDraggingCsv()"
                [class.bg-tenant-50/20]="isDraggingCsv()"
                class="border-2 border-dashed border-tenant-300 dark:border-slate-700 rounded-2xl p-6 text-center bg-white dark:bg-slate-900/60 space-y-2 transition-all">
                <span class="material-symbols-outlined text-4xl text-tenant-600 dark:text-tenant-400">table_view</span>
                <p class="text-xs font-medium text-text-primary">
                  Drag and drop your filled CSV file here, or
                  <button
                    type="button"
                    (click)="csvFileInput.click()"
                    class="text-tenant-600 dark:text-tenant-400 underline font-bold hover:text-tenant-700 cursor-pointer ml-1">
                    Browse CSV file
                  </button>
                  <input
                    #csvFileInput
                    type="file"
                    accept=".csv,text/csv"
                    (change)="onCsvFileSelected($event)"
                    class="hidden" />
                </p>
                <p class="text-[11px] text-text-secondary">
                  Columns: Question Text, Question Type, Option A, Option B, Option C, Option D, Correct Answer (e.g. A or A;C), Accepted Answers (semicolon-separated for Fill in the blank), Marks, Difficulty
                </p>
              </div>
            </div>

            <!-- Row-by-Row Validation Preview -->
            @if (bulkRows().length > 0) {
              <div class="space-y-4">
                <!-- Summary Strip -->
                <div class="p-4 rounded-2xl bg-base-100 dark:bg-slate-900 border border-base-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div class="flex flex-wrap items-center gap-2.5 text-xs">
                    <span class="font-bold text-text-primary">{{ uploadedCsvName() }}</span>
                    <span class="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800">
                      {{ bulkSummary().ready }} Ready to Import
                    </span>
                    <span
                      class="px-2.5 py-1 rounded-lg font-bold border"
                      [class]="bulkSummary().errors > 0 ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800' : 'bg-base-200 text-text-secondary border-base-300'">
                      {{ bulkSummary().errors }} Rows with Errors
                    </span>
                    @if (bulkSummary().duplicates > 0) {
                      <span class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-bold border border-amber-200 dark:border-amber-800">
                        {{ bulkSummary().duplicates }} Duplicates Skipped
                      </span>
                    }
                  </div>

                  <div class="flex flex-wrap items-center gap-2">
                    @if (bulkSummary().errors > 0) {
                      <button
                        type="button"
                        (click)="downloadErrorRowsCsv()"
                        class="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-100 flex items-center gap-1.5 cursor-pointer">
                        <span class="material-symbols-outlined text-sm">download</span>
                        <span>Download Error Rows (.csv)</span>
                      </button>
                    }

                    <button
                      type="button"
                      (click)="discardBulkUpload()"
                      class="px-3.5 py-2 rounded-xl border border-base-300 dark:border-slate-700 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer">
                      Clear Upload
                    </button>

                    <button
                      type="button"
                      [disabled]="bulkSummary().errors > 0 || bulkSummary().ready === 0"
                      (click)="commitBulkUpload()"
                      class="px-4 py-2 rounded-xl bg-tenant-600 hover:bg-tenant-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer">
                      <span class="material-symbols-outlined text-sm">check_circle</span>
                      <span>Commit {{ bulkSummary().ready }} Question(s)</span>
                    </button>
                  </div>
                </div>

                @if (bulkSummary().errors > 0) {
                  <div class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
                    <span class="material-symbols-outlined text-rose-600 text-base shrink-0 mt-0.5">block</span>
                    <div>
                      <strong>Import Blocked (All-or-Nothing Policy):</strong> {{ bulkSummary().errors }} row(s) have validation errors. Download the error rows CSV, correct them, and re-upload a clean file—or clear this staged upload before saving the Question Bank.
                    </div>
                  </div>
                }

                <!-- Preview Table -->
                <div class="rounded-2xl border border-base-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
                  <div class="overflow-x-auto max-h-80 overflow-y-auto">
                    <table class="w-full text-xs text-left">
                      <thead class="bg-base-100 dark:bg-slate-800/80 text-text-secondary border-b border-base-200 dark:border-slate-800 sticky top-0">
                        <tr>
                          <th class="py-2.5 px-3 font-bold uppercase tracking-wider text-[10px]">Row</th>
                          <th class="py-2.5 px-3 font-bold uppercase tracking-wider text-[10px]">Status</th>
                          <th class="py-2.5 px-3 font-bold uppercase tracking-wider text-[10px]">Question Text</th>
                          <th class="py-2.5 px-3 font-bold uppercase tracking-wider text-[10px]">Type &amp; Options</th>
                          <th class="py-2.5 px-3 font-bold uppercase tracking-wider text-[10px]">Correct / Notes</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-base-200 dark:divide-slate-800">
                        @for (row of bulkRows(); track row.rowNumber) {
                          <tr [class]="row.status === 'error' ? 'bg-rose-50/40 dark:bg-rose-950/15' : row.status === 'duplicate' ? 'bg-amber-50/40 dark:bg-amber-950/10' : ''">
                            <td class="py-2.5 px-3 font-mono font-bold text-text-secondary">#{{ row.rowNumber }}</td>
                            <td class="py-2.5 px-3">
                              @if (row.status === 'ready') {
                                <span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 font-bold text-[10px]">Ready</span>
                              } @else if (row.status === 'duplicate') {
                                <span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 font-bold text-[10px]">Duplicate</span>
                              } @else {
                                <span class="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 font-bold text-[10px]">Error</span>
                              }
                            </td>
                            <td class="py-2.5 px-3 text-text-primary max-w-xs">
                              <span class="line-clamp-2 font-medium">{{ row.rawText || '(Missing question text)' }}</span>
                            </td>
                            <td class="py-2.5 px-3 text-text-secondary">
                              <span class="font-semibold text-text-primary block">{{ row.questionType || '—' }}</span>
                              <span class="text-[10px]">{{ row.options.length }} option(s) &bull; {{ row.marksRaw || '1' }} pts</span>
                            </td>
                            <td class="py-2.5 px-3">
                              @if (row.reasons.length > 0) {
                                <ul class="text-[11px] space-y-0.5" [class]="row.status === 'error' ? 'text-rose-700 dark:text-rose-300 font-semibold' : 'text-amber-800 dark:text-amber-300'">
                                  @for (r of row.reasons; track r) {
                                    <li>&bull; {{ r }}</li>
                                  }
                                </ul>
                              } @else {
                                <span class="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                                  Answer: {{ row.correctAnswerRaw }}
                                </span>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            }

            @if (bulkImportNotice()) {
              <div class="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2">
                <span class="material-symbols-outlined text-base text-emerald-600">check_circle</span>
                <span>{{ bulkImportNotice() }}</span>
              </div>
            }

          </div>
        }

      </div>
    </div>
  `
})
export class QuestionBankBuilderComponent implements OnInit {
  initialConfig = input<QuestionBankConfig | null | undefined>(null);
  stateChange = output<QuestionBankBuilderState>();

  activeTab = signal<'single' | 'bulk'>('single');
  questions = signal<QuestionBankQuestion[]>([]);
  sourceMode = signal<'single' | 'bulk' | 'mixed'>('single');

  // Single Add Form signals (CR-10 using CR-09's exact three types)
  editingQuestionId = signal<string | null>(null);
  draftText = signal<string>('');
  draftType = signal<QuestionBankQuestionType>('Single choice');
  draftDifficulty = signal<V3AssessmentDifficulty>('Beginner');
  draftMarks = signal<number>(1);
  draftAcceptedAnswers = signal<string[]>(['']);
  draftOptions = signal<QuestionBankOption[]>([
    { id: 'opt-1', text: '', isCorrect: true },
    { id: 'opt-2', text: '', isCorrect: false },
    { id: 'opt-3', text: '', isCorrect: false },
    { id: 'opt-4', text: '', isCorrect: false }
  ]);
  singleError = signal<string | null>(null);
  bankSearch = signal<string>('');

  // Bulk Upload signals
  isDraggingCsv = signal<boolean>(false);
  uploadedCsvName = signal<string>('');
  bulkRows = signal<BulkValidationRow[]>([]);
  bulkImportNotice = signal<string | null>(null);

  questionTypeOptions: SelectOption[] = [
    { value: 'Single choice', label: 'Single choice (Radio — 1 correct)' },
    { value: 'Multiple choice', label: 'Multiple choice (Checkboxes — 1+ correct)' },
    { value: 'Fill in the blank', label: 'Fill in the blank (Accepted answers)' }
  ];

  difficultyOptions: SelectOption[] = [
    { value: 'Beginner', label: 'Beginner' },
    { value: 'Advanced', label: 'Advanced' },
    { value: 'Expert', label: 'Expert' }
  ];

  filteredQuestions = computed(() => {
    const q = this.bankSearch().trim().toLowerCase();
    if (!q) return this.questions();
    return this.questions().filter(
      item => item.text.toLowerCase().includes(q) || item.type.toLowerCase().includes(q)
    );
  });

  bulkSummary = computed(() => {
    const rows = this.bulkRows();
    return {
      total: rows.length,
      ready: rows.filter(r => r.status === 'ready').length,
      errors: rows.filter(r => r.status === 'error').length,
      duplicates: rows.filter(r => r.status === 'duplicate').length
    };
  });

  ngOnInit() {
    const cfg = this.initialConfig();
    if (cfg && Array.isArray(cfg.questions) && cfg.questions.length > 0) {
      this.questions.set(
        cfg.questions.map(q => ({
          ...q,
          options: q.options ? q.options.map(o => ({ ...o })) : [],
          acceptedAnswers: q.acceptedAnswers ? [...q.acceptedAnswers] : undefined
        }))
      );
      if (cfg.sourceMode) {
        this.sourceMode.set(cfg.sourceMode);
      }
    }
    this.emitState();
  }

  private emitState() {
    const errCount = this.bulkSummary().errors;
    this.stateChange.emit({
      questions: this.questions(),
      sourceMode: this.sourceMode(),
      hasUnresolvedBulkErrors: errCount > 0,
      unresolvedErrorCount: errCount
    });
  }

  getOptionLetter(idx: number): string {
    return String.fromCharCode(65 + idx);
  }

  getAnswerSummary(q: QuestionBankQuestion): string {
    if (q.type === 'Fill in the blank') {
      const accepted = q.acceptedAnswers && q.acceptedAnswers.length > 0
        ? q.acceptedAnswers
        : (q.correctAnswerText ? [q.correctAnswerText] : []);
      return accepted.length > 0 ? accepted.join(' / ') : 'Not set';
    }
    const correct = (q.options || []).filter(o => o.isCorrect).map(o => o.text);
    return correct.length > 0 ? correct.join(' | ') : 'Not marked';
  }

  onDraftTypeChange(val: string) {
    const type = val as QuestionBankQuestionType;
    this.draftType.set(type);
    this.singleError.set(null);

    if (type === 'Single choice') {
      const current = this.draftOptions();
      if (current.length < 2) {
        this.draftOptions.set([
          { id: `opt-${Date.now()}-1`, text: '', isCorrect: true },
          { id: `opt-${Date.now()}-2`, text: '', isCorrect: false },
          { id: `opt-${Date.now()}-3`, text: '', isCorrect: false },
          { id: `opt-${Date.now()}-4`, text: '', isCorrect: false }
        ]);
      } else {
        const firstCorrectIdx = current.findIndex(o => o.isCorrect);
        this.draftOptions.set(
          current.map((o, i) => ({ ...o, isCorrect: i === (firstCorrectIdx >= 0 ? firstCorrectIdx : 0) }))
        );
      }
    } else if (type === 'Multiple choice') {
      if (this.draftOptions().length < 2) {
        this.draftOptions.set([
          { id: `opt-${Date.now()}-1`, text: '', isCorrect: true },
          { id: `opt-${Date.now()}-2`, text: '', isCorrect: false },
          { id: `opt-${Date.now()}-3`, text: '', isCorrect: false },
          { id: `opt-${Date.now()}-4`, text: '', isCorrect: false }
        ]);
      }
    } else if (type === 'Fill in the blank') {
      if (this.draftAcceptedAnswers().length === 0) {
        this.draftAcceptedAnswers.set(['']);
      }
    }
  }

  onDraftMarksInput(event: Event) {
    const raw = Number((event.target as HTMLInputElement).value);
    this.draftMarks.set(isNaN(raw) || raw < 1 ? 1 : raw);
  }

  addDraftOption() {
    if (this.draftOptions().length >= 6) return;
    this.draftOptions.update(list => [
      ...list,
      { id: `opt-${Date.now()}-${list.length + 1}`, text: '', isCorrect: false }
    ]);
  }

  removeDraftOption(index: number) {
    if (this.draftOptions().length <= 2) return;
    this.draftOptions.update(list => list.filter((_, i) => i !== index));
  }

  updateDraftOptionText(index: number, text: string) {
    this.draftOptions.update(list => list.map((o, i) => (i === index ? { ...o, text } : o)));
    this.singleError.set(null);
  }

  toggleDraftOptionCorrect(index: number) {
    if (this.draftType() === 'Multiple choice') {
      this.draftOptions.update(list =>
        list.map((o, i) => (i === index ? { ...o, isCorrect: !o.isCorrect } : o))
      );
    } else {
      this.draftOptions.update(list => list.map((o, i) => ({ ...o, isCorrect: i === index })));
    }
    this.singleError.set(null);
  }

  addDraftAcceptedAnswer() {
    this.draftAcceptedAnswers.update(list => [...list, '']);
  }

  updateDraftAcceptedAnswer(index: number, value: string) {
    this.draftAcceptedAnswers.update(list => list.map((item, i) => (i === index ? value : item)));
    this.singleError.set(null);
  }

  removeDraftAcceptedAnswer(index: number) {
    if (this.draftAcceptedAnswers().length <= 1) return;
    this.draftAcceptedAnswers.update(list => list.filter((_, i) => i !== index));
  }

  saveSingleQuestion() {
    const text = this.draftText().trim();
    if (!text) {
      this.singleError.set('Question text is mandatory.');
      return;
    }

    const type = this.draftType();
    let options: QuestionBankOption[] = [];
    let acceptedAnswers: string[] | undefined;

    if (type === 'Single choice' || type === 'Multiple choice') {
      options = this.draftOptions()
        .map(o => ({ ...o, text: o.text.trim() }))
        .filter(o => o.text.length > 0);

      if (options.length < 2) {
        this.singleError.set('Provide at least 2 non-empty answer options.');
        return;
      }
      const correctCount = options.filter(o => o.isCorrect).length;
      if (correctCount === 0) {
        this.singleError.set(
          type === 'Single choice'
            ? 'Select one option as the correct answer before saving.'
            : 'Check at least one option as a correct answer before saving.'
        );
        return;
      }
      if (type === 'Single choice' && correctCount > 1) {
        this.singleError.set('Single choice questions allow exactly one correct answer.');
        return;
      }
    } else if (type === 'Fill in the blank') {
      acceptedAnswers = this.draftAcceptedAnswers()
        .map(a => a.trim())
        .filter(Boolean);

      if (acceptedAnswers.length === 0) {
        this.singleError.set('Add at least one accepted answer for Fill in the blank.');
        return;
      }
    }

    const editId = this.editingQuestionId();
    const duplicate = this.questions().find(
      q => q.id !== editId && q.text.trim().toLowerCase() === text.toLowerCase()
    );
    if (duplicate) {
      this.singleError.set('An identical question already exists in this Question Bank.');
      return;
    }

    const question: QuestionBankQuestion = {
      id: editId || `qb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      text,
      type,
      options,
      acceptedAnswers,
      marks: Math.max(1, Number(this.draftMarks()) || 1),
      difficulty: this.draftDifficulty()
    };

    if (editId) {
      this.questions.update(list => list.map(q => (q.id === editId ? question : q)));
    } else {
      this.questions.update(list => [...list, question]);
    }

    if (this.sourceMode() === 'bulk') {
      this.sourceMode.set('mixed');
    }

    this.resetSingleForm();
    this.emitState();
  }

  editBankQuestion(q: QuestionBankQuestion) {
    this.editingQuestionId.set(q.id);
    this.draftText.set(q.text);
    this.draftType.set(q.type);
    this.draftDifficulty.set(q.difficulty);
    this.draftMarks.set(q.marks);
    if (q.type === 'Fill in the blank') {
      const existing = q.acceptedAnswers && q.acceptedAnswers.length > 0
        ? [...q.acceptedAnswers]
        : (q.correctAnswerText ? [q.correctAnswerText] : ['']);
      this.draftAcceptedAnswers.set(existing);
    } else if (q.options && q.options.length > 0) {
      this.draftOptions.set(q.options.map(o => ({ ...o })));
    }
    this.singleError.set(null);
  }

  moveBankQuestion(fromIdx: number, toIdx: number) {
    if (toIdx < 0 || toIdx >= this.questions().length) return;
    this.questions.update(list => {
      const next = [...list];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    this.emitState();
  }

  deleteBankQuestion(id: string) {
    this.questions.update(list => list.filter(q => q.id !== id));
    if (this.editingQuestionId() === id) {
      this.resetSingleForm();
    }
    this.emitState();
  }

  resetSingleForm() {
    this.editingQuestionId.set(null);
    this.draftText.set('');
    this.draftMarks.set(1);
    this.draftAcceptedAnswers.set(['']);
    this.singleError.set(null);
    this.draftOptions.set([
      { id: `opt-${Date.now()}-1`, text: '', isCorrect: true },
      { id: `opt-${Date.now()}-2`, text: '', isCorrect: false },
      { id: `opt-${Date.now()}-3`, text: '', isCorrect: false },
      { id: `opt-${Date.now()}-4`, text: '', isCorrect: false }
    ]);
  }

  // =========================================================================
  // BULK CSV UPLOAD LOGIC (CR-10: ALL THREE QUESTION TYPES)
  // =========================================================================

  downloadCsvTemplate() {
    const csvContent = [
      'Question Text,Question Type,Option A,Option B,Option C,Option D,Correct Answer,Accepted Answers,Marks,Difficulty',
      '"What is the required dual-custody check before closing a branch vault?",Single choice,"Both Branch Manager and Accountant verify cash tally","Cashier closes alone","Defer count to next week","Skip tally on Fridays",A,,2,Beginner',
      '"Select ALL disclosures required before a borrower signs a loan agreement:",Multiple choice,"Effective interest rate & fees","Full repayment schedule","Staff personal phone balance","Grievance helpline details",A;B;D,,3,Advanced',
      '"Retaining a borrower’s original National ID card as informal collateral is strictly ________.",Fill in the blank,,,,,,prohibited;forbidden;not allowed,2,Beginner'
    ].join('\n');

    this.triggerCsvDownload(csvContent, 'OneLMS_Question_Bank_Template.csv');
  }

  loadSampleCsvWithErrors() {
    const existingFirst = this.questions()[0]?.text || 'Sample existing question for duplicate demo';
    const sample = [
      'Question Text,Question Type,Option A,Option B,Option C,Option D,Correct Answer,Accepted Answers,Marks,Difficulty',
      '"Which safeguard protects client data on field tablets?",Single choice,"PIN lock & encrypted sync","Shared password on sticky note","Disable lock screen","Public Wi-Fi auto upload",A,,2,Beginner',
      '"Select ALL mandatory controls during offline collection sync:",Multiple choice,"Encrypted offline buffer","Same-day supervisor verification","Shared staff credentials","",A;B,,3,Advanced',
      '"Question missing a valid correct answer option",Single choice,"Option One","Option Two","Option Three","",Z,,2,Advanced',
      '"Fill in the blank missing accepted answers: The vault requires ________.",Fill in the blank,,,,,,,2,Beginner',
      `"${existingFirst.replace(/"/g, '""')}",Single choice,"Option A","Option B","","",A,,1,Beginner`
    ].join('\n');
    this.uploadedCsvName.set('demo_question_batch_with_errors.csv');
    this.bulkImportNotice.set(null);
    this.parseAndValidateCsv(sample);
  }

  loadCleanSampleCsv() {
    const sample = [
      'Question Text,Question Type,Option A,Option B,Option C,Option D,Correct Answer,Accepted Answers,Marks,Difficulty',
      '"Which safeguard protects client data on field tablets?",Single choice,"PIN lock & encrypted sync","Shared password on sticky note","Disable lock screen","Public Wi-Fi auto upload",A,,2,Beginner',
      '"Select ALL mandatory disclosures before microfinance loan disbursement:",Multiple choice,"Total interest & service charges","Installment schedule","Branch utility bills","Early settlement terms",A;B;D,,3,Advanced',
      '"The two-person verification rule for opening a branch vault is called ________.",Fill in the blank,,,,,,dual custody;two-person verification,2,Beginner'
    ].join('\n');
    this.uploadedCsvName.set('demo_clean_question_batch.csv');
    this.bulkImportNotice.set(null);
    this.parseAndValidateCsv(sample);
  }

  onCsvDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingCsv.set(true);
  }

  onCsvDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingCsv.set(false);
  }

  onCsvDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingCsv.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.readCsvFile(file);
  }

  onCsvFileSelected(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (file) {
      this.readCsvFile(file);
      inputEl.value = '';
    }
  }

  private readCsvFile(file: File) {
    this.uploadedCsvName.set(file.name);
    this.bulkImportNotice.set(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      this.parseAndValidateCsv(content);
    };
    reader.readAsText(file);
  }

  private parseCsvLines(text: string): string[][] {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentCell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentCell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          currentRow.push(currentCell.trim());
          currentCell = '';
        } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
          if (ch === '\r') i++;
          currentRow.push(currentCell.trim());
          if (currentRow.some(cell => cell.length > 0)) {
            rows.push(currentRow);
          }
          currentRow = [];
          currentCell = '';
        } else {
          currentCell += ch;
        }
      }
    }
    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some(cell => cell.length > 0)) {
        rows.push(currentRow);
      }
    }
    return rows;
  }

  private parseAndValidateCsv(csvText: string) {
    const parsed = this.parseCsvLines(csvText);
    if (parsed.length <= 1) {
      this.bulkRows.set([
        {
          rowNumber: 1,
          rawText: '',
          questionType: '',
          options: [],
          correctAnswerRaw: '',
          acceptedAnswersRaw: '',
          marksRaw: '',
          difficultyRaw: '',
          status: 'error',
          reasons: ['CSV file has no data rows beneath the header.']
        }
      ]);
      this.emitState();
      return;
    }

    const existingTexts = new Set(this.questions().map(q => q.text.trim().toLowerCase()));
    const seenInFile = new Set<string>();
    const validated: BulkValidationRow[] = [];

    for (let i = 1; i < parsed.length; i++) {
      const cols = parsed[i];
      const qText = (cols[0] || '').trim();
      const qTypeRaw = (cols[1] || 'Single choice').trim();
      const optCols = [cols[2], cols[3], cols[4], cols[5]]
        .map(v => (v || '').trim())
        .filter(v => v.length > 0);
      const correctRaw = (cols[6] || '').trim();
      // Support 10-column v2.0 template (with Accepted Answers) as well as legacy 9-column CSV
      const hasAcceptedCol = parsed[0].length >= 10 || cols.length >= 10;
      const acceptedRaw = hasAcceptedCol ? (cols[7] || '').trim() : '';
      const marksRaw = (hasAcceptedCol ? cols[8] : cols[7])?.trim() || '1';
      const diffRaw = (hasAcceptedCol ? cols[9] : cols[8])?.trim() || 'Beginner';

      const reasons: string[] = [];

      if (!qText) {
        reasons.push('Missing question text.');
      }

      let normalizedType: QuestionBankQuestionType = 'Single choice';
      const lowerType = qTypeRaw.toLowerCase();
      if (lowerType === 'single choice' || lowerType === 'single_choice' || lowerType === 'single') {
        normalizedType = 'Single choice';
      } else if (lowerType === 'multiple choice' || lowerType === 'multiple_choice' || lowerType === 'mcq') {
        normalizedType = 'Multiple choice';
      } else if (lowerType === 'fill in the blank' || lowerType === 'fill_in_the_blank' || lowerType === 'fill blank') {
        normalizedType = 'Fill in the blank';
      } else {
        reasons.push(`Unsupported question type "${qTypeRaw}" (use "Single choice", "Multiple choice", or "Fill in the blank").`);
      }

      const correctIndices: number[] = [];
      let acceptedAnswers: string[] = [];

      if (normalizedType === 'Single choice' || normalizedType === 'Multiple choice') {
        if (optCols.length < 2 || optCols.length > 6) {
          reasons.push('Option count out of range (2 to 6 options required).');
        }

        if (!correctRaw) {
          reasons.push('No correct answer marked.');
        } else {
          const tokens = correctRaw.split(/[;|]/).map(t => t.trim()).filter(Boolean);
          for (const tok of tokens) {
            const upper = tok.toUpperCase();
            let idx = -1;
            if (upper === 'A') idx = 0;
            else if (upper === 'B') idx = 1;
            else if (upper === 'C') idx = 2;
            else if (upper === 'D') idx = 3;
            else {
              idx = optCols.findIndex(o => o.toLowerCase() === tok.toLowerCase());
            }

            if (idx < 0 || idx >= optCols.length) {
              reasons.push(`Correct answer "${tok}" does not match any provided option (A–${this.getOptionLetter(Math.max(0, optCols.length - 1))}).`);
            } else if (!correctIndices.includes(idx)) {
              correctIndices.push(idx);
            }
          }

          if (normalizedType === 'Single choice' && correctIndices.length > 1) {
            reasons.push('Single choice questions allow only one correct answer.');
          }
        }
      } else if (normalizedType === 'Fill in the blank') {
        acceptedAnswers = acceptedRaw
          .split(/[;|]/)
          .map(a => a.trim())
          .filter(Boolean);
        if (acceptedAnswers.length === 0) {
          reasons.push('Fill in the blank requires at least one accepted answer.');
        }
      }

      const parsedMarks = Number(marksRaw);
      if (isNaN(parsedMarks) || parsedMarks < 1) {
        reasons.push('Marks must be a positive number.');
      }

      const validDifficulty: V3AssessmentDifficulty =
        diffRaw === 'Advanced' || diffRaw === 'Expert' ? diffRaw : 'Beginner';

      const normKey = qText.toLowerCase();
      const isDuplicate = qText.length > 0 && (existingTexts.has(normKey) || seenInFile.has(normKey));

      if (reasons.length > 0) {
        validated.push({
          rowNumber: i + 1,
          rawText: qText,
          questionType: qTypeRaw,
          options: optCols,
          correctAnswerRaw: correctRaw,
          acceptedAnswersRaw: acceptedRaw,
          marksRaw,
          difficultyRaw: diffRaw,
          status: 'error',
          reasons
        });
      } else if (isDuplicate) {
        validated.push({
          rowNumber: i + 1,
          rawText: qText,
          questionType: normalizedType,
          options: optCols,
          correctAnswerRaw: correctRaw,
          acceptedAnswersRaw: acceptedRaw,
          marksRaw,
          difficultyRaw: validDifficulty,
          status: 'duplicate',
          reasons: ['Already exists in this Question Bank or repeated in file — will be skipped.']
        });
      } else {
        seenInFile.add(normKey);
        const parsedQuestion: QuestionBankQuestion = {
          id: `qb-bulk-${Date.now()}-${i}`,
          text: qText,
          type: normalizedType,
          marks: parsedMarks,
          difficulty: validDifficulty,
          options: normalizedType === 'Fill in the blank'
            ? []
            : optCols.map((optText, oIdx) => ({
                id: `opt-${i}-${oIdx}`,
                text: optText,
                isCorrect: correctIndices.includes(oIdx)
              })),
          acceptedAnswers: normalizedType === 'Fill in the blank' ? acceptedAnswers : undefined
        };

        const displayAnswer =
          normalizedType === 'Fill in the blank'
            ? acceptedAnswers.join(' / ')
            : correctIndices.map(ci => `${this.getOptionLetter(ci)} (${optCols[ci]})`).join(' | ');

        validated.push({
          rowNumber: i + 1,
          rawText: qText,
          questionType: normalizedType,
          options: optCols,
          correctAnswerRaw: displayAnswer,
          acceptedAnswersRaw: acceptedRaw,
          marksRaw: String(parsedMarks),
          difficultyRaw: validDifficulty,
          status: 'ready',
          reasons: [],
          parsedQuestion
        });
      }
    }

    this.bulkRows.set(validated);
    this.emitState();
  }

  downloadErrorRowsCsv() {
    const errRows = this.bulkRows().filter(r => r.status === 'error');
    if (errRows.length === 0) return;

    const escapeCsv = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
    const header = 'Row Number,Question Text,Question Type,Option A,Option B,Option C,Option D,Correct Answer,Accepted Answers,Marks,Difficulty,Error Reasons';
    const lines = errRows.map(r =>
      [
        String(r.rowNumber),
        escapeCsv(r.rawText),
        escapeCsv(r.questionType),
        escapeCsv(r.options[0] || ''),
        escapeCsv(r.options[1] || ''),
        escapeCsv(r.options[2] || ''),
        escapeCsv(r.options[3] || ''),
        escapeCsv(r.correctAnswerRaw),
        escapeCsv(r.acceptedAnswersRaw),
        escapeCsv(r.marksRaw),
        escapeCsv(r.difficultyRaw),
        escapeCsv(r.reasons.join('; '))
      ].join(',')
    );

    this.triggerCsvDownload([header, ...lines].join('\n'), 'OneLMS_Question_Bank_Error_Rows.csv');
  }

  commitBulkUpload() {
    if (this.bulkSummary().errors > 0) return;
    const readyQuestions = this.bulkRows()
      .filter(r => r.status === 'ready' && r.parsedQuestion)
      .map(r => r.parsedQuestion!);

    if (readyQuestions.length === 0) return;

    const hadExisting = this.questions().length > 0;
    this.questions.update(prev => [...prev, ...readyQuestions]);
    this.sourceMode.set(hadExisting ? 'mixed' : 'bulk');
    this.bulkImportNotice.set(`Successfully imported ${readyQuestions.length} validated question(s) into the Question Bank.`);
    this.bulkRows.set([]);
    this.uploadedCsvName.set('');
    this.emitState();
  }

  discardBulkUpload() {
    this.bulkRows.set([]);
    this.uploadedCsvName.set('');
    this.bulkImportNotice.set(null);
    this.emitState();
  }

  private triggerCsvDownload(content: string, filename: string) {
    if (typeof document === 'undefined') return;
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { LmsDataService } from '../../../services/lms-data.service';
import { ConfirmationModalService } from '../../../services/confirmation-modal.service';
import { StepperComponent, StepperStep } from '../../../components/stepper/stepper.component';
import { CustomSelectComponent, SelectOption } from '../../../components/custom-select/custom-select.component';
import { CustomSwitchComponent } from '../../../components/custom-switch/custom-switch.component';
import { CertificateRendererComponent } from '../../../components/certificate-renderer/certificate-renderer.component';
import {
  CertificateTemplate,
  CertificateOrientation,
  CertificatePaperSize,
  StandardCertificatePaperSize,
  CertificateSlotId,
  CertificateSlotLayout,
  CertificateTextStyle,
  CertificatePictureElement,
  CertificatePictureType,
  CertificateCurriculumLevel,
  PlaceholderTokenDef,
  PLACEHOLDER_TOKENS,
  STANDARD_PAPER_SIZES,
  CURRICULUM_LEVEL_SAMPLES,
  CANVAS_SIZE_MAP,
  createDefaultSlotLayout,
  ensureSlotLayout,
  buildCanvasElementsFromSlots
} from '../../../models/certificate-template.model';

export interface DesignerSlotMeta {
  id: CertificateSlotId;
  label: string;
  subtitle: string;
  icon: string;
  required: boolean;
  locked?: boolean;
}

const ACCEPTED_ARTWORK_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
const ACCEPTED_PICTURE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']);
const MAX_ARTWORK_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_PICTURE_BYTES = 5 * 1024 * 1024;  // 5 MB

@Component({
  selector: 'app-certificate-template-create',
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    StepperComponent,
    CustomSelectComponent,
    CustomSwitchComponent,
    CertificateRendererComponent
  ],
  host: {
    '(window:keydown)': 'handleKeyboardEvent($event)'
  },
  templateUrl: './template-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CertificateTemplateCreateComponent implements OnInit {
  lms = inject(LmsDataService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmModal = inject(ConfirmationModalService);

  // Stepper definition
  wizardSteps: StepperStep[] = [
    { id: 1, shortTitle: 'Details', title: 'Details & Artwork', sublabel: 'Name, paper & upload', icon: 'image' },
    { id: 2, shortTitle: 'Designer', title: 'Slot Layout Designer', sublabel: 'Fixed slots & pictures', icon: 'dashboard_customize' },
    { id: 3, shortTitle: 'Publish', title: 'Preview & Publish', sublabel: 'Validate & activate', icon: 'verified' }
  ];

  // Fixed 5-slot model metadata (CT-06 / CT-07 / CT-08 / CT-09)
  readonly slotsMeta: DesignerSlotMeta[] = [
    {
      id: 'header',
      label: 'Header',
      subtitle: 'Title, eyebrow & organisation logos',
      icon: 'title',
      required: false
    },
    {
      id: 'body',
      label: 'Recipient & Body',
      subtitle: 'Lead-in, trainee name & optional grade',
      icon: 'person',
      required: true
    },
    {
      id: 'curriculum_block',
      label: 'Curriculum Name Block',
      subtitle: 'Fixed — resolves to Course, Phase, or Plan',
      icon: 'lock',
      required: true,
      locked: true
    },
    {
      id: 'signatures',
      label: 'Signature Row',
      subtitle: 'Signatures, dates & authority labels',
      icon: 'draw',
      required: false
    },
    {
      id: 'footer',
      label: 'Footer & Verification',
      subtitle: 'Serial ID, LMS info & QR code',
      icon: 'qr_code_2',
      required: false
    }
  ];

  // CT-02: Standard Paper Sizes only (Custom removed)
  paperSizeOptions: SelectOption[] = STANDARD_PAPER_SIZES.map(p => ({
    value: p.value,
    label: p.label,
    sublabel: p.dimensionsLabel,
    icon: 'description'
  }));

  fontOptions: SelectOption[] = [
    { value: "'Playfair Display', Georgia, serif", label: 'Playfair Display (Serif)', icon: 'font_download' },
    { value: "'Cinzel', serif", label: 'Cinzel (Classical Serif)', icon: 'font_download' },
    { value: "'Merriweather', serif", label: 'Merriweather (Formal Editorial)', icon: 'font_download' },
    { value: "'Plus Jakarta Sans', sans-serif", label: 'Plus Jakarta Sans (Modern)', icon: 'font_download' },
    { value: "'Montserrat', sans-serif", label: 'Montserrat (Geometric)', icon: 'font_download' },
    { value: "'Inter', sans-serif", label: 'Inter (Clean Sans)', icon: 'font_download' },
    { value: "'Great Vibes', cursive", label: 'Great Vibes (Script)', icon: 'font_download' },
    { value: "'Courier Prime', monospace", label: 'Courier Prime (Monospace)', icon: 'font_download' }
  ];

  // CT-09: Picture element image type dropdown options
  pictureTypeOptions: SelectOption[] = [
    { value: 'signature', label: 'Signature', sublabel: 'Placed in Signature Row', icon: 'draw' },
    { value: 'logo', label: 'Organisation logo', sublabel: 'Placed in Header Slot', icon: 'business' }
  ];

  pictureSizeOptions: SelectOption[] = [
    { value: 'sm', label: 'Small' },
    { value: 'md', label: 'Medium' },
    { value: 'lg', label: 'Large' }
  ];

  // Signatory Repository quick-pick options (CT-09 integration)
  signatorySelectOptions = computed<SelectOption[]>(() => {
    const activeSigs = this.lms.signatories().filter(s => s.status === 'active');
    return activeSigs.map(s => ({
      value: s.signatoryId,
      label: s.name,
      sublabel: s.designation,
      icon: 'draw'
    }));
  });

  readonly colorSwatches = ['#0f172a', '#1e293b', '#0369a1', '#047857', '#b45309', '#9f1239', '#64748b'];
  readonly curriculumLevels: CertificateCurriculumLevel[] = ['course', 'phase', 'plan'];
  readonly curriculumLevelMeta = CURRICULUM_LEVEL_SAMPLES;
  readonly tokensList: PlaceholderTokenDef[] = PLACEHOLDER_TOKENS;

  // Wizard State
  currentStep = signal<number>(1);
  formErrorAlert = signal<string | null>(null);
  completedSteps = signal<Set<number>>(new Set<number>());
  errors = signal<Record<string, string>>({});

  isEditMode = signal<boolean>(false);
  templateIdToEdit = signal<string | null>(null);
  legacyCustomPaperSize = signal<boolean>(false);
  legacyCustomCanvas = signal<{ widthPx: number; heightPx: number } | null>(null);

  // CT-04: Certificate Artwork (Upload Only — empty by default for new templates)
  backgroundUrl = signal<string>('');
  backgroundFileName = signal<string>('');
  backgroundMime = signal<string>('');
  backgroundSizeBytes = signal<number>(0);
  artworkError = signal<string | null>(null);
  isDraggingFile = signal<boolean>(false);

  // CT-06 / CT-07 / CT-08 / CT-09: Fixed 5-Slot Layout State
  slotLayout = signal<CertificateSlotLayout>(createDefaultSlotLayout());
  activeSlot = signal<CertificateSlotId>('curriculum_block');

  // Quick-add Picture Element state (CT-09)
  newPictureType = signal<CertificatePictureType>('signature');
  pictureErrors = signal<Record<string, string>>({});

  // Undo / Redo history for slotLayout
  history = signal<CertificateSlotLayout[]>([]);
  historyIndex = signal<number>(-1);

  // Preview Controls (Step 2 & Step 3)
  previewSampleData = signal<boolean>(true);
  previewLevel = signal<CertificateCurriculumLevel>('course');
  previewSampleDataStep3 = signal<boolean>(true);
  previewLevelStep3 = signal<CertificateCurriculumLevel>('course');

  // Step 1 Reactive Form (CT-02, CT-03, CT-05 — no type, no sharingLevel, no Custom paper option)
  detailsForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(99)]],
    description: ['', [Validators.maxLength(255)]],
    paperSize: ['A4', [Validators.required]],
    orientation: ['landscape', [Validators.required]]
  });

  // Permissions
  permissions = this.lms.certificateTemplatePermissions;

  // Dimension guidance computed for CT-04
  recommendedDimensions = computed(() => {
    const paper = (this.detailsForm.get('paperSize')?.value || 'A4') as StandardCertificatePaperSize;
    const orientation = (this.detailsForm.get('orientation')?.value || 'landscape') as CertificateOrientation;
    const meta = STANDARD_PAPER_SIZES.find(p => p.value === paper) || STANDARD_PAPER_SIZES[0];
    return orientation === 'portrait' ? meta.portraitPx : meta.landscapePx;
  });

  selectedPaperSizeValue = signal<CertificatePaperSize>('A4');
  selectedOrientationValue = signal<CertificateOrientation>('landscape');

  isPdfArtwork = computed(() => {
    const mime = this.backgroundMime().toLowerCase();
    const name = this.backgroundFileName().toLowerCase();
    const url = this.backgroundUrl().toLowerCase();
    return mime === 'application/pdf' || name.endsWith('.pdf') || url.startsWith('data:application/pdf');
  });

  // All picture elements across Header (logos) and Signature Row (signatures)
  allPictureElements = computed<CertificatePictureElement[]>(() => {
    const layout = this.slotLayout();
    return [...layout.header.logos, ...layout.signatures.items];
  });

  // Picture elements missing an uploaded file (Section 6 blocking rule)
  incompletePictureElements = computed<CertificatePictureElement[]>(() => {
    return this.allPictureElements().filter(p => !p.imageUrl || !p.imageUrl.trim());
  });

  // Section 6: Blocking validation issues
  blockingIssues = computed<string[]>(() => {
    const issues: string[] = [];
    const name = (this.detailsForm.get('name')?.value || '').trim();
    const paperSize = this.detailsForm.get('paperSize')?.value;

    if (!name) {
      issues.push('Template Name is required.');
    } else if (name.length > 99) {
      issues.push('Template Name must not exceed 99 characters.');
    }

    if (!paperSize && !this.legacyCustomPaperSize()) {
      issues.push('Paper standard must be selected (A4, Letter, or A3).');
    }

    if (this.artworkError()) {
      issues.push(this.artworkError()!);
    }

    const incompletePics = this.incompletePictureElements();
    if (incompletePics.length > 0) {
      issues.push(`${incompletePics.length} picture element(s) have no image file uploaded.`);
    }

    const picErrValues = Object.values(this.pictureErrors()).filter(Boolean);
    for (const err of picErrValues) {
      issues.push(err);
    }

    return issues;
  });

  // Section 6: Non-blocking warnings
  validationWarnings = computed<string[]>(() => {
    const warnings: string[] = [];
    if (!this.backgroundUrl()) {
      warnings.push('No certificate artwork uploaded — the certificate will render on a plain background.');
    }
    const validSignatures = this.slotLayout().signatures.items.filter(s => !!s.imageUrl);
    if (validSignatures.length === 0) {
      warnings.push('No signature image added — most certificates carry at least one authorized signature.');
    }
    if (this.legacyCustomPaperSize() && !this.detailsForm.get('paperSize')?.value) {
      warnings.push('This template uses a legacy custom paper size and is locked to its stored dimensions. Select A4, Letter, or A3 to migrate.');
    }
    return warnings;
  });

  // Allowed dynamic tokens grouped by category (CT-08: Course Name, Plan Name, Phase Name removed)
  tokenCategories = computed(() => {
    const cats: Record<string, PlaceholderTokenDef[]> = {};
    for (const t of this.tokensList) {
      if (!cats[t.category]) cats[t.category] = [];
      cats[t.category].push(t);
    }
    return cats;
  });

  categoryKeys = computed(() => Object.keys(this.tokenCategories()));

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      const existing = this.lms.getCertificateTemplateById(id);
      if (existing) {
        this.isEditMode.set(true);
        this.templateIdToEdit.set(id);
        this.populateFromExisting(existing);
        this.completedSteps.set(new Set<number>([1]));
      } else {
        this.lms.showToast(`Template "${id}" not found. Starting new template.`, 'warning');
        this.slotLayout.set(createDefaultSlotLayout());
      }
    } else {
      this.slotLayout.set(createDefaultSlotLayout());
    }

    this.detailsForm.valueChanges.subscribe(val => {
      if (val.paperSize) {
        this.selectedPaperSizeValue.set(val.paperSize as CertificatePaperSize);
        if (val.paperSize !== 'Custom') {
          this.legacyCustomPaperSize.set(false);
        }
      }
      if (val.orientation) {
        this.selectedOrientationValue.set(val.orientation as CertificateOrientation);
      }

      const currentErrors = { ...this.errors() };
      const name = (val.name || '').trim();
      if (name && name.length <= 99) {
        delete currentErrors['name'];
      }
      if (val.paperSize || this.legacyCustomPaperSize()) {
        delete currentErrors['paperSize'];
      }
      this.errors.set(currentErrors);

      if (Object.keys(currentErrors).length === 0) {
        this.formErrorAlert.set(null);
      }
    });

    this.pushHistoryState();
  }

  private populateFromExisting(t: CertificateTemplate) {
    const isLegacyCustom = t.paperSize === 'Custom';
    this.legacyCustomPaperSize.set(isLegacyCustom);
    if (isLegacyCustom && t.canvas) {
      this.legacyCustomCanvas.set({ widthPx: t.canvas.widthPx, heightPx: t.canvas.heightPx });
    }

    this.detailsForm.patchValue({
      name: t.name,
      description: t.description || '',
      paperSize: isLegacyCustom ? '' : t.paperSize,
      orientation: t.orientation
    });

    this.selectedPaperSizeValue.set(t.paperSize);
    this.selectedOrientationValue.set(t.orientation);

    if (t.background?.fileUrl) {
      this.backgroundUrl.set(t.background.fileUrl);
      this.backgroundFileName.set(t.background.fileName || 'uploaded_artwork.png');
      this.backgroundMime.set(t.background.mime || 'image/png');
      this.backgroundSizeBytes.set(t.background.sizeBytes || 0);
    } else {
      this.backgroundUrl.set('');
      this.backgroundFileName.set('');
      this.backgroundMime.set('');
      this.backgroundSizeBytes.set(0);
    }

    this.slotLayout.set(ensureSlotLayout(t));
  }

  // =========================================================================
  // CT-04: Certificate Artwork — Upload File Only
  // =========================================================================
  onDragOver(e: DragEvent) {
    e.preventDefault();
    this.isDraggingFile.set(true);
  }

  onDragLeave(e: DragEvent) {
    e.preventDefault();
    this.isDraggingFile.set(false);
  }

  onDropFile(e: DragEvent) {
    e.preventDefault();
    this.isDraggingFile.set(false);
    if (e.dataTransfer && e.dataTransfer.files.length > 0) {
      this.handleArtworkUpload(e.dataTransfer.files[0]);
    }
  }

  onFileInputChange(e: Event) {
    const target = e.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
      this.handleArtworkUpload(target.files[0]);
    }
    target.value = '';
  }

  private handleArtworkUpload(file: File) {
    this.artworkError.set(null);

    if (!ACCEPTED_ARTWORK_MIMES.has(file.type)) {
      const msg = 'Unsupported artwork format. Please upload a PNG, JPEG, WebP, or PDF file.';
      this.artworkError.set(msg);
      this.lms.showToast(msg, 'error');
      return;
    }

    if (file.size > MAX_ARTWORK_BYTES) {
      const msg = 'Artwork file exceeds the 10 MB size cap.';
      this.artworkError.set(msg);
      this.lms.showToast(msg, 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        this.backgroundUrl.set(event.target.result as string);
        this.backgroundFileName.set(file.name);
        this.backgroundMime.set(file.type);
        this.backgroundSizeBytes.set(file.size);
        this.artworkError.set(null);
        this.lms.showToast(`Uploaded certificate artwork "${file.name}"`, 'success');
      }
    };
    reader.readAsDataURL(file);
  }

  removeArtwork() {
    this.backgroundUrl.set('');
    this.backgroundFileName.set('');
    this.backgroundMime.set('');
    this.backgroundSizeBytes.set(0);
    this.artworkError.set(null);
    this.lms.showToast('Artwork removed — certificate will render on a plain background.', 'info');
  }

  formatFileSize(bytes: number): string {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // =========================================================================
  // Wizard Step Navigation & Validation
  // =========================================================================
  goToStep(stepId: number) {
    if (stepId > this.currentStep()) {
      if (this.currentStep() === 1 && stepId > 1) {
        if (!this.validateStep1()) {
          return;
        }
      }
      if (stepId === 3 && !this.validateStep2()) {
        return;
      }
    }
    this.currentStep.set(stepId);
    this.formErrorAlert.set(null);
    this.scrollTop();
  }

  nextStep() {
    if (this.currentStep() === 1) {
      if (!this.validateStep1()) return;
      this.completedSteps.update(set => {
        const copy = new Set(set);
        copy.add(1);
        return copy;
      });
      this.currentStep.set(2);
      this.formErrorAlert.set(null);
      this.scrollTop();
    } else if (this.currentStep() === 2) {
      if (!this.validateStep2()) return;
      this.completedSteps.update(set => {
        const copy = new Set(set);
        copy.add(1);
        copy.add(2);
        return copy;
      });
      this.currentStep.set(3);
      this.formErrorAlert.set(null);
      this.scrollTop();
    }
  }

  prevStep() {
    if (this.currentStep() > 1) {
      this.currentStep.set(this.currentStep() - 1);
      this.formErrorAlert.set(null);
      this.scrollTop();
    }
  }

  private validateStep1(): boolean {
    const newErrors: Record<string, string> = {};
    const name = (this.detailsForm.get('name')?.value || '').trim();
    const paperSize = this.detailsForm.get('paperSize')?.value;

    if (!name) {
      newErrors['name'] = 'Template Name is mandatory.';
    } else if (name.length > 99) {
      newErrors['name'] = 'Template Name must not exceed 99 characters.';
    }

    if (!paperSize && !this.legacyCustomPaperSize()) {
      newErrors['paperSize'] = 'Paper standard is mandatory. Please select A4, Letter, or A3.';
    }

    if (this.artworkError()) {
      newErrors['artwork'] = this.artworkError()!;
    }

    this.errors.set(newErrors);

    if (Object.keys(newErrors).length > 0) {
      this.detailsForm.markAllAsTouched();
      this.formErrorAlert.set('Please resolve the highlighted validation errors before continuing.');
      this.scrollToFirstError();
      return false;
    }

    this.formErrorAlert.set(null);
    return true;
  }

  private validateStep2(): boolean {
    const incomplete = this.incompletePictureElements();
    if (incomplete.length > 0) {
      const first = incomplete[0];
      this.activeSlot.set(first.imageType === 'logo' ? 'header' : 'signatures');
      this.formErrorAlert.set('Every picture element must have an image file uploaded before continuing.');
      this.scrollTop();
      return false;
    }

    const picErrs = Object.values(this.pictureErrors()).filter(Boolean);
    if (picErrs.length > 0) {
      this.formErrorAlert.set(picErrs[0]);
      this.scrollTop();
      return false;
    }

    this.formErrorAlert.set(null);
    return true;
  }

  // =========================================================================
  // Slot Selection & Slot Content Mutations (CT-06..CT-09)
  // =========================================================================
  selectSlot(slotId: CertificateSlotId) {
    this.activeSlot.set(slotId);
  }

  getSlotStatusBadge(slotId: CertificateSlotId): { text: string; tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'slate' } {
    const layout = this.slotLayout();
    switch (slotId) {
      case 'header': {
        const missingLogo = layout.header.logos.some(l => !l.imageUrl);
        if (missingLogo) return { text: 'Missing Image', tone: 'rose' };
        const filled = !!(layout.header.title.trim() || layout.header.logos.length > 0);
        return filled ? { text: layout.header.logos.length ? `${layout.header.logos.length} Logo` : 'Configured', tone: 'emerald' } : { text: 'Optional', tone: 'slate' };
      }
      case 'body':
        return { text: 'Required', tone: 'emerald' };
      case 'curriculum_block':
        return { text: 'Fixed', tone: 'sky' };
      case 'signatures': {
        const missingSig = layout.signatures.items.some(s => !s.imageUrl);
        if (missingSig) return { text: 'Missing Image', tone: 'rose' };
        const count = layout.signatures.items.length;
        if (count === 0) return { text: 'No Signature', tone: 'amber' };
        return { text: `${count} Signature${count > 1 ? 's' : ''}`, tone: 'emerald' };
      }
      case 'footer': {
        const hasFooter = layout.footer.showSerial || layout.footer.showVerificationQr || layout.footer.showLmsName || layout.footer.showOrganizationName || !!layout.footer.customNote?.trim();
        return hasFooter ? { text: 'Active', tone: 'emerald' } : { text: 'Optional', tone: 'slate' };
      }
    }
  }

  private updateLayout(mutator: (draft: CertificateSlotLayout) => void, recordHistory = true) {
    const next: CertificateSlotLayout = JSON.parse(JSON.stringify(this.slotLayout()));
    mutator(next);
    // Guarantee CT-08 fixed block invariants
    next.curriculumBlock = { ...next.curriculumBlock, locked: true, token: '{{curriculum_name}}' };
    this.slotLayout.set(next);
    if (recordHistory) {
      this.pushHistoryState();
    }
  }

  // Header Slot mutators
  updateHeaderField(field: 'title' | 'eyebrow', value: string) {
    this.updateLayout(d => { d.header[field] = value; });
  }

  updateHeaderStyle(target: 'titleStyle' | 'eyebrowStyle', updates: Partial<CertificateTextStyle>) {
    this.updateLayout(d => { d.header[target] = { ...d.header[target], ...updates }; });
  }

  // Body Slot mutators
  updateBodyLeadIn(value: string) {
    this.updateLayout(d => { d.body.leadIn = value; });
  }

  toggleBodyGrade(show: boolean) {
    this.updateLayout(d => { d.body.showGrade = show; });
  }

  updateBodyStyle(target: 'leadInStyle' | 'recipientStyle' | 'gradeStyle', updates: Partial<CertificateTextStyle>) {
    this.updateLayout(d => { d.body[target] = { ...d.body[target], ...updates }; });
  }

  // CT-08: Fixed Curriculum Name Block mutators (non-removable; wording & styling editable)
  updateCurriculumText(field: 'leadInText' | 'trailingText', value: string) {
    this.updateLayout(d => { d.curriculumBlock[field] = value; });
  }

  updateCurriculumStyle(target: 'nameStyle' | 'leadInStyle', updates: Partial<CertificateTextStyle>) {
    this.updateLayout(d => { d.curriculumBlock[target] = { ...d.curriculumBlock[target], ...updates }; });
  }

  // Signature Row metadata toggles & labels
  updateSignatureToggle(field: 'showIssueDate' | 'showCompletionDate' | 'showTrainerName', val: boolean) {
    this.updateLayout(d => { d.signatures[field] = val; });
  }

  updateSignatureCaption(field: 'issueDateLabel' | 'completionDateLabel' | 'trainerNameLabel', val: string) {
    this.updateLayout(d => { d.signatures[field] = val; });
  }

  updateSignatureLabelStyle(updates: Partial<CertificateTextStyle>) {
    this.updateLayout(d => { d.signatures.labelStyle = { ...d.signatures.labelStyle, ...updates }; });
  }

  // Footer Slot mutators
  updateFooterToggle(field: 'showSerial' | 'showVerificationQr' | 'showLmsName' | 'showOrganizationName', val: boolean) {
    this.updateLayout(d => { d.footer[field] = val; });
  }

  updateFooterNote(val: string) {
    this.updateLayout(d => { d.footer.customNote = val; });
  }

  updateFooterStyle(updates: Partial<CertificateTextStyle>) {
    this.updateLayout(d => { d.footer.style = { ...d.footer.style, ...updates }; });
  }

  // Quick toggle for allowed dynamic tokens from left reference panel
  quickApplyToken(token: PlaceholderTokenDef) {
    switch (token.key) {
      case '{{trainee_name}}':
        this.activeSlot.set('body');
        break;
      case '{{grade}}':
        this.toggleBodyGrade(true);
        this.activeSlot.set('body');
        this.lms.showToast('Enabled Grade / Score in Recipient & Body slot.', 'info');
        break;
      case '{{issue_date}}':
        this.updateSignatureToggle('showIssueDate', true);
        this.activeSlot.set('signatures');
        this.lms.showToast('Enabled Issue Date in Signature Row.', 'info');
        break;
      case '{{completion_date}}':
        this.updateSignatureToggle('showCompletionDate', true);
        this.activeSlot.set('signatures');
        this.lms.showToast('Enabled Completion Date in Signature Row.', 'info');
        break;
      case '{{trainer_name}}':
        this.updateSignatureToggle('showTrainerName', true);
        this.activeSlot.set('signatures');
        this.lms.showToast('Enabled Trainer / Instructor Name in Signature Row.', 'info');
        break;
      case '{{certificate_serial}}':
        this.updateFooterToggle('showSerial', true);
        this.activeSlot.set('footer');
        this.lms.showToast('Enabled Certificate Serial in Footer.', 'info');
        break;
      case '{{verification_qr}}':
        this.updateFooterToggle('showVerificationQr', true);
        this.activeSlot.set('footer');
        this.lms.showToast('Enabled Verification QR Code in Footer.', 'info');
        break;
      case '{{lms_name}}':
        this.updateFooterToggle('showLmsName', true);
        this.activeSlot.set('footer');
        this.lms.showToast('Enabled LMS Name in Footer.', 'info');
        break;
      case '{{organization_name}}':
        this.updateFooterToggle('showOrganizationName', true);
        this.activeSlot.set('footer');
        this.lms.showToast('Enabled Organization Name in Footer.', 'info');
        break;
    }
  }

  // =========================================================================
  // CT-09: Picture Elements (Signature & Organisation Logo)
  // =========================================================================
  addPictureElement(type?: CertificatePictureType) {
    const imageType = type || this.newPictureType();
    const id = `pic-${imageType}-${Date.now().toString().slice(-5)}`;
    const newPic: CertificatePictureElement = {
      id,
      imageType,
      imageUrl: '',
      fileName: '',
      label: '',
      size: 'md'
    };

    this.updateLayout(d => {
      if (imageType === 'logo') {
        d.header.logos.push(newPic);
      } else {
        d.signatures.items.push(newPic);
      }
    });

    this.activeSlot.set(imageType === 'logo' ? 'header' : 'signatures');
    this.lms.showToast(
      imageType === 'logo'
        ? 'Added Organisation Logo element to Header slot. Upload an image file to complete.'
        : 'Added Signature element to Signature Row. Upload a transparent PNG or pick a signatory.',
      'info'
    );
  }

  changePictureType(picId: string, currentType: CertificatePictureType, nextType: CertificatePictureType) {
    if (!nextType || currentType === nextType) return;

    this.updateLayout(d => {
      let moving: CertificatePictureElement | undefined;
      if (currentType === 'logo') {
        const idx = d.header.logos.findIndex(p => p.id === picId);
        if (idx >= 0) {
          moving = d.header.logos.splice(idx, 1)[0];
        }
      } else {
        const idx = d.signatures.items.findIndex(p => p.id === picId);
        if (idx >= 0) {
          moving = d.signatures.items.splice(idx, 1)[0];
        }
      }

      if (moving) {
        moving.imageType = nextType;
        if (nextType === 'logo') {
          moving.signatoryId = undefined;
          d.header.logos.push(moving);
        } else {
          d.signatures.items.push(moving);
        }
      }
    });

    this.activeSlot.set(nextType === 'logo' ? 'header' : 'signatures');
    this.lms.showToast(
      nextType === 'logo' ? 'Moved picture element to Header slot (Organisation logo).' : 'Moved picture element to Signature Row (Signature).',
      'info'
    );
  }

  updatePictureField(picId: string, type: CertificatePictureType, field: 'label' | 'size', value: string) {
    this.updateLayout(d => {
      const list = type === 'logo' ? d.header.logos : d.signatures.items;
      const target = list.find(p => p.id === picId);
      if (target) {
        if (field === 'label') target.label = value;
        if (field === 'size') target.size = (value as 'sm' | 'md' | 'lg') || 'md';
      }
    });
  }

  applySignatoryToPicture(picId: string, signatoryId: string) {
    if (!signatoryId) return;
    const sig = this.lms.signatories().find(s => s.signatoryId === signatoryId);
    if (!sig) return;

    this.updateLayout(d => {
      const target = d.signatures.items.find(p => p.id === picId);
      if (target) {
        target.signatoryId = sig.signatoryId;
        target.imageUrl = sig.signatureImage.fileUrl;
        target.fileName = sig.signatureImage.fileName || `${sig.name}.svg`;
        target.mime = sig.signatureImage.mime || 'image/svg+xml';
        target.sizeBytes = sig.signatureImage.sizeBytes || 0;
        target.label = `${sig.name} — ${sig.designation}`;
      }
    });

    this.clearPictureError(picId);
    this.lms.showToast(`Applied signatory "${sig.name}"`, 'success');
  }

  onPictureFileChange(event: Event, picId: string, type: CertificatePictureType) {
    const inputEl = event.target as HTMLInputElement;
    if (!inputEl.files || inputEl.files.length === 0) return;
    const file = inputEl.files[0];
    inputEl.value = '';

    if (!ACCEPTED_PICTURE_MIMES.has(file.type)) {
      const msg = 'Unsupported image format. Please upload a PNG, JPEG, WebP, or SVG image.';
      this.setPictureError(picId, msg);
      this.lms.showToast(msg, 'error');
      return;
    }

    if (file.size > MAX_PICTURE_BYTES) {
      const msg = 'Image file exceeds the 5 MB size cap.';
      this.setPictureError(picId, msg);
      this.lms.showToast(msg, 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        const dataUrl = ev.target.result as string;
        this.updateLayout(d => {
          const list = type === 'logo' ? d.header.logos : d.signatures.items;
          const target = list.find(p => p.id === picId);
          if (target) {
            target.imageUrl = dataUrl;
            target.fileName = file.name;
            target.mime = file.type;
            target.sizeBytes = file.size;
            target.signatoryId = undefined;
          }
        });
        this.clearPictureError(picId);
        this.lms.showToast(`Uploaded ${type === 'logo' ? 'organisation logo' : 'signature'} "${file.name}"`, 'success');
      }
    };
    reader.readAsDataURL(file);
  }

  removePictureElement(picId: string, type: CertificatePictureType) {
    this.updateLayout(d => {
      if (type === 'logo') {
        d.header.logos = d.header.logos.filter(p => p.id !== picId);
      } else {
        d.signatures.items = d.signatures.items.filter(p => p.id !== picId);
      }
    });
    this.clearPictureError(picId);
    this.lms.showToast('Picture element removed.', 'info');
  }

  private setPictureError(picId: string, message: string) {
    this.pictureErrors.update(map => ({ ...map, [picId]: message }));
  }

  private clearPictureError(picId: string) {
    this.pictureErrors.update(map => {
      const copy = { ...map };
      delete copy[picId];
      return copy;
    });
  }

  // =========================================================================
  // Undo / Redo & Keyboard Shortcuts
  // =========================================================================
  private pushHistoryState() {
    const snapshot = JSON.parse(JSON.stringify(this.slotLayout()));
    const sliced = this.history().slice(0, this.historyIndex() + 1);
    sliced.push(snapshot);
    this.history.set(sliced);
    this.historyIndex.set(sliced.length - 1);
  }

  undo() {
    if (this.historyIndex() > 0) {
      this.historyIndex.update(i => i - 1);
      this.slotLayout.set(JSON.parse(JSON.stringify(this.history()[this.historyIndex()])));
    }
  }

  redo() {
    if (this.historyIndex() < this.history().length - 1) {
      this.historyIndex.update(i => i + 1);
      this.slotLayout.set(JSON.parse(JSON.stringify(this.history()[this.historyIndex()])));
    }
  }

  handleKeyboardEvent(event: KeyboardEvent) {
    if (this.currentStep() !== 2) return;
    const target = event.target as HTMLElement;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey)) {
      if (event.shiftKey) {
        this.redo();
      } else {
        this.undo();
      }
      event.preventDefault();
    }
  }

  // =========================================================================
  // Save Draft / Publish / Discard (Enforcing Section 6 Blocking Validation)
  // =========================================================================
  saveAsDraft() {
    this.saveAsDraftAndExit();
  }

  saveAsDraftAndExit() {
    if (!this.validateStep1()) {
      this.currentStep.set(1);
      return;
    }
    if (!this.validateStep2()) {
      this.currentStep.set(2);
      return;
    }

    const templateData = this.buildTemplatePayload('draft');
    if (this.isEditMode() && this.templateIdToEdit()) {
      this.lms.updateCertificateTemplate(this.templateIdToEdit()!, templateData);
    } else {
      this.lms.createCertificateTemplate(templateData);
    }

    this.lms.showToast('Template progress saved as draft.', 'info', 4000, 'Draft Saved');
    this.router.navigate(['/certificates/templates']);
  }

  publishTemplate() {
    if (!this.validateStep1()) {
      this.currentStep.set(1);
      return;
    }
    if (!this.validateStep2()) {
      this.currentStep.set(2);
      return;
    }

    const warnings = this.validationWarnings();
    const warningNote = warnings.length > 0
      ? `\n\nNote: ${warnings.join(' ')}`
      : '';

    this.confirmModal.confirm({
      title: 'Publish Certificate Template?',
      message: `Are you sure you want to publish "${this.detailsForm.value.name.trim()}"? Published templates can be attached to courses, phases, and plans across OneLMS.${warningNote}`,
      iconType: 'success',
      confirmText: 'Publish Template'
    }).then(confirmed => {
      if (confirmed) {
        const payload = this.buildTemplatePayload('published');
        if (this.isEditMode() && this.templateIdToEdit()) {
          this.lms.updateCertificateTemplate(this.templateIdToEdit()!, payload);
          this.lms.publishCertificateTemplate(this.templateIdToEdit()!);
        } else {
          const created = this.lms.createCertificateTemplate(payload);
          this.lms.publishCertificateTemplate(created.id);
        }
        this.router.navigate(['/certificates/templates']);
      }
    });
  }

  discardChanges() {
    this.confirmModal.confirmDiscard({
      title: 'Leave Certificate Template Builder?',
      message: 'You have unsaved changes in this certificate template. Would you like to save as a draft or discard changes?',
      draftText: 'Save as Draft & Exit',
      discardText: 'Discard & Exit',
      cancelText: 'Continue Editing',
      onDraft: () => this.saveAsDraftAndExit(),
      onDiscard: () => this.router.navigate(['/certificates/templates'])
    });
  }

  private buildTemplatePayload(status: 'draft' | 'published'): Partial<CertificateTemplate> {
    const raw = this.detailsForm.getRawValue();
    const paperSize: CertificatePaperSize = raw.paperSize
      ? (raw.paperSize as StandardCertificatePaperSize)
      : (this.legacyCustomPaperSize() ? 'Custom' : 'A4');
    const orientation = (raw.orientation || 'landscape') as CertificateOrientation;
    const canvasConfig = paperSize === 'Custom' && this.legacyCustomCanvas()
      ? this.legacyCustomCanvas()!
      : (CANVAS_SIZE_MAP[paperSize]?.[orientation] || { widthPx: 3508, heightPx: 2480 });

    const layout = JSON.parse(JSON.stringify(this.slotLayout())) as CertificateSlotLayout;

    return {
      name: (raw.name || '').trim(),
      description: (raw.description || '').trim(),
      orientation,
      paperSize,
      canvas: {
        widthPx: canvasConfig.widthPx,
        heightPx: canvasConfig.heightPx,
        referenceDpi: 300
      },
      background: {
        fileUrl: this.backgroundUrl(),
        fileName: this.backgroundFileName(),
        mime: this.backgroundMime(),
        sizeBytes: this.backgroundSizeBytes()
      },
      slotLayout: layout,
      elements: buildCanvasElementsFromSlots(layout),
      status,
      creationStatus: status === 'published' ? 'saved' : 'draft',
      lastCompletedStep: this.currentStep() === 1 ? 'background-details' : this.currentStep() === 2 ? 'designer' : 'preview',
      previewThumbnail: this.backgroundUrl() && !this.isPdfArtwork() ? this.backgroundUrl() : ''
    };
  }

  private scrollTop() {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private scrollToFirstError() {
    if (typeof window === 'undefined') return;
    setTimeout(() => {
      const errorEl = document.querySelector(
        'input.border-rose-500, .border-rose-500, #form-error-banner, app-custom-select .border-rose-500'
      );
      if (errorEl) {
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 60);
  }
}

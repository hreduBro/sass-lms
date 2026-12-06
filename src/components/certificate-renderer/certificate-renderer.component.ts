import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  CertificateSlotLayout,
  CertificateSlotId,
  CertificateOrientation,
  CertificatePaperSize,
  CertificateCurriculumLevel,
  CURRICULUM_LEVEL_SAMPLES,
  CANVAS_SIZE_MAP,
  PLACEHOLDER_TOKENS,
  CertificatePictureElement
} from '../../models/certificate-template.model';

@Component({
  selector: 'app-certificate-renderer',
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="relative w-full overflow-hidden select-none transition-all"
      [class.rounded-sm]="!compact()"
      [class.shadow-2xl]="!compact()"
      [class.bg-white]="true"
      [class.text-slate-900]="true"
      [style.aspect-ratio]="aspectRatio()">

      <!-- Background Layer (Uploaded Artwork OR Plain Background per CT-04) -->
      @if (backgroundUrl() && !isPdfBackground()) {
        <img
          [src]="backgroundUrl()!"
          alt="Certificate Artwork"
          class="absolute inset-0 w-full h-full object-cover pointer-events-none"
          referrerpolicy="no-referrer" />
        <!-- Subtle readability veil when artwork is present -->
        <div class="absolute inset-0 bg-white/10 pointer-events-none"></div>
      } @else if (backgroundUrl() && isPdfBackground()) {
        <!-- Uploaded PDF Artwork Backdrop -->
        <div class="absolute inset-0 bg-[#fdfcf8] pointer-events-none">
          <div class="absolute inset-3 sm:inset-5 border-2 border-slate-300/80 pointer-events-none"></div>
          <div class="absolute inset-4 sm:inset-6 border border-slate-200 pointer-events-none"></div>
          @if (!compact()) {
            <div class="absolute top-2.5 right-3 px-2 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-mono flex items-center gap-1">
              <span class="material-symbols-outlined text-[11px]">picture_as_pdf</span>
              <span>PDF Artwork: {{ backgroundFileName() || 'background.pdf' }}</span>
            </div>
          }
        </div>
      } @else {
        <!-- CT-04: Plain Certificate Background when no artwork uploaded -->
        <div class="absolute inset-0 bg-[#fffefb] pointer-events-none">
          <div
            class="absolute border-slate-800/85 pointer-events-none"
            [class.inset-2]="compact()"
            [class.border-2]="compact()"
            [class.inset-4]="!compact()"
            [class.sm:inset-6]="!compact()"
            [class.border-[4px]]="!compact()">
          </div>
          <div
            class="absolute border-amber-600/55 pointer-events-none"
            [class.inset-3]="compact()"
            [class.border]="compact()"
            [class.inset-6]="!compact()"
            [class.sm:inset-8]="!compact()"
            [class.border]="!compact()">
          </div>
        </div>
      }

      <!-- Fixed 5-Slot Layout Content Container (CT-06 / CT-07) -->
      <div
        class="relative z-10 w-full h-full flex flex-col justify-between"
        [class.p-4]="compact()"
        [class.px-7]="!compact()"
        [class.py-6]="!compact()"
        [class.sm:px-12]="!compact()"
        [class.sm:py-9]="!compact()"
        [class.gap-1]="compact()"
        [class.gap-2]="!compact()">

        <!-- =============================================================== -->
        <!-- SLOT 1: HEADER (Logos + Eyebrow + Main Title)                   -->
        <!-- =============================================================== -->
        @if (interactive() || hasHeaderContent()) {
          <div
            (click)="onSlotClick('header', $event)"
            class="relative rounded-xl transition-all"
            [class.cursor-pointer]="interactive()"
            [class.px-3]="!compact()"
            [class.py-1.5]="!compact()"
            [class.ring-2]="interactive() && activeSlot() === 'header'"
            [class.ring-tenant-500]="interactive() && activeSlot() === 'header'"
            [class.bg-tenant-500/8]="interactive() && activeSlot() === 'header'"
            [class.hover:ring-1]="interactive() && activeSlot() !== 'header'"
            [class.hover:ring-tenant-400/70]="interactive() && activeSlot() !== 'header'">

            @if (interactive() && !compact()) {
              <span
                class="absolute -top-2.5 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shadow-2xs transition-opacity"
                [class.bg-tenant-500]="activeSlot() === 'header'"
                [class.text-white]="activeSlot() === 'header'"
                [class.bg-slate-800/75]="activeSlot() !== 'header'"
                [class.text-white/90]="activeSlot() !== 'header'"
                [class.opacity-100]="activeSlot() === 'header'"
                [class.opacity-70]="activeSlot() !== 'header'">
                Header Slot
              </span>
            }

            <div class="flex flex-col items-center space-y-1">
              <!-- Organisation Logo Picture Elements (CT-09) -->
              @if (slotLayout().header.logos.length > 0) {
                <div class="flex items-center justify-center flex-wrap gap-3 mb-0.5">
                  @for (logo of slotLayout().header.logos; track logo.id) {
                    <div class="flex flex-col items-center">
                      @if (logo.imageUrl) {
                        <img
                          [src]="logo.imageUrl"
                          [alt]="logo.label || 'Organisation Logo'"
                          class="object-contain"
                          [style.height.px]="getLogoHeightPx(logo)"
                          referrerpolicy="no-referrer" />
                      } @else if (interactive() && !compact()) {
                        <div class="px-2.5 py-1 rounded-lg border border-dashed border-rose-400 bg-rose-50/90 text-rose-700 text-[10px] font-semibold flex items-center gap-1">
                          <span class="material-symbols-outlined text-xs">image_not_supported</span>
                          <span>Upload logo image</span>
                        </div>
                      }
                      @if (logo.label && !compact()) {
                        <span class="text-[8px] font-semibold text-slate-500 mt-0.5">{{ logo.label }}</span>
                      }
                    </div>
                  }
                </div>
              }

              <!-- Eyebrow -->
              @if (slotLayout().header.eyebrow) {
                <div
                  class="w-full tracking-widest uppercase leading-snug"
                  [style.font-family]="slotLayout().header.eyebrowStyle.fontFamily"
                  [style.font-size.px]="scaleFont(slotLayout().header.eyebrowStyle.fontSizePt)"
                  [style.font-weight]="slotLayout().header.eyebrowStyle.bold ? '700' : '400'"
                  [style.font-style]="slotLayout().header.eyebrowStyle.italic ? 'italic' : 'normal'"
                  [style.text-decoration]="slotLayout().header.eyebrowStyle.underline ? 'underline' : 'none'"
                  [style.color]="slotLayout().header.eyebrowStyle.color"
                  [style.text-align]="slotLayout().header.eyebrowStyle.align">
                  {{ resolveInlineTokens(slotLayout().header.eyebrow!) }}
                </div>
              }

              <!-- Main Title -->
              @if (slotLayout().header.title) {
                <div
                  class="w-full leading-tight tracking-wide"
                  [style.font-family]="slotLayout().header.titleStyle.fontFamily"
                  [style.font-size.px]="scaleFont(slotLayout().header.titleStyle.fontSizePt)"
                  [style.font-weight]="slotLayout().header.titleStyle.bold ? '700' : '400'"
                  [style.font-style]="slotLayout().header.titleStyle.italic ? 'italic' : 'normal'"
                  [style.text-decoration]="slotLayout().header.titleStyle.underline ? 'underline' : 'none'"
                  [style.color]="slotLayout().header.titleStyle.color"
                  [style.text-align]="slotLayout().header.titleStyle.align">
                  {{ slotLayout().header.title }}
                </div>
              } @else if (interactive() && !compact()) {
                <span class="text-[11px] italic text-slate-400">Empty Header Slot (click to edit title or add logo)</span>
              }
            </div>
          </div>
        }

        <!-- =============================================================== -->
        <!-- SLOT 2: BODY / RECIPIENT                                        -->
        <!-- =============================================================== -->
        <div
          (click)="onSlotClick('body', $event)"
          class="relative rounded-xl transition-all"
          [class.cursor-pointer]="interactive()"
          [class.px-3]="!compact()"
          [class.py-1.5]="!compact()"
          [class.ring-2]="interactive() && activeSlot() === 'body'"
          [class.ring-tenant-500]="interactive() && activeSlot() === 'body'"
          [class.bg-tenant-500/8]="interactive() && activeSlot() === 'body'"
          [class.hover:ring-1]="interactive() && activeSlot() !== 'body'"
          [class.hover:ring-tenant-400/70]="interactive() && activeSlot() !== 'body'">

          @if (interactive() && !compact()) {
            <span
              class="absolute -top-2.5 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shadow-2xs"
              [class.bg-tenant-500]="activeSlot() === 'body'"
              [class.text-white]="activeSlot() === 'body'"
              [class.bg-slate-800/75]="activeSlot() !== 'body'"
              [class.text-white/90]="activeSlot() !== 'body'">
              Recipient & Body
            </span>
          }

          <div class="space-y-1">
            @if (slotLayout().body.leadIn) {
              <div
                class="w-full tracking-wider uppercase leading-snug"
                [style.font-family]="slotLayout().body.leadInStyle.fontFamily"
                [style.font-size.px]="scaleFont(slotLayout().body.leadInStyle.fontSizePt)"
                [style.font-weight]="slotLayout().body.leadInStyle.bold ? '700' : '400'"
                [style.font-style]="slotLayout().body.leadInStyle.italic ? 'italic' : 'normal'"
                [style.text-decoration]="slotLayout().body.leadInStyle.underline ? 'underline' : 'none'"
                [style.color]="slotLayout().body.leadInStyle.color"
                [style.text-align]="slotLayout().body.leadInStyle.align">
                {{ slotLayout().body.leadIn }}
              </div>
            }

            <!-- Recipient Name -->
            <div
              class="w-full leading-tight"
              [style.font-family]="slotLayout().body.recipientStyle.fontFamily"
              [style.font-size.px]="scaleFont(slotLayout().body.recipientStyle.fontSizePt)"
              [style.font-weight]="slotLayout().body.recipientStyle.bold ? '700' : '400'"
              [style.font-style]="slotLayout().body.recipientStyle.italic ? 'italic' : 'normal'"
              [style.text-decoration]="slotLayout().body.recipientStyle.underline ? 'underline' : 'none'"
              [style.color]="slotLayout().body.recipientStyle.color"
              [style.text-align]="slotLayout().body.recipientStyle.align">
              {{ getTokenDisplay('{{trainee_name}}') }}
            </div>

            <!-- Optional Grade / Score -->
            @if (slotLayout().body.showGrade) {
              <div
                class="w-full leading-snug pt-0.5"
                [style.font-family]="slotLayout().body.gradeStyle.fontFamily"
                [style.font-size.px]="scaleFont(slotLayout().body.gradeStyle.fontSizePt)"
                [style.font-weight]="slotLayout().body.gradeStyle.bold ? '700' : '400'"
                [style.font-style]="slotLayout().body.gradeStyle.italic ? 'italic' : 'normal'"
                [style.text-decoration]="slotLayout().body.gradeStyle.underline ? 'underline' : 'none'"
                [style.color]="slotLayout().body.gradeStyle.color"
                [style.text-align]="slotLayout().body.gradeStyle.align">
                {{ getTokenDisplay('{{grade}}') }}
              </div>
            }
          </div>
        </div>

        <!-- =============================================================== -->
        <!-- SLOT 3: FIXED CURRICULUM NAME BLOCK (CT-08 — Non-Removable)     -->
        <!-- =============================================================== -->
        <div
          (click)="onSlotClick('curriculum_block', $event)"
          class="relative rounded-xl transition-all"
          [class.cursor-pointer]="interactive()"
          [class.px-3]="!compact()"
          [class.py-2]="!compact()"
          [class.ring-2]="interactive() && activeSlot() === 'curriculum_block'"
          [class.ring-tenant-500]="interactive() && activeSlot() === 'curriculum_block'"
          [class.bg-tenant-500/10]="interactive() && activeSlot() === 'curriculum_block'"
          [class.ring-1]="interactive() && activeSlot() !== 'curriculum_block'"
          [class.ring-sky-400/50]="interactive() && activeSlot() !== 'curriculum_block'"
          [class.bg-sky-50/40]="interactive() && activeSlot() !== 'curriculum_block'">

          @if (interactive() && !compact()) {
            <span
              class="absolute -top-2.5 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shadow-2xs flex items-center gap-1"
              [class.bg-tenant-500]="activeSlot() === 'curriculum_block'"
              [class.text-white]="activeSlot() === 'curriculum_block'"
              [class.bg-sky-700]="activeSlot() !== 'curriculum_block'"
              [class.text-white]="activeSlot() !== 'curriculum_block'">
              <span class="material-symbols-outlined text-[10px]">lock</span>
              <span>Curriculum Name Block • Fixed</span>
            </span>
          }

          <div class="space-y-1">
            @if (slotLayout().curriculumBlock.leadInText) {
              <div
                class="w-full leading-snug"
                [style.font-family]="slotLayout().curriculumBlock.leadInStyle.fontFamily"
                [style.font-size.px]="scaleFont(slotLayout().curriculumBlock.leadInStyle.fontSizePt)"
                [style.font-weight]="slotLayout().curriculumBlock.leadInStyle.bold ? '700' : '400'"
                [style.font-style]="slotLayout().curriculumBlock.leadInStyle.italic ? 'italic' : 'normal'"
                [style.text-decoration]="slotLayout().curriculumBlock.leadInStyle.underline ? 'underline' : 'none'"
                [style.color]="slotLayout().curriculumBlock.leadInStyle.color"
                [style.text-align]="slotLayout().curriculumBlock.leadInStyle.align">
                {{ slotLayout().curriculumBlock.leadInText }}
              </div>
            }

            <!-- Resolved Curriculum Name (Course / Phase / Plan) -->
            <div
              class="w-full leading-tight"
              [style.font-family]="slotLayout().curriculumBlock.nameStyle.fontFamily"
              [style.font-size.px]="scaleFont(slotLayout().curriculumBlock.nameStyle.fontSizePt)"
              [style.font-weight]="slotLayout().curriculumBlock.nameStyle.bold ? '700' : '400'"
              [style.font-style]="slotLayout().curriculumBlock.nameStyle.italic ? 'italic' : 'normal'"
              [style.text-decoration]="slotLayout().curriculumBlock.nameStyle.underline ? 'underline' : 'none'"
              [style.color]="slotLayout().curriculumBlock.nameStyle.color"
              [style.text-align]="slotLayout().curriculumBlock.nameStyle.align">
              {{ resolvedCurriculumDisplay() }}
            </div>

            @if (slotLayout().curriculumBlock.trailingText) {
              <div
                class="w-full leading-snug"
                [style.font-family]="slotLayout().curriculumBlock.leadInStyle.fontFamily"
                [style.font-size.px]="scaleFont(slotLayout().curriculumBlock.leadInStyle.fontSizePt)"
                [style.font-weight]="slotLayout().curriculumBlock.leadInStyle.bold ? '700' : '400'"
                [style.font-style]="slotLayout().curriculumBlock.leadInStyle.italic ? 'italic' : 'normal'"
                [style.color]="slotLayout().curriculumBlock.leadInStyle.color"
                [style.text-align]="slotLayout().curriculumBlock.leadInStyle.align">
                {{ slotLayout().curriculumBlock.trailingText }}
              </div>
            }
          </div>
        </div>

        <!-- =============================================================== -->
        <!-- SLOT 4: SIGNATURE ROW (Picture Elements + Authority Dates)      -->
        <!-- =============================================================== -->
        @if (interactive() || hasSignatureRowContent()) {
          <div
            (click)="onSlotClick('signatures', $event)"
            class="relative rounded-xl transition-all"
            [class.cursor-pointer]="interactive()"
            [class.px-3]="!compact()"
            [class.py-2]="!compact()"
            [class.ring-2]="interactive() && activeSlot() === 'signatures'"
            [class.ring-tenant-500]="interactive() && activeSlot() === 'signatures'"
            [class.bg-tenant-500/8]="interactive() && activeSlot() === 'signatures'"
            [class.hover:ring-1]="interactive() && activeSlot() !== 'signatures'"
            [class.hover:ring-tenant-400/70]="interactive() && activeSlot() !== 'signatures'">

            @if (interactive() && !compact()) {
              <span
                class="absolute -top-2.5 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shadow-2xs"
                [class.bg-tenant-500]="activeSlot() === 'signatures'"
                [class.text-white]="activeSlot() === 'signatures'"
                [class.bg-slate-800/75]="activeSlot() !== 'signatures'"
                [class.text-white/90]="activeSlot() !== 'signatures'">
                Signature Row
              </span>
            }

            @if (hasSignatureRowContent()) {
              <div class="flex items-end justify-around gap-4 flex-wrap">
                <!-- Issue Date Column -->
                @if (slotLayout().signatures.showIssueDate) {
                  <div class="flex flex-col items-center min-w-[90px] max-w-[160px]">
                    <span
                      class="leading-tight pb-1"
                      [style.font-family]="slotLayout().signatures.labelStyle.fontFamily"
                      [style.font-size.px]="scaleFont(slotLayout().signatures.labelStyle.fontSizePt + 1)"
                      [style.font-weight]="slotLayout().signatures.labelStyle.bold ? '700' : '400'"
                      [style.color]="slotLayout().signatures.labelStyle.color">
                      {{ getTokenDisplay('{{issue_date}}') }}
                    </span>
                    <div class="w-full border-t border-slate-400/70 pt-1 text-center">
                      <span
                        class="uppercase tracking-wider block leading-tight opacity-75"
                        [style.font-family]="slotLayout().signatures.labelStyle.fontFamily"
                        [style.font-size.px]="scaleFont(Math.max(7, slotLayout().signatures.labelStyle.fontSizePt - 2))"
                        [style.color]="slotLayout().signatures.labelStyle.color">
                        {{ slotLayout().signatures.issueDateLabel || 'Date of Issuance' }}
                      </span>
                    </div>
                  </div>
                }

                <!-- Completion Date Column -->
                @if (slotLayout().signatures.showCompletionDate) {
                  <div class="flex flex-col items-center min-w-[90px] max-w-[160px]">
                    <span
                      class="leading-tight pb-1"
                      [style.font-family]="slotLayout().signatures.labelStyle.fontFamily"
                      [style.font-size.px]="scaleFont(slotLayout().signatures.labelStyle.fontSizePt + 1)"
                      [style.font-weight]="slotLayout().signatures.labelStyle.bold ? '700' : '400'"
                      [style.color]="slotLayout().signatures.labelStyle.color">
                      {{ getTokenDisplay('{{completion_date}}') }}
                    </span>
                    <div class="w-full border-t border-slate-400/70 pt-1 text-center">
                      <span
                        class="uppercase tracking-wider block leading-tight opacity-75"
                        [style.font-family]="slotLayout().signatures.labelStyle.fontFamily"
                        [style.font-size.px]="scaleFont(Math.max(7, slotLayout().signatures.labelStyle.fontSizePt - 2))"
                        [style.color]="slotLayout().signatures.labelStyle.color">
                        {{ slotLayout().signatures.completionDateLabel || 'Completion Date' }}
                      </span>
                    </div>
                  </div>
                }

                <!-- Signature Picture Elements (CT-09) -->
                @for (sig of slotLayout().signatures.items; track sig.id) {
                  <div class="flex flex-col items-center min-w-[100px] max-w-[190px]">
                    @if (sig.imageUrl) {
                      <img
                        [src]="sig.imageUrl"
                        [alt]="sig.label || 'Authorized Signature'"
                        class="object-contain mb-0.5"
                        [style.height.px]="getSignatureHeightPx(sig)"
                        referrerpolicy="no-referrer" />
                    } @else if (!compact()) {
                      <div class="px-2 py-1 mb-1 rounded border border-dashed border-rose-400 bg-rose-50/90 text-rose-700 text-[9px] font-semibold flex items-center gap-1">
                        <span class="material-symbols-outlined text-xs">draw</span>
                        <span>Upload signature</span>
                      </div>
                    }
                    <div class="w-full border-t border-slate-400/70 pt-1 text-center">
                      @if (sig.label) {
                        <span
                          class="block leading-tight"
                          [style.font-family]="slotLayout().signatures.labelStyle.fontFamily"
                          [style.font-size.px]="scaleFont(Math.max(7, slotLayout().signatures.labelStyle.fontSizePt - 1))"
                          [style.font-weight]="slotLayout().signatures.labelStyle.bold ? '700' : '400'"
                          [style.font-style]="slotLayout().signatures.labelStyle.italic ? 'italic' : 'normal'"
                          [style.color]="slotLayout().signatures.labelStyle.color">
                          {{ sig.label }}
                        </span>
                      } @else if (!compact()) {
                        <span class="text-[8px] uppercase tracking-wider text-slate-400">Authorized Signature</span>
                      }
                    </div>
                  </div>
                }

                <!-- Optional Trainer Name Column -->
                @if (slotLayout().signatures.showTrainerName) {
                  <div class="flex flex-col items-center min-w-[90px] max-w-[160px]">
                    <span
                      class="leading-tight pb-1"
                      [style.font-family]="slotLayout().signatures.labelStyle.fontFamily"
                      [style.font-size.px]="scaleFont(slotLayout().signatures.labelStyle.fontSizePt + 1)"
                      [style.font-weight]="slotLayout().signatures.labelStyle.bold ? '700' : '400'"
                      [style.color]="slotLayout().signatures.labelStyle.color">
                      {{ getTokenDisplay('{{trainer_name}}') }}
                    </span>
                    <div class="w-full border-t border-slate-400/70 pt-1 text-center">
                      <span
                        class="uppercase tracking-wider block leading-tight opacity-75"
                        [style.font-family]="slotLayout().signatures.labelStyle.fontFamily"
                        [style.font-size.px]="scaleFont(Math.max(7, slotLayout().signatures.labelStyle.fontSizePt - 2))"
                        [style.color]="slotLayout().signatures.labelStyle.color">
                        {{ slotLayout().signatures.trainerNameLabel || 'Lead Instructor' }}
                      </span>
                    </div>
                  </div>
                }
              </div>
            } @else if (interactive() && !compact()) {
              <div class="py-2 text-center text-[11px] italic text-amber-700/90 flex items-center justify-center gap-1.5">
                <span class="material-symbols-outlined text-sm">draw</span>
                <span>Signature Row empty — click to add signature images or dates</span>
              </div>
            }
          </div>
        }

        <!-- =============================================================== -->
        <!-- SLOT 5: FOOTER & VERIFICATION                                   -->
        <!-- =============================================================== -->
        @if (interactive() || hasFooterContent()) {
          <div
            (click)="onSlotClick('footer', $event)"
            class="relative rounded-xl transition-all"
            [class.cursor-pointer]="interactive()"
            [class.px-3]="!compact()"
            [class.py-1.5]="!compact()"
            [class.ring-2]="interactive() && activeSlot() === 'footer'"
            [class.ring-tenant-500]="interactive() && activeSlot() === 'footer'"
            [class.bg-tenant-500/8]="interactive() && activeSlot() === 'footer'"
            [class.hover:ring-1]="interactive() && activeSlot() !== 'footer'"
            [class.hover:ring-tenant-400/70]="interactive() && activeSlot() !== 'footer'">

            @if (interactive() && !compact()) {
              <span
                class="absolute -top-2.5 left-2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider shadow-2xs"
                [class.bg-tenant-500]="activeSlot() === 'footer'"
                [class.text-white]="activeSlot() === 'footer'"
                [class.bg-slate-800/75]="activeSlot() !== 'footer'"
                [class.text-white/90]="activeSlot() !== 'footer'">
                Footer Slot
              </span>
            }

            @if (hasFooterContent()) {
              <div class="flex items-center justify-between gap-3">
                <div
                  class="flex-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 leading-snug"
                  [class.justify-start]="slotLayout().footer.style.align === 'left'"
                  [class.justify-center]="slotLayout().footer.style.align === 'center'"
                  [class.justify-end]="slotLayout().footer.style.align === 'right'"
                  [style.font-family]="slotLayout().footer.style.fontFamily"
                  [style.font-size.px]="scaleFont(slotLayout().footer.style.fontSizePt)"
                  [style.font-weight]="slotLayout().footer.style.bold ? '700' : '400'"
                  [style.font-style]="slotLayout().footer.style.italic ? 'italic' : 'normal'"
                  [style.color]="slotLayout().footer.style.color">

                  @if (slotLayout().footer.showSerial) {
                    <span>{{ getTokenDisplay('{{certificate_serial}}') }}</span>
                  }
                  @if (slotLayout().footer.showLmsName) {
                    <span>{{ getTokenDisplay('{{lms_name}}') }}</span>
                  }
                  @if (slotLayout().footer.showOrganizationName) {
                    <span>{{ getTokenDisplay('{{organization_name}}') }}</span>
                  }
                  @if (slotLayout().footer.customNote) {
                    <span>{{ slotLayout().footer.customNote }}</span>
                  }
                </div>

                @if (slotLayout().footer.showVerificationQr && !compact()) {
                  <div class="shrink-0 bg-white p-1 rounded border border-slate-200 shadow-2xs flex items-center justify-center">
                    <span class="material-symbols-outlined text-slate-900 text-xl leading-none">qr_code_2</span>
                  </div>
                }
              </div>
            } @else if (interactive() && !compact()) {
              <div class="py-1 text-center text-[10px] italic text-slate-400">
                Footer Slot empty (collapses automatically if left unused)
              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class CertificateRendererComponent {
  readonly Math = Math;

  slotLayout = input.required<CertificateSlotLayout>();
  orientation = input<CertificateOrientation>('landscape');
  paperSize = input<CertificatePaperSize>('A4');
  backgroundUrl = input<string | undefined>('');
  backgroundMime = input<string | undefined>('');
  backgroundFileName = input<string | undefined>('');

  // Rendering & interactive designer modes
  sampleMode = input<boolean>(true);
  previewLevel = input<CertificateCurriculumLevel>('course');
  resolvedCurriculumName = input<string | undefined>(undefined);
  interactive = input<boolean>(false);
  activeSlot = input<CertificateSlotId | null>(null);
  compact = input<boolean>(false);

  slotSelected = output<CertificateSlotId>();

  isPdfBackground = computed(() => {
    const mime = (this.backgroundMime() || '').toLowerCase();
    const url = (this.backgroundUrl() || '').toLowerCase();
    const name = (this.backgroundFileName() || '').toLowerCase();
    return mime === 'application/pdf' || url.startsWith('data:application/pdf') || name.endsWith('.pdf');
  });

  aspectRatio = computed(() => {
    const dims = CANVAS_SIZE_MAP[this.paperSize()]?.[this.orientation()] || { widthPx: 3508, heightPx: 2480 };
    return `${dims.widthPx} / ${dims.heightPx}`;
  });

  hasHeaderContent = computed(() => {
    const h = this.slotLayout().header;
    return !!(h.title?.trim() || h.eyebrow?.trim() || (h.logos && h.logos.length > 0));
  });

  hasSignatureRowContent = computed(() => {
    const s = this.slotLayout().signatures;
    return !!(
      (s.items && s.items.length > 0) ||
      s.showIssueDate ||
      s.showCompletionDate ||
      s.showTrainerName
    );
  });

  hasFooterContent = computed(() => {
    const f = this.slotLayout().footer;
    return !!(
      f.showSerial ||
      f.showVerificationQr ||
      f.showLmsName ||
      f.showOrganizationName ||
      f.customNote?.trim()
    );
  });

  resolvedCurriculumDisplay = computed(() => {
    if (!this.sampleMode()) {
      return '{{curriculum_name}}';
    }
    const explicit = this.resolvedCurriculumName()?.trim();
    if (explicit) {
      return explicit;
    }
    return CURRICULUM_LEVEL_SAMPLES[this.previewLevel()].sample;
  });

  onSlotClick(slotId: CertificateSlotId, event: MouseEvent) {
    if (!this.interactive()) return;
    event.stopPropagation();
    this.slotSelected.emit(slotId);
  }

  scaleFont(pt: number): number {
    const factor = this.compact() ? 0.34 : 0.78;
    return Math.max(this.compact() ? 5 : 8, Math.round(pt * factor));
  }

  getLogoHeightPx(logo: CertificatePictureElement): number {
    const base = logo.size === 'sm' ? 28 : logo.size === 'lg' ? 54 : 40;
    return this.compact() ? Math.round(base * 0.42) : base;
  }

  getSignatureHeightPx(sig: CertificatePictureElement): number {
    const base = sig.size === 'sm' ? 26 : sig.size === 'lg' ? 50 : 36;
    return this.compact() ? Math.round(base * 0.42) : base;
  }

  getTokenDisplay(tokenKey: string): string {
    if (!this.sampleMode()) {
      return tokenKey;
    }
    const def = PLACEHOLDER_TOKENS.find(t => t.key === tokenKey);
    return def?.sampleValue || tokenKey;
  }

  resolveInlineTokens(text: string): string {
    if (!text) return '';
    if (!this.sampleMode()) return text;
    let out = text;
    for (const tok of PLACEHOLDER_TOKENS) {
      if (out.includes(tok.key)) {
        out = out.split(tok.key).join(tok.sampleValue);
      }
    }
    return out;
  }
}

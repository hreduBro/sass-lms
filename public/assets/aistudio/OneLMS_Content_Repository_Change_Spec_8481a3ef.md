# OneLMS — Content Repository: Change Specification

**Version 1.0**
**For:** frontend development
**Scope:** changes to the **existing** Content Repository — how content creation is reached, the shared basic-information step, and the per-type creation flows that follow it.
**Related:** `OneLMS_Course_Change_Spec.md`, `OneLMS_Offline_Training_Change_Spec.md`, `OneLMS_Certificate_Change_Spec.md` (sibling change sets).

---

## 1. Change Summary

| ID | Area | Change | Type |
|---|---|---|---|
| **CR-01** | Navigation | **Create Content** becomes a nav dropdown, one entry per content kind | Modify |
| **CR-02** | Step 1 — basic information | Remove the **thumbnail** field | Remove |
| **CR-03** | Step 1 — basic information | **Description** becomes mandatory | Modify |
| **CR-04** | Step 1 — basic information | **Family** and **Type** become required | Modify |
| **CR-05** | Step 3 — file-based types | Reading, Audio, Video and Embedded link follow one flow: **upload → sharing → save** | Modify |
| **CR-06** | Step 3 — assessment | **Manual** or **system** marking; manual splits into **within system** and **outside system**, with a print option | Add |
| **CR-07** | Step 3 — question bank | **Single add** and **bulk upload** | Add |

---

## 2. CR-01 · Creating Content from the Navigation

**Create Content** moves into the navigation bar as a dropdown. The user picks the kind of content first, and the create flow opens already knowing what is being made.

### Dropdown entries

| # | Entry | Opens |
|---|---|---|
| 1 | **Audio** | Audio create flow |
| 2 | **Video** | Video create flow |
| 3 | **Reading content** | Reading create flow |
| 4 | **Quiz** | Assessment create flow (CR-06) |
| 5 | **Question Bank** | Question bank create flow (CR-07) |

- Selecting an entry opens the create flow at **Step 1 — Basic Information**, with the content kind already set and not changeable from inside the flow.
- The repository grid keeps its own **Create Content** button; it offers the same five choices.

> ⚠️ **Two naming gaps in the change request — confirm both.**
>
> 1. **Embedded link is missing from the dropdown.** It appears in the step-3 list with its own flow, but not in the five nav entries. Either it is a sixth entry, or it is a *type* selected inside the Reading content flow. The spec below treats it as a **sixth dropdown entry**, since it has its own flow.
> 2. **"Quiz" in the dropdown, "Assessment" in the flow.** These are the same thing under two names. Pick one and use it in the nav, the flow heading, the grid filter and the repository card. **"Assessment"** matches the rest of the system — course, offline training and plan all call it that.

---

## 3. Step 1 — Basic Information *(shared by every content kind)*

One step, the same for all six kinds, with three changes.

| # | Field | Before | After |
|---|---|---|---|
| 1 | **Title** | Mandatory | **Unchanged** |
| 2 | **Description** | Optional | **CR-03** Mandatory · ⚠️ confirm a character limit; 500 matches the course module |
| 3 | **Thumbnail** | Upload control | **CR-02** Removed entirely |
| 4 | **Family** | Optional | **CR-04** Required |
| 5 | **Type** | Optional | **CR-04** Required |
| 6 | **Content kind** | — | Set by the nav entry chosen in CR-01; displayed, not editable |

### CR-02 · Remove the thumbnail

- Delete the thumbnail upload from Step 1.
- Remove the thumbnail from the repository grid card; cards fall back to a type icon — audio, video, document, link, assessment, question bank.

### CR-03 · Description mandatory

- The user cannot continue past Step 1 with the description empty.
- Live character counter, matching the course module.

### CR-04 · Family and Type required

- Both become required before Step 1 can be completed.
- ⚠️ **Confirm the relationship between the two and the content kind chosen in the nav.** Three questions:
  - Is **Type** filtered by **Family**, so picking a family narrows the type list?
  - Is either of them narrowed by the **content kind** already chosen in the nav — if the user picked Audio, should Type offer only audio types?
  - Where do both lists come from — the Config module, as with course category?

---

## 4. CR-05 · Step 3 — File-based Content

Four kinds share one flow. After Step 1, the user goes straight to upload.

```
Step 1 Basic information  →  Step 2 Upload  →  Step 3 Sharing  →  Save
```

| Kind | What is uploaded |
|---|---|
| **Reading content** | PDF, document or other readable file |
| **Audio** | Audio file |
| **Video** | Video file |
| **Embedded link** | ⚠️ A **URL**, not a file — see below |

### Upload step

| Field | Control | Mandatory |
|---|---|---|
| **File** | Upload, with progress | ✅ |
| **Duration** | Auto-read where the format carries it — audio and video | — |
| **Downloadable** | Toggle | ❌ |

- Accepted formats and size caps are set **per kind**. ⚠️ Confirm each — a video cap and a PDF cap should not be the same number.
- A failed or incomplete upload blocks save; the content item is not created half-made.

### Sharing step

- Existing sharing behaviour, unchanged by this change set.

> ⚠️ **Embedded link does not upload a file.** The change request lists it as "upload file > sharing > save", but an embedded link is a **URL** — YouTube, Vimeo, an external document. Its step 2 should be a **URL field** with format validation and a preview, not an upload control. Confirm; the spec assumes URL.

---

## 5. CR-06 · Step 3 — Assessment

The assessment flow branches on how it is marked, and then on where it is taken.

```
                        ┌─ System marking ─────────────► as today (auto-graded)
Step 1 Basic info ──────┤
                        └─ Manual marking ──┬─ Taken within the system ──► as today
                                            │
                                            └─ Taken outside the system ─► build questions
                                                                           → print
                                                                           → marks entered later
```

### Marking method — first choice

| Option | Behaviour |
|---|---|
| **System marking** | The system marks the assessment automatically. Flow unchanged from today. |
| **Manual marking** | An instructor marks it. A second choice follows. |

### Where it is taken — shown only for manual marking

| Option | Behaviour |
|---|---|
| **Taken within the system** | **Unchanged from today.** The trainee answers on screen; an instructor grades the submission. |
| **Taken outside the system** | **New.** The assessment is sat on paper. See below. |

### Taken outside the system

1. The user **builds the questions** in the system, using the existing question authoring.
2. The system provides a **Print** action, producing a printable question paper.
3. The assessment is sat on paper, away from the system.
4. **Marks are entered afterwards** — manually or by bulk upload.

**Rules**

- The print output needs a defined layout. ⚠️ Confirm what it carries: question paper only, or a separate answer sheet; whether it shows marks per question; whether it carries the organisation logo, the training name and a candidate name line.
- An outside-system assessment has **no trainee-facing screen** — the trainee never sees it in the learning player, so it must not appear there.
- Mark entry is where this connects to delivery: an outside-system assessment attached to an offline training is marked through the instructor's **Upload mark sheet** action (`OneLMS_Offline_Training_Change_Spec.md` OT-14).

> ⚠️ **Confirm where marks are entered for an outside-system assessment that is *not* attached to an offline training.** If such an assessment can sit inside an online course, there is currently no screen through which anyone enters the marks. Either outside-system assessments are restricted to offline training, or the repository needs a mark-entry screen of its own.

> ⚠️ **System marking plus taken outside the system is a contradiction** — the system cannot auto-mark a paper sitting. The second choice correctly appears only under manual marking. Make sure the UI never offers it under system marking.

---

## 6. CR-07 · Step 3 — Question Bank

Questions are added one at a time or in bulk.

| Route | Behaviour |
|---|---|
| **Single add** | A form for one question — add, save, repeat |
| **Bulk upload** | A spreadsheet of questions uploaded in one go |

### Single add

| Field | Control | Mandatory |
|---|---|---|
| **Question text** | Text area | ✅ |
| **Question type** | Select | ✅ — **Multiple choice** confirmed; ⚠️ others unstated, see below |
| **Options** | Repeatable list | ✅ for multiple choice |
| **Correct answer** | Selection from the options | ✅ for multiple choice |
| **Marks** | Numeric | ⚠️ Confirm whether marks sit on the question or on the assessment |

### Bulk upload

- A **downloadable template** defines the columns; the user fills it and uploads.
- The system **validates every row** and shows a preview before committing: rows ready, rows with errors, rows already in the bank.
- Each error row states its reason — missing question text, no correct answer marked, option count out of range, duplicate.
- Error rows are **downloadable** for correction and re-upload.
- **Only valid rows commit.** A file is never partially imported.
- This is the same preview-and-error-row pattern used for batch assignment in offline training and plan onboarding — reuse that component.

> ⚠️ **The change request is cut off at "based on multiple choice,".** Multiple choice is confirmed; everything after it is missing. Before this screen can be built, confirm:
>
> - **Which other question types** the bank holds — true/false, single select, multi-select, short answer, descriptive, matching?
> - **Whether bulk upload supports all of them**, or only multiple choice, with the rest added one at a time. A single spreadsheet template covering free-text and matching questions is awkward; restricting bulk upload to multiple choice is a reasonable first cut.
> - **The bulk template's columns**, once the type list is settled.

---

## 7. Validation

**Blocking before save**

- Title empty.
- **Description empty** (CR-03).
- **Family not selected** (CR-04).
- **Type not selected** (CR-04).
- **No file uploaded**, for Reading, Audio or Video (CR-05).
- **An upload that failed or is still in progress** (CR-05).
- **A file that is not an accepted format, or over the size cap** (CR-05).
- **No URL entered, or a malformed URL**, for Embedded link (CR-05).
- **Marking method not selected**, for Assessment (CR-06).
- **Manual marking selected with no choice of where it is taken** (CR-06).
- **Outside-system assessment with no questions added** (CR-06).
- **A question with no correct answer marked**, for multiple choice (CR-07).
- **A bulk upload with unresolved error rows** (CR-07).

**Warnings**

- An uploaded file is unusually large and may be slow on mobile data (CR-05).
- An embedded link points at a host that may be blocked for some trainees (CR-05).
- A question bank saved with very few questions (CR-07).

---

## 8. Open Items — confirm before build

1. **The question types the bank holds** (CR-07) — the change request is cut off after multiple choice. **This blocks the question bank screen.**
2. **Whether bulk upload covers every question type** or multiple choice only (CR-07).
3. **Embedded link — dropdown entry or a type inside Reading content** (CR-01)? The spec assumes a sixth dropdown entry.
4. **"Quiz" or "Assessment"** (CR-01) — pick one name and use it everywhere. Recommendation: Assessment.
5. **Embedded link takes a URL, not a file upload** (CR-05) — confirm.
6. **Accepted formats and size caps per content kind** (CR-05).
7. **Description character limit** (CR-03) — 500, to match the course module?
8. **How Family, Type and content kind relate** (CR-04) — is Type filtered by Family, and is either narrowed by the kind picked in the nav? Where do both lists come from?
9. **The printed question paper's layout** (CR-06) — question paper only or answer sheet too, marks shown, logo and candidate line.
10. **Mark entry for an outside-system assessment not attached to an offline training** (CR-06) — restrict to offline training, or build a mark-entry screen here?
11. **Do marks sit on the question or on the assessment** (CR-07)?

---

*End of content repository change specification v1.0. Every item from the change request is carried above with an ID; items marked ⚠️ need a decision before the affected screen can be built. CR-07 is the blocking one — the change request ends mid-sentence on question types.*

# OneLMS — Content Repository: Change Specification

**Version 2.0** · replaces v1.0 entirely. IDs are re-issued; discard the previous file.
**For:** frontend development
**Scope:** how content creation is reached, the per-kind listing pages, the shared basic-information step, and the create flow for each content kind.
**Related:** `OneLMS_Course_Change_Spec.md` (v1.1 + v1.2), `OneLMS_Offline_Training_Change_Spec.md`, `OneLMS_Certificate_Change_Spec.md`.

---

## 1. Change Summary

| ID | Area | Change | Type |
|---|---|---|---|
| **CR-01** | Navigation | **Create Content** becomes a nav dropdown, one entry per content kind | Modify |
| **CR-02** | Per-kind pages | Each entry opens a **listing of existing content of that kind, plus a Create New button** | **Add — structural** |
| **CR-03** | Step 1 | Remove the **thumbnail** field | Remove |
| **CR-04** | Step 1 | **Description** becomes mandatory | Modify |
| **CR-05** | Step 1 | **Family** and **Type** become required | Modify |
| **CR-06** | Create flow | Reading, Audio and Video: basic info → **upload file** → sharing → save | Modify |
| **CR-07** | Create flow | Embedded link: basic info → **upload link** → sharing → save | Modify |
| **CR-08** | Create flow | Assessment: **system marking** or **manual marking**, manual splitting into within / outside the system | Add |
| **CR-09** | Create flow | Assessment question authoring — **three question types**, answers, duration, attempts, pass mark | Add |
| **CR-10** | Create flow | Question Bank: **single add** and **bulk upload** | Add |

---

## 2. CR-01 · The Navigation Dropdown

**Create Content** sits in the navigation bar as a dropdown. The user picks the kind of content first.

| # | Entry |
|---|---|
| 1 | **Audio** |
| 2 | **Video** |
| 3 | **Reading content** |
| 4 | **Quiz** |
| 5 | **Question Bank** |

Selecting an entry opens that kind's **listing page** (CR-02) — not the create flow directly.

> ⚠️ **Two naming gaps, both carried over from the previous round and still unanswered.**
>
> 1. **Embedded link is missing from the dropdown.** It has its own create flow (CR-07) but no nav entry. The spec below treats it as a **sixth entry**.
> 2. **"Quiz" in the nav, "Assessment" everywhere else.** Course, offline training and plan all say *Assessment*. Pick one word. Recommendation: **Assessment**.

---

## 3. CR-02 · Per-Kind Listing Pages

This is the structural change. Each content kind now has its own page, and creation starts from there.

```
Nav → Create Content ▾ → Audio
                           ↓
            ┌──────────────────────────────────┐
            │  Audio                [+ Create New]  │
            │  ──────────────────────────────  │
            │  ▸ Field safety briefing   2m 10s │
            │  ▸ Counselling example     5m 44s │
            │  ▸ Protocol update note    1m 30s │
            └──────────────────────────────────┘
                           ↓  Create New
                     Step 1 Basic information
                           ↓
                     Step 2 (kind-specific)
                           ↓
                     Step 3 Sharing  →  Save
```

### The listing page

| Element | Behaviour |
|---|---|
| **Heading** | The content kind — *Audio*, *Video*, *Reading content*, *Assessment*, *Question Bank* |
| **List** | Existing content **of that kind only** |
| **Create New** | Top-right. Opens the create flow with the kind already set |
| **Search and filter** | Reuse the repository grid's existing controls |
| **Row actions** | Reuse the repository grid's existing actions — view, edit, share, retire |
| **Empty state** | *"No [kind] content yet."* with **Create New** still available |

- The kind is **fixed** once the flow opens from that page, and is displayed but not editable inside the flow.
- Use the same list component as the main repository grid, pre-filtered by kind, rather than building five new lists.

> ⚠️ **Confirm what happens to the main repository grid.** With five or six per-kind pages, is there still a single grid showing everything? Recommendation: keep it — a user who wants to find content without knowing its kind needs one place to search. The per-kind pages then become filtered views of it.

---

## 4. Step 1 — Basic Information *(shared by every kind)*

| # | Field | Before | After |
|---|---|---|---|
| 1 | **Title** | Mandatory | Unchanged |
| 2 | **Description** | Optional | **CR-04** Mandatory · live character counter · ⚠️ confirm the limit; 500 matches the course module |
| 3 | **Thumbnail** | Upload control | **CR-03** Removed entirely |
| 4 | **Family** | Optional | **CR-05** Required |
| 5 | **Type** | Optional | **CR-05** Required |
| 6 | **Content kind** | — | Set by the listing page the flow was opened from; displayed, not editable |

### CR-03 · Remove the thumbnail

- Delete the thumbnail upload from Step 1.
- Remove the thumbnail from the listing rows and the repository grid card; fall back to a **type icon** — audio, video, document, link, assessment, question bank.

### CR-04 · Description mandatory

- Step 1 cannot be completed with the description empty.

### CR-05 · Family and Type required

- Both must be set before Step 1 can be completed.

> ⚠️ **Confirm how Family, Type and the content kind relate.**
> - Is **Type** filtered by **Family**?
> - Is either narrowed by the **kind** already chosen — if the user is in Audio, should Type offer only audio types?
> - Where do both lists come from — the Config module, as with course category?

---

## 5. CR-06 · Reading Content, Audio and Video

Three kinds, one flow.

```
Step 1 Basic information  →  Step 2 Upload file  →  Step 3 Sharing  →  Save
```

### Step 2 — Upload file

| Field | Control | Mandatory |
|---|---|---|
| **File** | Upload, with progress | ✅ |
| **Duration** | Read automatically from the file — audio and video | — |
| **Downloadable** | Toggle | ❌ |

- Accepted formats and size caps are set **per kind**. ⚠️ Confirm each — a video cap and a PDF cap should not be the same number.
- A failed or incomplete upload blocks save. The content item is never created half-made.

### Step 3 — Sharing

- Existing sharing behaviour, unchanged.

---

## 6. CR-07 · Embedded Link

Same shape, but Step 2 takes a **link**, not a file.

```
Step 1 Basic information  →  Step 2 Upload link  →  Step 3 Sharing  →  Save
```

| Field | Control | Mandatory |
|---|---|---|
| **Link** | URL field | ✅ |
| **Preview** | Rendered from the URL where the host allows it | — |
| **Opens in** | Embedded · New tab | ❌ |

- Validate the URL format on entry, and show a clear message where the host blocks embedding so the author can switch to *New tab*.

---

## 7. CR-08 · Assessment — Marking Method

The assessment flow branches on how it is marked, then on where it is taken.

```
Step 1 Basic information
        ↓
Step 2 Marking method
        │
        ├─ System marking ──────────► Step 3 Build questions + settings (CR-09)
        │                                      ↓ auto-marked
        │
        └─ Manual marking ──┬─ Taken within the system ──► as today
                            │
                            └─ Taken outside the system ─► Build questions
                                                           → Print
                                                           → marks entered later
        ↓
Step 4 Sharing  →  Save
```

### Marking method — first choice

| Option | Behaviour |
|---|---|
| **System marking** | The system marks automatically. Goes to question authoring with settings (CR-09) |
| **Manual marking** | A person marks it. A second choice follows |

### Where it is taken — shown only under manual marking

| Option | Behaviour |
|---|---|
| **Taken within the system** | **Unchanged from today.** The trainee answers on screen; an instructor grades the submission |
| **Taken outside the system** | Questions are built in the system, printed, and sat on paper. Marks are entered afterwards |

### Taken outside the system

1. Questions are built using the same authoring block as CR-09.
2. The system offers a **Print** action, producing a printable question paper.
3. The assessment is sat on paper, away from the system.
4. **Marks are entered afterwards** — through the instructor's **Upload mark sheet** action where the assessment is attached to an offline training (`OneLMS_Offline_Training_Change_Spec.md`, OT-14).

**Rules**

- An outside-system assessment has **no trainee-facing screen**. It must never appear in the learning player.
- ⚠️ **The print layout needs defining** — question paper only, or an answer sheet too; whether marks per question are shown; whether it carries the organisation logo, the assessment title and a candidate name line.
- **System marking and "taken outside the system" cannot combine.** The second choice appears only under manual marking — make sure the UI never offers it otherwise.

---

## 8. CR-09 · Assessment — Questions and Settings

Reached from **system marking**, and from **manual marking → taken outside the system**.

### Question authoring

The author adds questions one at a time. **Three question types:**

| Type | Answer behaviour |
|---|---|
| **Fill in the blank** | The trainee types an answer; the author supplies the accepted answer or answers |
| **Multiple choice** | Several options, **more than one** may be correct — checkboxes |
| **Single choice** | Several options, **exactly one** is correct — radio buttons |

> ⚠️ **Confirm the multiple/single distinction** reads as above — multiple choice allowing several correct answers, single choice allowing one. These two labels are commonly used the other way round, and getting it backwards changes how every assessment is marked.

### Per-question fields

| # | Field | Control | Applies to |
|---|---|---|---|
| 1 | **Question text** | Text area, mandatory | All three |
| 2 | **Question type** | Select | All three |
| 3 | **Options** | Repeatable list, add and remove | Multiple choice · Single choice |
| 4 | **Correct answer** | Radio against the options | Single choice |
| 5 | **Correct answers** | Checkboxes against the options | Multiple choice |
| 6 | **Accepted answers** | Text list — one or more acceptable responses | Fill in the blank |
| 7 | **Marks** | Numeric | All three |

- ⚠️ **Fill in the blank matching** needs a rule: exact match, case-insensitive, or trimmed of surrounding spaces. Without one, a correct answer typed with a capital letter marks as wrong. Recommendation: case-insensitive and trimmed.
- Questions can be reordered, edited and removed before save.

### Assessment settings

| # | Field | Control | Note |
|---|---|---|---|
| 1 | **Duration** | Numeric, minutes | Time limit for the whole assessment. Blank means untimed — ⚠️ confirm whether untimed is allowed |
| 2 | **Allowed attempts** | Numeric | How many times a trainee may sit it |
| 3 | **Pass mark** | Percentage | The threshold that counts as a pass |

**This is where the pass mark lives.** The course module already states that the passing mark is set in the assessment creation flow and not on the course — this confirms it. Keep the two consistent: the course and the offline training both *read* the pass mark from here and display it read-only.

> ⚠️ **Do duration, attempts and pass mark apply to the manual paths too?** They are specified here under system marking. But:
> - A **within-system, manually-marked** assessment still needs a duration and an attempt limit — the trainee sits it on screen.
> - A manually-marked assessment still needs a **pass mark**, or nothing can decide pass from fail.
>
> Recommendation: show all three settings on **every** path. Confirm — otherwise a manually-marked assessment has no threshold and the offline training passing rule has nothing to compare marks against.

---

## 9. CR-10 · Question Bank

```
Step 1 Basic information  →  Step 2 Add questions  →  Step 3 Sharing  →  Save
```

Two routes for adding.

### Single add

- One question at a time, using the **same authoring block as CR-09** — same three types, same fields.
- Add, save, repeat.

### Bulk upload

- A **downloadable template** defines the columns; the author fills it and uploads.
- The system **validates every row** and shows a preview before committing: rows ready, rows with errors, rows already in the bank.
- Each error row states its reason — missing question text, no correct answer marked, option count out of range, duplicate.
- Error rows are **downloadable** for correction and re-upload.
- **Only valid rows commit.** A file is never partially imported.
- Reuse the preview-and-error-row component already used for batch assignment in offline training and plan onboarding.

> ⚠️ **The instruction ends at "based on multiple choice/ )".** Two things to settle before this screen is built:
>
> 1. **Does bulk upload cover all three types**, or multiple choice only, with the others added one at a time? A single spreadsheet template covering fill-in-the-blank alongside choice questions is workable but needs a column design — recommendation: cover all three, with unused columns left blank per row.
> 2. **The template's columns**, once that is decided.

---

## 10. Validation

**Blocking before save**

- Title empty.
- **Description empty** (CR-04).
- **Family or Type not selected** (CR-05).
- **No file uploaded** — Reading, Audio, Video (CR-06).
- **An upload that failed or is still in progress** (CR-06).
- **A file that is not an accepted format, or over the size cap** (CR-06).
- **No link entered, or a malformed URL** — Embedded link (CR-07).
- **Marking method not selected** — Assessment (CR-08).
- **Manual marking selected with no choice of where it is taken** (CR-08).
- **No questions added** — system marking, or outside-system (CR-09).
- **A choice question with no correct answer marked** (CR-09).
- **A fill-in-the-blank question with no accepted answer** (CR-09).
- **Pass mark missing or outside 0–100** (CR-09).
- **Allowed attempts below 1** (CR-09).
- **A bulk upload with unresolved error rows** (CR-10).

**Warnings**

- An uploaded file is unusually large and may be slow on mobile data (CR-06).
- An embedded link points at a host that blocks embedding (CR-07).
- An assessment saved with very few questions (CR-09).
- A question bank saved with very few questions (CR-10).

---

## 11. Open Items

1. **Bulk upload across all three question types**, or multiple choice only (CR-10)? The instruction ends mid-sentence.
2. **Do duration, attempts and pass mark apply to manual marking** as well as system marking (CR-09)? Recommendation: yes, on every path.
3. **Multiple choice versus single choice** — confirm which allows several correct answers (CR-09).
4. **Fill-in-the-blank matching rule** — exact, case-insensitive, trimmed (CR-09)?
5. **Embedded link — a sixth dropdown entry** (CR-01)? The spec assumes yes.
6. **"Quiz" or "Assessment"** — one word everywhere (CR-01). Recommendation: Assessment.
7. **Does the main repository grid survive** alongside the per-kind pages (CR-02)? Recommendation: yes.
8. **Accepted formats and size caps per kind** (CR-06).
9. **Description character limit** (CR-04) — 500, matching the course module?
10. **How Family, Type and kind relate** (CR-05), and where both lists come from.
11. **The printed question paper's layout** (CR-08).
12. **Is an untimed assessment allowed** (CR-09)?

---

*End of content repository change specification v2.0. Every item from the instruction is carried above with an ID; items marked ⚠️ need a decision before the affected screen can be built.*

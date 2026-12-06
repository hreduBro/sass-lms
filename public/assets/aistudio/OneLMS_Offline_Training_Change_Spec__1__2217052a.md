# OneLMS — Offline Training Module: Change Specification

**Version 1.1** · supersedes v1.0
**For:** frontend development
**Scope:** the offline training module is **rebuilt to four steps**. This is not a set of tweaks — the creation flow is restructured, and the individual change items are mapped into the new steps below. The instructor view is specified at the end.
**Related:** `OneLMS_Course_Change_Spec.md` (sibling change set, delivered together).

**New in v1.1:** OT-15 — content is created inside the training, learning and assessment, with its own scope across venues and batches.

---

## 1. User Story

> As an **LMS Admin or Plan Owner** in the BRAC Health Programme, I want to create one offline training that runs across several days, at more than one venue on the same day, with a different instructor and different batches at each venue, build or attach the content each venue and batch needs, define how a trainee passes — by attendance, by quiz score, or both — and publish it either as a one-off or on a repeating cycle, so that a single training record reflects how BRAC actually delivers field training rather than forcing one training per venue per day.

---

## 2. The Four Steps

| Step | Holds |
|---|---|
| **1 · Basic information** | Identity, visual identity, tags, curriculum category, prerequisites, competencies, estimated days, session schedule |
| **2 · Training structure** | The day → venue → instructor → batch → content table, content creation, plus skills |
| **3 · Passing rule** | Attendance only, minimum quiz score, or both |
| **4 · Publishing** | Once only or recurring, plus physical entry and badging |

---

## 3. Change Summary

| ID | Step / Area | Change | Type |
|---|---|---|---|
| **OT-01** | Step 1 | **Curriculum category** becomes a single-select dropdown from a list | Modify |
| **OT-02** | Step 1 | Add **Course prerequisites** (max 3) and **Key learning competencies** (max 4) | Add |
| **OT-03** | Step 1 | Remove the **summary bar** — duration, capacity, assessment mode | Remove |
| **OT-04** | Step 1 | Add **visual identity** and **tags**, matching the course pattern | Add |
| **OT-05** | Step 1 | Add **Estimated days**, then **Session schedule** from a calendar | Add |
| **OT-06** | Step 2 | Remove the existing single **Venue** field | Remove |
| **OT-07** | Step 2 | Add the **day → venue → instructor → batch → content** table | Add |
| **OT-08** | Step 2 | Add **user tagging / bulk upload** for batch assignment | Add |
| **OT-15** | Step 2 | **Add Content** — create learning and assessment content inside the training | **Add — new in v1.1** |
| **OT-09** | Step 2 | Add **skills** | Add |
| **OT-10** | Step 3 | Add **passing rule** configuration — attendance, quiz score, or both | Add |
| **OT-11** | Step 4 | Add **publishing mode** — once only or recurring | Add |
| **OT-12** | Step 4 | Add **Physical Entry & Badging** — open field, 1000 characters | Add |
| **OT-13** | Training overview page | Remove **module specification** | Remove |
| **OT-14** | Instructor dashboard | Offline training opens into five actions; online course opens read-only | Add |

---

## 4. Step 1 — Basic Information

Existing identity fields stay as they are. Five changes.

### OT-01 · Curriculum category

| Field | Control | Note |
|---|---|---|
| **Curriculum Category** | **Single-select dropdown** | Sourced from the configured category list, same source as the course category |

- Replaces whatever control is there now. Single select only — no multi-select, no free text.

### OT-04 · Visual identity and tags

- **Visual identity** — one **Upload Image** control, same slot, constraints and placeholder behaviour as the course module.
- **Tags** — free tags alongside the curriculum category, same control as the course module. Feeds search, filtering and reporting.

### OT-02 · Prerequisites and competencies

Both already appear on the training overview page but are never captured during creation. Add both here.

| Field | Control | Limit |
|---|---|---|
| **Course prerequisites** | Repeatable list | **Maximum 3** |
| **Key learning competencies** | Repeatable list | **Maximum 4** |

- Each list supports add and remove, and enforces its maximum — the add control disables once the limit is reached rather than erroring after the fact.
- Whatever is entered here is what the overview page renders. The overview page is display-only and takes no new fields.

> ⚠️ **Confirm the source of each list.** A *course prerequisite* most likely selects from the existing course library, not free text, so the overview page can link to it. A *key learning competency* most likely selects from the skill list, which would also tie it to OT-09. If either is free text instead, say so — it changes the control and removes the link.

### OT-03 · Remove the summary bar

- Delete the summary bar at the top of Step 1 showing **duration**, **capacity** and **assessment mode**.
- These values are now set elsewhere in the flow — duration by the session schedule, capacity by the batches, assessment mode by the passing rule — so a summary at the top of Step 1 shows figures that do not exist yet.

### OT-05 · Estimated days and session schedule

| Field | Control | Note |
|---|---|---|
| **Estimated days** | Numeric | How many days the training runs |
| **Session schedule** | Calendar picker, multi-date | The user picks each date the training runs. The same event may be scheduled across multiple days |

- The session schedule sits **directly after** the estimated days field.
- The user picks dates from a calendar; dates need not be consecutive.
- **Where estimated days and the number of picked dates disagree**, show a warning rather than blocking — the estimate is a planning figure, the picked dates are the commitment.

> ⚠️ **This overlaps Step 2 and needs a decision.** Step 2's table also carries days and dates. Two readings:
>
> **(A) Recommended — Step 1 sets *when*, Step 2 sets *where and who*.** The calendar in Step 1 produces the day rows; Step 2 fills each row with venues, instructors, batches and content. The user picks dates once, and the table is pre-built from them.
>
> **(B)** Step 1 holds only the estimated days, and all dates are picked inside the Step 2 table.
>
> Reading **A** matches your note ("session schedule in first step") and avoids asking for dates twice. The spec below is written for A.

---

## 5. Step 2 — Training Structure

**The existing single Venue field is removed (OT-06).** Venue now exists only inside the table.

### OT-07 · The structure table

The day rows come from the session schedule picked in Step 1. For each day, the user builds downward:

```
DAY 1 · 02/02/2026
  ├─ Venue A          Instructor: ____      [+ Add venue]
  │     ├─ Batch 1    (tagged or bulk uploaded)    Content: [shared]
  │     └─ Batch 2                                 Content: [shared]
  └─ Venue B          Instructor: ____
        └─ Batch 3                                 Content: Field Practical Pack  ← own

DAY 2 · 03/02/2026
  └─ Venue A          Instructor: ____
        └─ Batch 1                                 Content: [shared]

SHARED CONTENT — applies everywhere unless a row sets its own    [+ Add content]
```

| Order | Action | Cardinality |
|---|---|---|
| 1 | Day rows, from the Step 1 schedule | 1..n |
| 2 | **Add venue** to a day — an **Add** button on every day row | 1..n per day |
| 3 | Assign an **instructor** to each day + venue | Exactly 1 per venue row |
| 4 | Assign **batches** to each day + venue | 1..n per venue row |
| 5 | **Add content** — shared, or specific to a venue and batch | 0..n, optional |

**Rules**

- The same training may run at **several venues on the same date** — this is the central reason for the rebuild.
- An **Add venue** button sits on every day row.
- Each venue row takes **one instructor**, and a different venue on the same day may take a different instructor.
- The same **venue cannot be added twice** to one day.
- The same **batch cannot sit at two venues** on the same day — a trainee cannot be in two places at once.
- An **instructor cannot be assigned to two venues at the same time** — this is the existing instructor conflict validation, applied here.

### OT-08 · Batch assignment

- Batches are assigned by **user tagging** (search and select from the user list) or **bulk upload** (spreadsheet).
- Bulk upload validates every row and shows a preview before committing: rows ready, rows with errors, rows already assigned.
- Error rows are downloadable for correction and re-upload. Valid rows are never partially committed.
- This is the same pattern as plan onboarding — reuse that component.

### OT-15 · Add Content — created inside the training *(new in v1.1)*

Content is **built for this training**, not only picked from elsewhere. An **Add Content** button sits in two places: on the shared content block above the table, and on each venue + batch row.

Content is of **two kinds**.

#### A · Learning content — uploaded here

| # | Field | Control | Mandatory | Note |
|---|---|---|---|---|
| 1 | **Content title** | Text | ✅ | What the trainee and the instructor see |
| 2 | **Content type** | Select | ✅ | **Audio · Video · PDF · Document · Other file** |
| 3 | **File** | Upload | ✅ | Accepted formats and size cap set per content type |
| 4 | **Description** | Text area | ❌ | Short note on what it is for |
| 5 | **Downloadable** | Toggle | ❌ | Whether the instructor and trainee may download it |

- Upload shows progress; a failed upload leaves the content item uncreated rather than half-made.
- Several files may be added to one training — this is a list, not a single slot.

#### B · Assessment content — selected, not authored

| # | Field | Control | Mandatory | Note |
|---|---|---|---|---|
| 1 | **Assessment** | Searchable select | ✅ | Picked from the existing **assessment module** — assessments are not written here |
| 2 | **Grading mode** | Read-only | — | **Manual grading** or **System-based marking**, read from the assessment itself |

- The grading mode is **not chosen here**. It belongs to the assessment and is displayed so the user can see what they are attaching.
- Where a **manually graded** assessment is added, flag the training with a **"has manual grading"** signal, so the instructor knows marks will not post on their own.
- Only **published** assessments are selectable.

#### Content scope — same everywhere, or different per venue and batch

This is the point of putting content in Step 2 rather than Step 1.

| Scope | Behaviour |
|---|---|
| **Shared** | One content set above the table, applying to **every day, venue and batch** by default |
| **Own** | A venue + batch row sets its own content, overriding the shared set for that row only |

- Content is **not mandatory** — a training may run with none attached.
- A row using the shared set shows **Shared**; a row that overrides shows **Own** and is visibly flagged, so the difference reads at a glance.
- Clearing a row's own content returns it to the shared set.
- Both kinds — learning and assessment — can be shared or set per row.

> ⚠️ **Decide whether content created here enters the Content Repository.** Same question as the course module (C-18), and it should get the same answer:
>
> **(A)** It stays local to this training. Simplest, but the same handbook gets uploaded into every training that needs it.
> **(B)** It is added to the repository automatically and becomes reusable — the repository then fills with items nobody curated.
> **(C)** It stays local, with a **"Save to repository"** action used deliberately.
>
> **(C) is the recommendation.** Confirm before building — this decides the data model, not just the screen.

> ⚠️ **Confirm whether repository selection stays available.** The previous build pulled content from the Content Repository. With upload added here, does repository selection remain as a second route — *Upload new* or *Select from repository* — or does it go? Recommendation: keep both, since an existing handbook should not have to be re-uploaded.

### OT-09 · Skills

- Add a **skills** control to this step.
- Search shows **skill name and skill cluster only**, matching the course module change.
- Multi-select, with add and remove.

---

## 6. Step 3 — Passing Rule

The creator selects **one or both** options.

| Option | Further configuration |
|---|---|
| **1 · Attendance only** | **None.** Selecting it completes the rule |
| **2 · Minimum quiz score** | Select from the **assessments added in Step 2**, then set the **pass mark as a percentage** |

**Rules**

- The assessment list here is drawn from the **assessment content added in Step 2 (OT-15)** — nothing new is attached at this step.
- Grading mode is **read from the assessment**, not chosen here — system-based marking or manual grading, whichever that assessment already uses.
- Where any selected assessment is manually graded, the **"has manual grading"** signal carries through to the instructor view.
- Where **attendance** forms part of the rule, attendance capture switches on automatically for every session.
- At least one option must be selected before publishing.

> ⚠️ **Three decisions here:**
>
> 1. **Both options selected — AND or OR?** Must a trainee satisfy both, or either? The spec assumes **AND**.
> 2. **More than one quiz** — does the pass mark apply to the **combined score**, or is there a pass mark per quiz?
> 3. **Attendance threshold** — "Attendance only" currently takes no further configuration, which implies **all days**. For a three-day training across two districts, a minimum proportion (2 of 3 days) is often what is actually wanted. If so, this option needs one more field.

> ⚠️ **Assessment scope interacts with content scope.** If one batch has its own assessment under OT-15 and another uses the shared one, the passing rule applies **per batch**, against whichever assessment that batch received. Confirm this is intended — the alternative is that only shared assessments may be used in the passing rule.

---

## 7. Step 4 — Publishing

### OT-11 · Publishing mode

| Mode | Configuration |
|---|---|
| **Once only** | Publish the single run defined in Step 2 |
| **Recurring** | Pattern (daily, weekly, monthly, quarterly, yearly) · interval (every *n*) · end condition (end date, after *n* occurrences, or no end) |

- Follows the familiar Outlook/Teams recurrence pattern.
- Recurrence applies to the **whole Step 2 structure** — the full day/venue/batch/content set repeats together.
- Each occurrence is its own delivery with its **own attendance, scores and outputs**; history is retained per occurrence.
- Show the recurrence in plain language before publishing — *"Repeats quarterly, 4 occurrences, ending 31/12/2026"* — with a preview of the generated dates.

> ⚠️ **Two recurrence concepts now exist.** Step 1 schedules the same event across multiple dates; Step 4 repeats the whole training on a cycle. These are different things — *this training runs on these three days* versus *this training happens again next quarter*. Keep the wording distinct in the UI so the user is not asked for recurrence twice.
>
> ⚠️ **Carry-forward on recurrence.** When the next occurrence is generated, do **batches** carry over or is each occurrence assigned fresh? Do **venues, instructors and content** carry over? For a quarterly refresher the cohort usually changes while the content and venue often do not — these behave differently and all three need an answer.

### OT-12 · Physical Entry & Badging

| Field | Control | Limit |
|---|---|---|
| **Physical Entry & Badging** | Open text area | **1000 characters**, with a live counter |

- Free text covering entry requirements, badge collection, site access and similar practical instructions.
- ⚠️ Confirm whether this is **mandatory** and whether it appears on the trainee-facing overview page.

---

## 8. Training Overview Page

### OT-13 · Remove module specification

- Delete the **module specification** section from the particular-training overview page.
- **Course prerequisites** (max 3) and **key learning competencies** (max 4) continue to render, now fed by the fields added in Step 1 (OT-02) rather than being empty.

---

## 9. OT-14 · Instructor View

### The dashboard

The instructor dashboard lists **online courses** and **offline trainings** together, each showing what it is, when it runs, and where the instructor is assigned.

### Opening an offline training — five actions

| Action | Behaviour |
|---|---|
| **Download content** | Download the material attached to **that instructor's venue and batch** — shared content, or the row's own content where one is set (OT-15) |
| **Upload content** | Upload material produced on the day — photos, handouts, a session recording |
| **Upload attendance** | Record attendance per session, **manually or in bulk** |
| **Add users** | Add a trainee who attended but is not on the batch list |
| **Upload mark sheet** | Enter scores manually, or upload them in bulk for the whole batch |

**Rules**

- **Download content** resolves the scope set in Step 2 — an instructor at Venue B sees Venue B's content, not every file in the training.
- **Attendance upload** appears only where the passing rule uses attendance (Step 3).
- **Mark sheet upload** appears only where the passing rule uses a quiz score (Step 3), and only for **manually graded** assessments. Where an assessment uses **system-based marking**, marks post automatically and the instructor sees results only.
- Attendance and mark upload both support **manual entry and bulk upload**, with the same preview-and-error-row pattern as batch assignment.

> ⚠️ **Confirm where instructor-uploaded content goes.** Material uploaded on the day — does it attach to that venue and batch only, or to the whole training? Recommendation: to that row, matching how content was scoped at creation.

### Opening an online course — view only

- The instructor sees the course and its structure **as a trainee does**.
- No upload, no editing, no attendance — an online course is authored elsewhere and delivered by the system.

> ⚠️ **One exception to confirm.** A **manually-graded** assessment inside an online course needs a grading action somewhere. Does that sit inside the course for the tagged instructor, or in a separate grading queue?

---

## 10. Validation

**Blocking before publish**

- No session dates picked in Step 1 (OT-05).
- Curriculum category not selected (OT-01).
- More than 3 prerequisites or more than 4 competencies (OT-02).
- A day row with **no venue**.
- A venue row with **no instructor**.
- A venue row with **no batch assigned**.
- The same venue added twice to one day.
- The same batch at two venues on the same day.
- An instructor assigned to two venues at the same time.
- **A learning content item with no title, or no file** (OT-15).
- **An upload that failed or is still in progress** (OT-15).
- **An assessment selected that is unpublished, retired or deleted** (OT-15).
- **No passing rule selected** (OT-10).
- Minimum quiz score selected with **no assessment** or **no pass mark** (OT-10).
- **Minimum quiz score selected but no assessment content was added in Step 2** (OT-10, OT-15).
- **Recurring selected with an incomplete recurrence pattern** (OT-11).

**Warnings**

- Estimated days does not match the number of dates picked (OT-05).
- A day, venue or batch with no content attached and no shared content set (OT-15).
- **A manually graded assessment is attached — results will wait for the instructor** (OT-15).
- **An uploaded file is unusually large and may be slow to download in the field** (OT-15).
- Batch size exceeds the room capacity recorded for that venue.
- A recurrence whose occurrences run past the parent plan's end date, where the training sits inside a plan.

---

## 11. Open Items — confirm before build

1. **Does content created here enter the Content Repository** (OT-15) — local only, automatic, or a deliberate "Save to repository" action? Recommendation: deliberate. Answer together with the course equivalent (C-18).
2. **Does repository selection stay available** alongside upload (OT-15)? Recommendation: keep both.
3. **Accepted file formats and size caps per content type** (OT-15) — and whether field download size needs its own limit.
4. **Per-batch assessments in the passing rule** (OT-10, OT-15) — does the rule apply per batch against that batch's own assessment?
5. **Step 1 schedule versus Step 2 table** (OT-05) — confirm reading A: Step 1 picks the dates, Step 2 fills each one.
6. **Prerequisite and competency sources** (OT-02) — selected from the course library and skill list, or free text?
7. **Passing rule: AND or OR** when both options are selected (OT-10).
8. **Multiple quizzes** — one combined pass mark, or a pass mark each (OT-10)?
9. **Attendance threshold** — all days, or a minimum proportion (OT-10)?
10. **Recurrence carry-forward** — do batches, venues, instructors and content follow to the next occurrence (OT-11)?
11. **Physical Entry & Badging** — mandatory, and shown on the trainee overview page (OT-12)?
12. **Where instructor-uploaded content attaches** — that venue and batch, or the whole training (OT-14)?
13. **Manual grading of an online course assessment** — inside the course, or a separate queue (OT-14)?
14. **Batch reusability** — are batches created here shared with courses and plans, or local to this training? Answer together with C-13.

---

*End of offline training change specification v1.1. The module is rebuilt to four steps; every item from the change request is carried above with an ID. Items marked ⚠️ need a decision before the affected screen can be built.*

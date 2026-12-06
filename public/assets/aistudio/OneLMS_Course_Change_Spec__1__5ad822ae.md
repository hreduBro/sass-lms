# OneLMS — Course Module: Change Specification

**Version 1.1** · supersedes v1.0
**For:** frontend development
**Scope:** changes to the **existing** course creation flow, course dashboard and navigation. This is not a rebuild — every screen stays, the listed items change.
**Related:** `OneLMS_Offline_Training_Change_Spec.md` (sibling change set, delivered together).

**New in v1.1:** C-18 — content can be uploaded directly inside Step 3.

---

## 1. Change Summary

| ID | Area | Change | Type |
|---|---|---|---|
| **C-01** | Course dashboard | Remove the **Draft Courses** section | Remove |
| **C-02** | Course dashboard / course list | Remove the **Course Code** column | Remove |
| **C-03** | Left navigation | Remove the separate **Course Creation** entry; creation is reached only from **Create Course** | Remove |
| **C-04** | Step 1 | **Estimated duration** entered and displayed as hours + minutes (`2h 30m`) | Modify |
| **C-05** | Step 1 | Remove the **Course Owner** field | Remove |
| **C-06** | Step 1 | **Course Description** becomes mandatory, max 500 characters | Modify |
| **C-07** | Step 1 | Remove the **Course Code** field | Remove |
| **C-08** | Step 1 | **Visual identity** — keep **Upload Image** only, remove the other two thumbnail options | Modify |
| **C-09** | Step 3 | Add **Grading Policy**, including section-to-section progression | Add |
| **C-10** | Step 3 | **Instructor / Author tagging at course level only**, multi-select — not per section | Modify |
| **C-11** | Step 3 | Add **Course Passing Rule** inside the grading section | Add |
| **C-18** | Step 3 | **Add Content** — upload learning content directly inside the course. Assessment tagging unchanged | **Add — new in v1.1** |
| **C-12** | Step 4 | Add **User Tagging** — Open to all, or Closed batch | Add |
| **C-13** | Step 4 | Add **Batch creation** flow | Add |
| **C-14** | Step 4 | Add **Publish dates** | Add |
| **C-15** | Step 4 | **Author tagging** becomes row-by-row list adding | Modify |
| **C-16** | Step 4 | **Skill mapping** search shows skill name + skill cluster only | Modify |
| **C-17** | Global | **User tagging is required** before a course can be published | Add |

---

## 2. Navigation and Dashboard

### C-03 · Navigation

- Remove **Course Creation** as its own item in the left navigation.
- The only entry point to the creation flow is the **Create Course** button, from the course grid and the course dashboard.
- Both entry points open the same stepper at Step 1.

### C-01 · Remove the Draft Courses section

- Delete the **Draft Courses** widget/section from the course dashboard.

> ⚠️ **Confirm before building.** Draft was previously the state a part-built course sat in. If the draft state is being removed entirely, decide what holds a course that is started but not finished — a course with three layers, twenty content items and uploaded files is not a one-sitting job. Two workable options: keep the record with an **Incomplete** state that simply cannot be published, or require creation to complete in one session. Removing the dashboard section without deciding this leaves part-built courses with nowhere to live — and with C-18, uploaded files attached to nothing.

### C-02 · Remove Course Code from the list

- Remove the **Course Code** column from the course list on the dashboard.

> ⚠️ **Keep generating the code internally.** Plans and phases attach a course and lock to its version; version history, reporting and the API all need a stable identifier. This change hides the code from the user interface — it does not stop the system issuing one.

---

## 3. Step 1 — Course Details

### Field changes

| Field | Before | After |
|---|---|---|
| Course Title | Mandatory | **Unchanged** |
| Course Description | Optional | **C-06** Mandatory · max **500 characters** · live character counter |
| Course Code | Displayed, system-generated | **C-07** Removed from the screen · still generated and stored |
| Course Owner | User picker, mandatory | **C-05** Removed entirely |
| Category | Dropdown | **Unchanged** — sourced from the Config module |
| Difficulty Level | Dropdown | **Unchanged** |
| Estimated Duration | Number + unit | **C-04** Hours + minutes, displayed as `2h 30m` |
| Visual identity | Three options | **C-08** **Upload Image** only |

### C-04 · Estimated duration

- Two numeric inputs: **Hours** and **Minutes**.
- Minutes accept `0–59`; a value of 60 or more rolls into hours or is rejected — pick one and apply it consistently.
- Stored as total minutes; displayed everywhere as `2h 30m`. A duration under an hour shows as `45m`, a whole number of hours as `3h`.
- Applies on the course card, the course list and the trainee-facing course page.

### C-05 · Removing Course Owner

- Delete the field from Step 1 and from the Step 6 review summary.

> ⚠️ **Decide what replaces it.** Course Owner was the accountable party for a course and appeared in the course grid, the ownership-load dashboard widget and the permission model (a Course Owner could edit their own course). With the field gone, confirm whether ownership falls to **Created By** automatically, or whether course-level ownership disappears from the permission model altogether.

### C-08 · Visual identity

- Single control: **Upload Image**.
- Remove the other two thumbnail options.
- Keep the existing upload constraints — accepted types, size cap, crop to the slot's aspect ratio.
- Where no image is uploaded, the themed placeholder is used.

---

## 4. Step 3 — Build Structure, Content, Tagging and Grading

This step already merges building, tagging and grading into one view. Four changes, one of them new in v1.1.

### C-18 · Add Content — upload directly inside the course *(new in v1.1)*

Content no longer has to exist in the Content Repository before it can be used. An **Add Content** button on each leaf node of the structure tree offers two routes.

| Route | Behaviour |
|---|---|
| **Upload new content** | The author uploads a file here, creating the content item as part of the course |
| **Select from Content Repository** | Existing behaviour — pick an item already in the repository |

#### Learning content — upload fields

| # | Field | Control | Mandatory | Note |
|---|---|---|---|---|
| 1 | **Content title** | Text | ✅ | Shown to the trainee in the learning player |
| 2 | **Content type** | Select | ✅ | **Audio · Video · PDF · Document · Other file** |
| 3 | **File** | Upload | ✅ | Accepted formats and size cap set per content type |
| 4 | **Description** | Text area | ❌ | Short note for the trainee |
| 5 | **Downloadable** | Toggle | ❌ | Whether the trainee may download the file |

- Upload shows progress, and a failed upload leaves the content item uncreated rather than half-made.
- Replacing a file on an existing item keeps the item, its title and its position in the tree.

#### Assessment content — unchanged

- **Assessment tagging stays exactly as it is today.** Assessments are added to the course the way they already are, and nothing in C-18 changes that behaviour.
- The grading mode — system-graded or manually graded — continues to come from the assessment itself and is displayed read-only inside the course.

#### Rules

- Both routes may be used in the same course: some items uploaded here, others pulled from the repository.
- The content tree shows **where each item came from** — uploaded, or from the repository — so an author can tell at a glance.
- Content uploaded here is **version-locked into the course** the same way repository content is, so a published course keeps the file it was published with.

> ⚠️ **Decide whether uploaded content enters the Content Repository.** Three readings, and they behave very differently:
>
> **(A)** It stays local to this course. Simplest to build, but the same PDF gets uploaded into five courses and updating it means updating five copies.
> **(B)** It is automatically added to the repository and becomes reusable. Best for reuse, but the repository fills with items nobody curated.
> **(C)** It stays local, with a **"Save to repository"** action the author can use deliberately. More control, one more decision for the author.
>
> **(C) is the recommendation.** Confirm before building — this decides the data model, not just the screen.

### C-09 · Grading policy with section progression

Add a **Grading Policy** block to this step, holding the progression rule between sections.

| Field | Control | Values |
|---|---|---|
| **Section progression** | Single select | **1 ·** Previous section must be completed · **2 ·** No sequence required |

- The rule applies **module to module and sub-module to sub-module** — that is, at every structural layer, not only the top one.
- Exactly two options. No further configuration sits here.
- **The assessment passing mark is not set here.** It is set inside the assessment creation flow, on the assessment itself.

### C-10 · Instructor and author tagging at course level

- Tagging moves **out of the individual sections** and onto the **course as a whole**.
- One tagging control, **multi-select**, applying to the entire course.
- Remove the per-layer and per-content tag affordances from the structure tree.

> ⚠️ **This removes the instructor exclusivity rule.** The existing build enforces that an instructor is tagged at one layer only, and the publish gate requires an instructor on the applicable layer above each manually-graded assessment. With tagging at course level, both rules lose the thing they operated on. Confirm the replacement: most likely the publish gate becomes *"a manually-graded assessment requires at least one instructor tagged on the course"*.
>
> ⚠️ **C-10 and C-15 split tagging across two steps.** This item puts instructor/author tagging in Step 3; C-15 puts author tagging in Step 4 as a row list. Confirm which is intended — one control in one step, or instructors in Step 3 and authors in Step 4.

### C-11 · Course passing rule

Add to the grading section — what makes a **trainee** pass the course.

| Option | Meaning |
|---|---|
| **Complete all content** | Every content item must be watched or read — including items uploaded under C-18 |
| **Pass the assessment** | The course assessment must be passed |

- Selectable as one or both — ⚠️ confirm whether both together means **AND** (complete everything *and* pass) or **OR**.
- The passing mark itself comes from the assessment, not from here.
- A course with no assessment cannot use the second option; grey it out rather than letting it be selected.

---

## 5. Step 4 — Tagging, Users and Publishing

### C-15 · Author tagging as a row list

- Authors are added as **rows in a list** — add a row, pick the person, repeat.
- Authors are **not** attached to any particular content item or section.
- The list supports add and remove, with no fixed limit.

### C-16 · Skill mapping search

- The skill search result shows **skill name** and **skill cluster** only.
- Remove every other attribute from the result row.
- Selection behaviour and the mapped-skills list are unchanged.

### C-12 · User tagging

Add a user-tagging block, matching the pattern used in plan onboarding.

| Field | Control | Values |
|---|---|---|
| **Access type** | Single select | **Open to all** · **Closed batch** |
| **Users** | Searchable multi-select from the user list | Shown when access type is **Closed batch** |

- Selection comes from the existing user list, the same source and search behaviour as plan onboarding.
- Supports individual selection and bulk upload, consistent with plan onboarding.

> ⚠️ **C-12 and C-17 contradict each other.** C-17 makes user tagging **required**, but **Open to all** means no users are tagged. Resolve by treating the *access type* as the required choice: selecting **Open to all** satisfies the requirement, and selecting **Closed batch** then requires at least one user or batch. Confirm.

### C-13 · Batch creation

- A batch can be created from within Step 4, without leaving the course flow.
- A batch carries a **name** and its **members**, added by selection from the user list or by bulk upload.
- Created batches are selectable in the user tagging control above.

> ⚠️ **Confirm the batch's scope.** Is a batch created here reusable across courses, plans and offline trainings, or does it belong to this course alone? If reusable, it belongs in a shared batch library and this screen only creates into it. The same question applies to batches created in offline training — answer both together.

### C-14 · Publish dates

| Field | Control | Note |
|---|---|---|
| **Publish from** | Date | When the course becomes available to tagged users |
| **Publish until** | Date | ⚠️ Confirm whether an end date is wanted, or publication is open-ended |

- Format `DD/MM/YYYY`, consistent with the rest of the system.
- **Publish from** in the future means the course is published but not yet visible — confirm the state name shown in the grid for that period.

---

## 6. Validation

**Blocking before publish**

- Course title empty.
- **Course description empty, or over 500 characters** (C-06).
- No content in the course — existing minimum-structure rule, unchanged.
- **An uploaded content item with no title, or no file** (C-18).
- **An upload that failed or is still in progress** (C-18).
- **Section progression not selected** (C-09).
- **Course passing rule not selected** (C-11).
- **Passing rule set to "pass the assessment" with no assessment in the course** (C-11).
- **Access type not selected** (C-12, C-17).
- **Access type is Closed batch with no users or batches selected** (C-12).
- **Publish from date missing** (C-14).
- A manually-graded assessment with no instructor tagged on the course (C-10, pending confirmation).

**Warnings**

- No image uploaded — the placeholder will be used.
- No skills mapped.
- Publish from date is in the past.
- **An uploaded file is unusually large and may be slow for trainees on mobile data** (C-18).

---

## 7. Open Items — confirm before build

1. **Does uploaded content enter the Content Repository** (C-18) — local only, automatic, or a deliberate "Save to repository" action? Recommendation: deliberate.
2. **Accepted file formats and size caps per content type** (C-18) — audio, video, PDF, document, other.
3. **What replaces the draft state** (C-01) — an Incomplete state, or creation in one sitting? Now also affects where uploaded files live before publish.
4. **Course ownership after the owner field is removed** (C-05) — does Created By inherit it, or does course-level ownership end?
5. **Tagging in Step 3 or Step 4** (C-10, C-15) — instructors and authors together in one step, or split?
6. **The instructor publish gate** (C-10) — what replaces the per-layer rule now that tagging is course-level?
7. **Course passing rule, AND or OR** when both options are selected (C-11).
8. **Open to all versus required user tagging** (C-12, C-17) — confirm the access-type reading above.
9. **Batch reusability** (C-13) — course-scoped or shared across the LMS? Answer together with the offline training equivalent.
10. **Publish until date** (C-14) — wanted, or is publication open-ended?
11. **Minutes over 59** (C-04) — roll into hours, or reject?

---

*End of course change specification v1.1. Every item from the change request is carried above with an ID; items marked ⚠️ need a decision before the affected screen can be built.*

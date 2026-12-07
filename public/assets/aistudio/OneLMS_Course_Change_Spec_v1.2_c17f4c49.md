# OneLMS — Course Module: Change Specification v1.2

**For:** frontend development — prototype changes
**Scope:** this file carries **only the new changes**. It supplements `OneLMS_Course_Change_Spec.md` (v1.1) and does not restate anything already specified there. Work both files together.
**New IDs:** C-19 to C-25, continuing from v1.1.

---

## 1. Change Summary

| ID | Area | Change | Type |
|---|---|---|---|
| **C-19** | Stepper | Merge **Structure Setup** into **Step 1**; the stepper loses a step and renumbers | Modify |
| **C-20** | Stepper | Rename **Build and Grading** to **Build** | Modify |
| **C-21** | Course creation | **Hide** the feedback section | Hide |
| **C-22** | Last step | Add **Save as Template**; the course does not save without it | Add |
| **C-23** | Course template sub-module | Remove **course depth** from the card and list view | Remove |
| **C-24** | Course template sub-module | **Edit a course** through the creation flow, pre-filled | **Add — big change** |
| **C-25** | Trainee view | Replace the course pop-up with a full **course learning page** | **Add — big change** |

---

## 2. C-19 · Merge Structure Setup into Step 1

Structure setup — the number of layers and their names — moves up into Step 1. The step that held it disappears, and everything after it shifts down by one.

### Stepper before and after

| Before | After |
|---|---|
| 1 · Course Details | **1 · Basic Information** — course details **+ structure setup** |
| 2 · Structure Setup | *removed* |
| 3 · Build and Grading | **2 · Build** (C-20) |
| 4 · Tagging, Users and Publishing | **3 · Tagging, Users and Publishing** |

### How it sits in the current prototype

- Step 1 becomes two stacked blocks on one screen: the existing **Course Details** card, then a **Course Structure** card beneath it.
- The structure card keeps the controls it has today — number of layers, and a name field per layer. Nothing inside it changes; only where it lives.
- The layer-name fields appear and disappear as the layer count changes, exactly as they do now.
- Step 1 gets longer, so the screen scrolls. Keep the step's Next button pinned at the bottom rather than letting it sit below the fold.
- Every step indicator, breadcrumb, progress bar and "Step *n* of *m*" label updates to the new count.

### What this affects elsewhere

- **The review summary** on the last step: course details and structure now come from the same step, so they should read as one block rather than two.
- **Back navigation** from Build now returns to Step 1, not to a structure step.
- **Resume-from-incomplete**, wherever a part-built course is reopened, lands on the new numbering.

---

## 3. C-20 · Rename "Build and Grading" to "Build"

- The step label reads **Build**.
- Update it in the step indicator, the step heading, the breadcrumb and any Next/Back button text that names it.

**Nothing moves out of the step.** Grading Policy, Section Progression and the Course Passing Rule all stay where they are — this is a label change only. The step covers building the course, and grading is part of that.

---

## 4. C-21 · Hide the Feedback Section

- Hide the feedback section from the course creation flow.
- **Hide, not delete.** Keep the component, its fields and its data path in place behind a flag, so it can be switched back on without being rebuilt.
- Remove it from the review summary and from any validation that currently requires it — a hidden section must never block a save.
- If feedback appears anywhere else in the course module — the course card, the grid, the dashboard — hide it there too, so there is no reference to a section the author cannot reach.

---

## 5. C-22 · Save as Template on the Last Step

The last step gains a **Save as Template** button, and this is how a course is saved. Without it, nothing is stored.

### Behaviour

| Element | Behaviour |
|---|---|
| **Save as Template** | Validates the whole course, then saves it. This is the save action — there is no other route |
| Placement | Last step, in the footer action row |
| On success | Confirmation, then the author lands on the course grid with the new course visible |
| On failure | Validation errors listed with the step each belongs to, each one linking back to it |

### How it sits in the current prototype

- The last step's footer currently carries whatever save or publish action exists. **Save as Template** takes that position.
- Leaving the flow without pressing it discards the course. Put an **unsaved-changes guard** on navigating away, or an author loses an hour of work to a stray back button.

> ⚠️ **Confirm the label.** If this button is the only way to save a course, then every course is a template and "Save as Template" is really "Save". An author who has just built a one-off course will hesitate over a button that sounds like it is doing something else. Two options:
>
> **(A)** Rename it **Save Course** and have it save into the template library silently — the behaviour you want, with a label that matches what the author thinks they are doing.
> **(B)** Keep **Save as Template**, and accept that the author is explicitly told every course is reusable.
>
> Either works. What should not ship is a button labelled as an optional extra that is in fact the only save.

---

## 6. C-23 · Remove Course Depth from the Template Card and List

- Remove **course depth** — the layer count and layer names, shown today as something like *"3 layers (Chapter/Topic/Lesson)"* — from both the **card view** and the **list view** in the **course template sub-module**.
- In list view, drop the column entirely rather than leaving an empty one.
- In card view, close the gap so the remaining fields reflow; do not leave a blank line.

> ⚠️ **Confirm the scope.** This is specified for the course template sub-module. The main course grid shows the same depth field. Leaving it there means the same course reads differently in two places. Recommendation: remove it from both.

---

## 7. C-24 · Edit a Course from the Course Template Section

A course can be opened and edited from the course template section, through **the same flow that created it**.

### Entry

- Each row or card in the course template grid gains an **Edit** action.
- Selecting it opens the **course creation stepper** — the same steps, the same screens, the same validation. Nothing is a separate "edit form".

### Pre-fill

- Every field arrives filled from the stored course: basic information, structure and layer names, content, grading, tagging, users, publish dates.
- The author lands on **Step 1** and can move through the steps freely, in any order, using the step indicator — they are reviewing a finished course, not building one from nothing, so forward navigation should not be gated the way a first build is.
- The flow is visibly an edit: the heading reads **Edit course** rather than **Create course**, and the final button reads **Save changes**.

### The no-change rule

**A course that has not changed cannot be saved.**

- The flow holds the loaded state and compares the current state against it.
- **Save changes stays disabled** until at least one field differs.
- Hovering the disabled button explains why: *"No changes to save."*
- Leaving with nothing changed needs no warning — there is nothing to lose.

### How it sits in the current prototype

- Reuse the creation stepper component outright. The difference is a mode flag — `create` or `edit` — that controls the heading, the button label, the dirty-state check and free step navigation.
- The dirty check needs a deep comparison, not a shallow one: reordering content, renaming a layer or swapping an uploaded file all count as changes.

> ⚠️ **Decide what saving produces.** Courses are version-locked — a plan or phase attaches a course and holds the version it attached. So an edit either:
>
> **(A)** creates a **new version**, leaving plans on the old one until they re-attach, or
> **(B)** **overwrites in place**, changing the course under every plan already using it.
>
> **(A) is the safer behaviour** and matches how the module already treats published courses. Confirm, because the two produce very different results for a course in live delivery.

---

## 8. C-25 · Trainee Course Learning Page

**Today:** clicking a course name opens a pop-up.
**Change to:** a full page the trainee learns from.

This is a new screen. Self-paced content only — no live sessions, no venues, no attendance.

### Replace the pop-up

- Clicking a course name anywhere in the trainee's view opens a **route**, not a modal.
- The page is deep-linkable, so a trainee can bookmark it and return to where they stopped.
- Remove the pop-up entirely once the page is in.

### Page layout

```
┌──────────────────────────────────────────────────────────────┐
│  HEADER BAND                                                 │
│  [cover image]   Course title                                │
│                  Category · Difficulty · 2h 30m              │
│                  ◷ 46% complete        [ Continue ▸ ]        │
└──────────────────────────────────────────────────────────────┘
┌───────────────────────────┬──────────────────────────────────┐
│  COURSE OUTLINE (sticky)  │  PLAYER / CURRENT ITEM           │
│                           │                                  │
│  ▾ Chapter 1 ✓            │  [ video · audio · PDF ·         │
│      ✓ Introduction       │    document · embedded link ]    │
│      ✓ Field basics       │                                  │
│      ✓ Quick check        │  Item title                      │
│  ▾ Chapter 2 ● current    │  Item description                │
│      ✓ Data collection    │                                  │
│      ▸ Recording results  │  [ Mark complete ]  [ Next ▸ ]   │
│      ○ Chapter test       │                                  │
│  ▸ Chapter 3 🔒 locked    │                                  │
│                           │                                  │
└───────────────────────────┴──────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│  ABOUT THIS COURSE                                           │
│  Description · Skills you will gain · Instructors            │
│  What you need to pass · What you earn                       │
└──────────────────────────────────────────────────────────────┘
```

### What each zone carries — all from fields the project already holds

**Header band**

| Element | Source |
|---|---|
| Cover image | The uploaded course image; themed placeholder where none |
| Title | Course title |
| Category · Difficulty · Duration | Course details, duration as `2h 30m` |
| Progress | Computed from items completed against items total |
| Primary action | **Start** when nothing is begun, **Continue** once it is, **Review** once complete |

**Course outline — the left column**

- The course's own layer structure, with the layer names the author set — Chapter, Topic, Lesson, or whatever they chose. Do not hard-code level names.
- Each content item under its layer, with a **type icon** (video, audio, PDF, document, link, assessment) and its duration where known.
- Each item carries a **state**:

| State | Shown as | Trainee action |
|---|---|---|
| Complete | ✓ | Revisit |
| In progress | ● | Continue |
| Available | ○ | Start |
| Locked | 🔒 with the reason | None |

- The outline is sticky, scrolls independently, and collapses to a drawer on mobile.
- The current item is highlighted.

**Locking follows the section progression rule**

- Where the course is set to **previous section must be completed**, a section stays locked until the one before it is done, and the lock states why — *"Opens when you complete Chapter 1."*
- Where it is set to **no sequence required**, everything is open from the start and no lock appears.
- A locked item must never be a dead grey row with no explanation.

**Player area**

- Renders the current item by its type:
  - **Video** — player with position retained, so resume works
  - **Audio** — player with position retained
  - **PDF / document** — in-page viewer, with a download action where the item is marked downloadable
  - **Embedded link** — embedded where the host allows, otherwise an open-in-new-tab card
- **Mark complete** where the item's completion is self-reported; automatic where consumption is tracked.
- **Next** moves to the following item in the outline, respecting locks.

**Assessments inside the course**

An assessment item opens the exam flow in the player area rather than on its own screen:

1. **Brief** — name, number of questions, time limit where set, pass mark, attempts allowed and used, and what passing unlocks. A **Start** action.
2. **In progress** — questions, time remaining, progress through the paper, answers retained against interruption, **Submit** with confirmation.
3. **Result** — score and pass or fail for a system-marked assessment, shown at once. For a manually-marked one, the item moves to **Submitted** and the trainee is told a result will follow.
4. **Retake** offered where the trainee did not pass and attempts remain; where attempts are exhausted, the item reads **Not passed**.

**About this course — below the fold**

| Block | Source |
|---|---|
| Description | The course description |
| Skills you will gain | Mapped skills — name and cluster |
| Instructors | Instructors tagged at course level |
| What you need to pass | The course passing rule, in plain language |
| What you earn | The certificate and badge attached to the course |

**Stating the passing rule in words** — build it from the rule the author set, so the trainee always knows what finishing means:

| Rule | Shown as |
|---|---|
| Complete all content | *"Complete every item in this course."* |
| Pass the assessment | *"Pass the course assessment."* |
| Both | *"Complete every item and pass the course assessment."* |

### On completion

- The header switches to a completed state showing the date.
- The certificate and badge appear as earned, and are openable from the page.
- The course stays readable — a trainee can go back over content after finishing.

### Empty and edge states

| Situation | What the trainee sees |
|---|---|
| Not started | Progress at 0%, **Start** on the first available item |
| Everything available is done, more is locked | The outline shows what opens next and what releases it |
| Manually-marked assessment awaiting a result | Item reads **Submitted**; the trainee can carry on with anything else available |
| Course complete but the passing threshold was not met | Items show complete; the credential shows as not earned, with the reason |
| Course has no assessment | The exam zone simply does not appear |

---

## 9. Validation Changes

Only what these changes add.

**Blocking**

- Layer count or a layer name missing in **Step 1**, now that structure lives there (C-19).
- Any existing validation that pointed at the removed structure step must be re-pointed at Step 1 (C-19).
- **Save as Template** runs full validation across every step before saving (C-22).

**Removed**

- Any validation that required the feedback section (C-21) — a hidden section must not block a save.

**New**

- **Save changes** disabled while an edited course is unchanged (C-24).

---

## 10. Open Items

1. **The Save as Template label** (C-22) — if it is the only save, should it read *Save Course*? Recommendation: yes.
2. **Does editing create a new version or overwrite** (C-24)? Recommendation: new version, matching how published courses behave today.
3. **Course depth on the main course grid** (C-23) — remove there as well, for consistency?
4. **Resume position** (C-25) — does the page reopen on the last item the trainee touched, or at the first incomplete one?
5. **Marking content complete** (C-25) — which types are tracked automatically and which need the trainee to press Mark complete?
6. **Downloadable content on the trainee page** (C-25) — honour the per-item downloadable toggle, confirmed?

---

*End of course change specification v1.2. Only the new changes are carried here; v1.1 remains in force for everything else. C-24 and C-25 are the two that need design time rather than a prototype edit.*

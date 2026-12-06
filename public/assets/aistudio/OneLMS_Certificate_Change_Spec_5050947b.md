# OneLMS — Certificate Module: Change Specification

**Version 1.0**
**For:** frontend development
**Scope:** changes to the **existing** certificate template module — navigation, template creation settings, the template designer, and individual mapping. This is not a rebuild; the listed items change and everything else stays.
**Related:** `OneLMS_Course_Change_Spec.md`, `OneLMS_Offline_Training_Change_Spec.md`, `OneLMS_Content_Repository_Change_Spec.md` (sibling change sets).

---

## 1. Change Summary

| ID | Area | Change | Type |
|---|---|---|---|
| **CT-01** | Navigation | Remove **Create Template** as its own module; the grid's **Create Template** button is the only entry point | Remove |
| **CT-02** | Template creation — settings | **Paper standard** — remove the **Custom** option | Remove |
| **CT-03** | Template creation — settings | Remove **Template Visibility** entirely | Remove |
| **CT-04** | Template creation — artwork | **Certificate artwork** — upload file only; remove all pre-defined artwork | Modify |
| **CT-05** | Certificate creation | Remove the **Credential Classification / Type** field | Remove |
| **CT-06** | Designer | Remove the **position canvas** | Remove |
| **CT-07** | Designer | Remove **layer ordering** | Remove |
| **CT-08** | Designer | Remove the **Curriculum** name fields; replace with one **fixed, non-removable name block** in the certificate body | Modify |
| **CT-09** | Designer | Add a **picture element** — signature image and organisation logo | Add |
| **CT-10** | Individual mapping | Show **existing mappings only**; remove the **Attach to Curriculum Target** section | Modify |

---

## 2. Navigation and the Template Grid

### CT-01 · Remove Create Template as a module

- Delete **Create Template** from the left navigation.
- The certificate template module keeps **one** entry in the navigation: the **template grid**.
- The grid's existing **Create Template** button is the only route into the creation flow.
- The creation flow itself is unchanged by this item — only how it is reached.

> This mirrors C-03 in the course module, where the separate Course Creation nav entry is also removed. Apply the same pattern: a module has one nav entry, and creation starts from the grid.

---

## 3. Template Creation — Settings

### CT-02 · Paper standard

| Before | After |
|---|---|
| A list of standard sizes plus a **Custom** option with width and height inputs | The standard sizes only |

- Remove the **Custom** option from the dropdown.
- Remove the width and height inputs that appeared with it.
- ⚠️ **Existing templates saved on a custom size** need a decision: migrate each to the nearest standard size, or leave them rendering at their stored size and block further edits to the size. Confirm which — silently re-sizing a live template changes certificates already in circulation.

### CT-03 · Remove Template Visibility

- Delete the **Template Visibility** field and anything that depends on it.
- Remove the visibility column, badge or filter from the template grid if present.

> ⚠️ **Confirm what governs access instead.** Visibility previously decided who could see and use a template. With it gone, confirm the replacement: every template is available to every user who can reach the module, and access is governed by role alone. If templates were ever intended to be shareable across LMS instances, that now has nowhere to be expressed.

### CT-04 · Certificate artwork — upload only

| Before | After |
|---|---|
| Pre-defined artwork to choose from, plus an upload option | **Upload file** only |

- Remove the pre-defined artwork library, its previews and its selection control.
- Keep a single **Upload File** control.
- Accepted formats, size cap and dimension guidance stay as they are. ⚠️ Confirm the accepted list — a certificate background is usually a high-resolution PNG, JPEG or PDF.
- Where no artwork is uploaded, the certificate renders on a plain background. Confirm whether that is permitted or whether artwork is mandatory.

### CT-05 · Remove Credential Classification / Type

- Delete the **Credential Classification** / **Type** field from the certificate creation screen.
- Remove it from the review summary and from the template grid if it appears as a column or filter.

> ⚠️ **Check what reads this field.** If reporting, search or the trainee's credential wallet grouped certificates by classification, that grouping disappears with the field. Confirm nothing downstream depends on it before removing.

---

## 4. The Template Designer

Three removals and one addition. Together they turn the designer from a free-positioning canvas into a **slot-based layout**.

### CT-06 · Remove the position canvas

- Remove free positioning — dragging an element to an arbitrary x/y point on the certificate.

### CT-07 · Remove layer ordering

- Remove the layer list, and the bring-forward / send-backward controls.

> ⚠️ **These two together need a replacement, and it must be specified before the designer can be built.** With no canvas and no layers, elements have to go somewhere. The workable model is a **fixed layout with named slots** — header, body, name block, signature row, footer — where the author fills slots rather than placing elements. Three things to confirm:
>
> 1. **What the slots are**, and how many.
> 2. **Whether a slot can be left empty**, and what the certificate does with the gap.
> 3. **Whether the author can reorder slots at all**, or the layout is entirely fixed.
>
> Until this is answered, CT-08 and CT-09 have nowhere to place what they add.

### CT-08 · Fixed curriculum name block

| Before | After |
|---|---|
| Separate **Course Name**, **Plan Name** and **Phase Name** fields the author adds to the template | One **fixed name block** in the certificate body, present in every template |

**Behaviour**

- The block sits in the **body of the certificate** and is part of every template by default.
- It **resolves at issue time** to whichever name applies to the level the certificate was issued for:

| Certificate issued for | The block shows |
|---|---|
| A course | The course name |
| A phase | The phase name |
| A plan | The plan name |

- **The block cannot be removed** from the template. No delete control, no hide toggle.
- Remove the three separate name fields from the element list — the author no longer adds them.

**What the author may still change** — ⚠️ confirm each:

- Font, size and colour of the block.
- Any wording around it — *"has successfully completed"* before the name, for instance.
- Whether the block's position within the body is adjustable at all, given CT-06.

> **Why this matters for the build:** one template now serves course, phase and plan certificates. The template no longer needs to know which level it is for — the name resolves when the certificate is issued. Confirm that reading, because the alternative is that each template is still tied to one level and the block simply saves the author a step.

### CT-09 · Picture element

Add an element the author can place in the template for images.

| # | Field | Control | Note |
|---|---|---|---|
| 1 | **Image type** | Select | **Signature** · **Organisation logo** |
| 2 | **Image file** | Upload | PNG with transparency is the usual case for both |
| 3 | **Label** | Text | Optional — the name and title printed under a signature |

**Rules**

- More than one picture element may be added — a certificate commonly carries two or three signatures plus a logo.
- Signatures sit in the **signature row**; the logo usually sits in the **header**. Which slot each image type may occupy depends on the slot model confirmed under CT-06/CT-07.
- Accepted formats and size cap: ⚠️ confirm. A transparent PNG is the practical requirement for a signature.

> ⚠️ **Confirm the relationship to the Signatory module.** Signatories are already maintained as records elsewhere, with names, titles and signature images. Two readings:
>
> **(A)** This picture element is a **free upload**, unconnected to the signatory records.
> **(B)** It **selects a signatory**, and the image and label come from that record.
>
> **(B) is the stronger design** — it keeps signatures consistent across templates and means a change of signatory updates every template rather than needing each one re-uploaded. But it is a different control from what the change request describes. Confirm which is wanted.

---

## 5. Individual Mapping

### CT-10 · Show existing mappings only

| Before | After |
|---|---|
| A mapping screen with an **Attach to Curriculum Target** section for creating new mappings | A **read-only list** of mappings that already exist for this template |

**Behaviour**

- The **Individual Mapping** button opens a list showing where this template is already in use.
- Each row names the target and its level — **course**, **phase** or **plan**.
- The list is **read-only**. No attach, no detach, no create.
- Remove the **Attach to Curriculum Target** section entirely.

**Suggested columns**

| Column | Content |
|---|---|
| Target name | The course, phase or plan the template is attached to |
| Level | Course · Phase · Plan |
| LMS | Where it is used, where templates span more than one |
| Attached on | Date, `DD/MM/YYYY` |

- Where the template is attached to nothing: *"This template is not attached to any course, phase or plan."*

> ⚠️ **Two things to confirm.**
>
> 1. **Where attaching now happens.** Removing the attach section from here means a template is selected from the **course, phase or plan** side — chosen during course creation or plan creation, as those specs describe. Confirm that is the intended direction, because otherwise nothing attaches a template to anything.
> 2. **The change request says "course, certificate and plan."** Given CT-08 names course, plan and phase, this reads as a slip for **course, phase and plan**. The spec above assumes that. Confirm — a certificate mapped to another certificate has no meaning in the current model.

---

## 6. Validation

**Blocking before a template can be saved or published**

- Template name empty.
- **Paper standard not selected** (CT-02).
- **A picture element with no image file uploaded** (CT-09).
- **An image file that is not an accepted format, or over the size cap** (CT-09).
- A required slot left empty, once the slot model is confirmed (CT-06, CT-07).

**Warnings**

- **No certificate artwork uploaded** — the certificate will render on a plain background (CT-04).
- **No signature image added** — most certificates carry at least one (CT-09).
- A template saved on a legacy custom paper size (CT-02).

---

## 7. Open Items — confirm before build

1. **What replaces the canvas and layers** (CT-06, CT-07) — the slot model, how many slots, whether slots can be empty or reordered. **This blocks the designer screen entirely.**
2. **Existing templates on a custom paper size** (CT-02) — migrate, or freeze?
3. **What governs template access** now that visibility is gone (CT-03)?
4. **Is certificate artwork mandatory** (CT-04), and what formats are accepted?
5. **Does anything downstream read Credential Classification** before it is removed (CT-05)?
6. **Does one template now serve all three levels** (CT-08), or is a template still tied to one?
7. **What the author may style on the fixed name block** (CT-08) — font and wording only, or position too?
8. **Picture element — free upload or signatory selection** (CT-09)? Recommendation: signatory selection.
9. **Where template attachment now happens** (CT-10) — from the course and plan side?
10. **"Course, certificate and plan" in the mapping list** (CT-10) — confirm this means course, **phase** and plan.

---

*End of certificate change specification v1.0. Every item from the change request is carried above with an ID; items marked ⚠️ need a decision before the affected screen can be built. CT-06 and CT-07 are the blocking pair — the designer cannot be built until the replacement layout model is agreed.*

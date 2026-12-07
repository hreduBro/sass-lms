import {
  Component,
  ChangeDetectionStrategy,
  OnInit,
  OnDestroy,
  inject,
  signal,
  computed,
  effect,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { LmsDataService } from '../../../services/lms-data.service';
import { TraineePlanService } from '../../../services/trainee-plan.service';
import {
  CourseEntity,
  CourseStructureNode,
  CourseContentItem,
  AssessmentQuestion,
  formatCourseDuration
} from '../../../models/course.model';
import { TraineeCredential } from '../../../models/trainee-plan.model';
import { CertificatePreviewModalComponent } from '../components/certificate-preview-modal.component';

export interface FlattenedCourseItem {
  item: CourseContentItem;
  topSectionIndex: number;
  topSectionId: string;
  topSectionTitle: string;
  layerBreadcrumb: string[];
  globalIndex: number;
}

export interface AssessmentAttemptRecord {
  attemptNumber: number;
  submittedAt: string;
  gradingMode: 'auto' | 'manual';
  scorePercent?: number;
  correctCount?: number;
  totalQuestions?: number;
  passed?: boolean;
  status: 'passed' | 'failed' | 'pending_review';
  answers: Record<string, number>;
  writtenResponse?: string;
}

export interface ItemProgressState {
  completed: boolean;
  inProgress: boolean;
  mediaSeconds?: number;
  mediaDuration?: number;
  mediaPercent?: number;
  completedAt?: string;
  assessmentAttempts?: AssessmentAttemptRecord[];
  draftAnswers?: Record<string, number>;
  draftWrittenResponse?: string;
  draftTimeRemainingSec?: number;
  assessmentStarted?: boolean;
}

export interface PersistedCourseProgress {
  items: Record<string, ItemProgressState>;
  lastItemId?: string;
  completedAt?: string;
}

export type OutlineItemStatus = 'complete' | 'in_progress' | 'available' | 'locked';

const STORAGE_PREFIX = 'onelms_trainee_course_v1_';

@Component({
  selector: 'app-trainee-course-learning',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, CertificatePreviewModalComponent],
  templateUrl: './trainee-course-learning.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TraineeCourseLearningComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  lms = inject(LmsDataService);
  traineeService = inject(TraineePlanService);

  @ViewChild('videoPlayerRef') videoPlayerRef?: ElementRef<HTMLVideoElement>;
  @ViewChild('audioPlayerRef') audioPlayerRef?: ElementRef<HTMLAudioElement>;
  @ViewChild('playerAnchor') playerAnchor?: ElementRef<HTMLElement>;

  // Route Context
  routeCourseId = signal<string | null>(null);
  routePlanId = signal<string | null>(null);
  routeComponentId = signal<string | null>(null);
  activeItemId = signal<string | null>(null);

  // Mobile Outline Drawer & Section Collapse State
  mobileOutlineOpen = signal<boolean>(false);
  collapsedNodeIds = signal<Record<string, boolean>>({});
  lockedNotice = signal<string | null>(null);

  // Persisted Learner Progress
  progressMap = signal<PersistedCourseProgress>({ items: {} });

  // Media Playback Fallback & Resume UI
  videoErrorFallback = signal<boolean>(false);
  audioErrorFallback = signal<boolean>(false);
  resumedTimestampLabel = signal<string | null>(null);
  simMediaPlaying = signal<boolean>(false);
  private simMediaInterval: ReturnType<typeof setInterval> | null = null;

  // Assessment Runtime UI State
  assessmentStage = signal<'brief' | 'in_progress' | 'result'>('brief');
  showSubmitConfirm = signal<boolean>(false);
  remainingSeconds = signal<number>(0);
  private assessmentTimerInterval: ReturnType<typeof setInterval> | null = null;

  // Credential Preview Modal
  previewCredential = signal<TraineeCredential | null>(null);

  // Plan context (if opened from /my-plans/:planId/course/:componentId)
  planContext = computed(() => {
    const planId = this.routePlanId();
    const componentId = this.routeComponentId();
    if (!planId || !componentId) return null;
    const summary = this.traineeService.getPlanSummary(planId);
    if (!summary) return null;
    const comp = summary.scopedComponents.find(c => c.id === componentId);
    if (!comp) return null;
    return { plan: summary.plan, component: comp };
  });

  // Resolved CourseEntity (from catalog or synthesized self-paced course for plan component)
  course = computed<CourseEntity | null>(() => {
    const cid = this.routeCourseId();
    const allCourses = this.lms.courseEntities();
    if (cid) {
      const direct = allCourses.find(c => c.courseId === cid);
      if (direct) return direct;
      return allCourses[0] || null;
    }

    const pCtx = this.planContext();
    if (pCtx) {
      const comp = pCtx.component;
      const byId = allCourses.find(c => c.courseId === comp.id || c.courseId === comp.source?.itemId);
      if (byId) return byId;
      const nameLower = comp.name.toLowerCase();
      const byTitle = allCourses.find(
        c => c.title.toLowerCase() === nameLower || c.title.toLowerCase().includes(nameLower.slice(0, 18))
      );
      if (byTitle) return byTitle;
      return this.buildSelfPacedCourseFromPlanComponent(pCtx.plan.name, comp.id, comp.name, comp.description || '');
    }

    return allCourses[0] || null;
  });

  // Storage key unique per persona + course
  storageKey = computed(() => {
    const c = this.course();
    const personaId = this.traineeService.activePersona()?.id || 'default';
    const ctxSuffix = this.routeComponentId() ? `_${this.routeComponentId()}` : '';
    return `${STORAGE_PREFIX}${personaId}_${c?.courseId || 'unknown'}${ctxSuffix}`;
  });

  // Flattened ordered items across 1, 2, or 3 dynamic layers
  flattenedItems = computed<FlattenedCourseItem[]>(() => {
    const c = this.course();
    if (!c) return [];
    const result: FlattenedCourseItem[] = [];
    let globalIndex = 0;

    const walk = (
      nodes: CourseStructureNode[],
      topIdx: number,
      topNode: CourseStructureNode | null,
      crumbs: string[]
    ) => {
      const sortedNodes = [...(nodes || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
      sortedNodes.forEach((node, idx) => {
        const effectiveTopIdx = topNode ? topIdx : idx;
        const effectiveTopNode = topNode || node;
        const nextCrumbs = [...crumbs, node.title];

        if (node.content && node.content.length > 0) {
          const sortedItems = [...node.content].sort((a, b) => (a.order || 0) - (b.order || 0));
          for (const item of sortedItems) {
            // CR-08: Outside-system paper assessments must never appear in the trainee learning player
            if (item.repositoryItemId) {
              const linkedRepo = this.lms.repositoryItems().find(r => r.id === item.repositoryItemId);
              const cfg = linkedRepo?.contentConfig as { markingMethod?: string; manualLocation?: string } | undefined;
              if (cfg?.markingMethod === 'manual' && cfg?.manualLocation === 'outside_system') {
                continue;
              }
            }
            result.push({
              item,
              topSectionIndex: effectiveTopIdx,
              topSectionId: effectiveTopNode.nodeId,
              topSectionTitle: effectiveTopNode.title,
              layerBreadcrumb: nextCrumbs,
              globalIndex: globalIndex++
            });
          }
        }
        if (node.children && node.children.length > 0) {
          walk(node.children, effectiveTopIdx, effectiveTopNode, nextCrumbs);
        }
      });
    };

    walk(c.structure || [], 0, null, []);
    return result;
  });

  // Sequential progression flag from course gradingPolicy
  isSequentialProgression = computed(() => {
    const mode = this.course()?.gradingPolicy?.sectionProgression;
    return mode === 'sequential';
  });

  // Layer 1 top-level section lock map
  sectionLockMap = computed<Record<string, { locked: boolean; reason?: string }>>(() => {
    const c = this.course();
    const flat = this.flattenedItems();
    const prog = this.progressMap().items;
    const map: Record<string, { locked: boolean; reason?: string }> = {};
    if (!c) return map;

    const topNodes = [...(c.structure || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    if (!this.isSequentialProgression()) {
      topNodes.forEach(n => {
        map[n.nodeId] = { locked: false };
      });
      return map;
    }

    let previousSectionComplete = true;
    let blockingSectionTitle = '';

    for (const node of topNodes) {
      if (!previousSectionComplete) {
        map[node.nodeId] = {
          locked: true,
          reason: `Opens when you complete ${blockingSectionTitle}.`
        };
      } else {
        map[node.nodeId] = { locked: false };
      }

      const sectionItems = flat.filter(f => f.topSectionId === node.nodeId);
      const sectionDone =
        sectionItems.length === 0 ||
        sectionItems.every(f => {
          const st = prog[f.item.contentId];
          if (!st) return false;
          if (st.completed) return true;
          // Manually marked assessments unlock next items once submitted for instructor review
          const lastAttempt = st.assessmentAttempts?.[st.assessmentAttempts.length - 1];
          return lastAttempt?.status === 'pending_review';
        });

      if (!sectionDone && previousSectionComplete) {
        previousSectionComplete = false;
        blockingSectionTitle = node.title;
      }
    }

    return map;
  });

  // Active item wrapper
  activeEntry = computed<FlattenedCourseItem | null>(() => {
    const flat = this.flattenedItems();
    if (flat.length === 0) return null;
    const id = this.activeItemId();
    if (id) {
      const found = flat.find(f => f.item.contentId === id);
      if (found && !this.isEntryLocked(found)) {
        return found;
      }
    }
    const firstUnlocked = flat.find(f => !this.isEntryLocked(f));
    return firstUnlocked || flat[0];
  });

  activeItem = computed<CourseContentItem | null>(() => this.activeEntry()?.item || null);

  activeItemProgress = computed<ItemProgressState>(() => {
    const item = this.activeItem();
    if (!item) return { completed: false, inProgress: false };
    return this.progressMap().items[item.contentId] || { completed: false, inProgress: false };
  });

  // Course Assessments list & metrics
  assessmentEntries = computed(() =>
    this.flattenedItems().filter(f => f.item.family === 'assessment')
  );

  hasAssessments = computed(() => this.assessmentEntries().length > 0);

  totalItemsCount = computed(() => this.flattenedItems().length);

  completedItemsCount = computed(() => {
    const prog = this.progressMap().items;
    return this.flattenedItems().filter(f => {
      const st = prog[f.item.contentId];
      if (!st) return false;
      if (st.completed) return true;
      return false;
    }).length;
  });

  allItemsCompletedOrSubmitted = computed(() => {
    const flat = this.flattenedItems();
    if (flat.length === 0) return false;
    const prog = this.progressMap().items;
    return flat.every(f => {
      const st = prog[f.item.contentId];
      if (!st) return false;
      if (st.completed) return true;
      const lastAttempt = st.assessmentAttempts?.[st.assessmentAttempts.length - 1];
      return lastAttempt?.status === 'pending_review' || lastAttempt?.status === 'failed';
    });
  });

  overallProgressPercent = computed(() => {
    const total = this.totalItemsCount();
    if (total === 0) return 0;
    return Math.round((this.completedItemsCount() / total) * 100);
  });

  // Passing rule evaluation
  passingRuleEvaluation = computed<{
    allContentDone: boolean;
    allAssessmentsPassed: boolean;
    hasPendingManualAssessment: boolean;
    hasFailedAssessment: boolean;
    isCoursePassed: boolean;
    plainLanguageRule: string;
    notEarnedReason: string | null;
  }>(() => {
    const c = this.course();
    const flat = this.flattenedItems();
    const prog = this.progressMap().items;
    const rule = c?.passingRule || {
      completeAllContent: true,
      passAssessment: this.hasAssessments(),
      combinator: 'AND' as const
    };

    const learningItems = flat.filter(f => f.item.family === 'learning');
    const assessmentItems = flat.filter(f => f.item.family === 'assessment');

    const allContentDone =
      learningItems.length === 0 || learningItems.every(f => !!prog[f.item.contentId]?.completed);

    let allAssessmentsPassed = true;
    let hasPendingManualAssessment = false;
    let hasFailedAssessment = false;
    let pendingTitle = '';
    let failedTitle = '';

    for (const entry of assessmentItems) {
      const st = prog[entry.item.contentId];
      const attempts = st?.assessmentAttempts || [];
      const hasPassed = attempts.some(a => a.status === 'passed') || !!st?.completed;
      const latest = attempts[attempts.length - 1];
      if (!hasPassed) {
        allAssessmentsPassed = false;
        if (latest?.status === 'pending_review') {
          hasPendingManualAssessment = true;
          pendingTitle = pendingTitle || entry.item.title;
        } else if (latest?.status === 'failed') {
          hasFailedAssessment = true;
          failedTitle = failedTitle || entry.item.title;
        }
      }
    }

    const requiresContent = rule.completeAllContent !== false;
    const requiresAssessment = !!rule.passAssessment && assessmentItems.length > 0;

    let plainLanguageRule = 'Complete every item in this course.';
    if (requiresContent && requiresAssessment) {
      plainLanguageRule = 'Complete every item and pass the course assessment.';
    } else if (!requiresContent && requiresAssessment) {
      plainLanguageRule = 'Pass the course assessment.';
    }

    const isCoursePassed =
      flat.length > 0 &&
      (!requiresContent || allContentDone) &&
      (!requiresAssessment || allAssessmentsPassed);

    let notEarnedReason: string | null = null;
    if (!isCoursePassed && this.allItemsCompletedOrSubmitted()) {
      if (requiresAssessment && hasPendingManualAssessment) {
        notEarnedReason = `Not earned yet — "${pendingTitle}" is awaiting instructor review.`;
      } else if (requiresAssessment && hasFailedAssessment) {
        notEarnedReason = `Not earned — passing score not achieved on "${failedTitle}".`;
      } else if (requiresAssessment && !allAssessmentsPassed) {
        notEarnedReason = 'Not earned — course assessment has not been passed.';
      } else if (requiresContent && !allContentDone) {
        notEarnedReason = 'Not earned — complete all remaining learning items.';
      }
    }

    return {
      allContentDone,
      allAssessmentsPassed,
      hasPendingManualAssessment,
      hasFailedAssessment,
      isCoursePassed,
      plainLanguageRule,
      notEarnedReason
    };
  });

  // Header Primary CTA Label
  headerCtaLabel = computed<'Start' | 'Continue' | 'Review'>(() => {
    if (this.passingRuleEvaluation().isCoursePassed) return 'Review';
    const prog = this.progressMap().items;
    const hasAnyActivity = Object.values(prog).some(
      st => st.completed || st.inProgress || (st.assessmentAttempts && st.assessmentAttempts.length > 0)
    );
    return hasAnyActivity ? 'Continue' : 'Start';
  });

  // Skills resolved with name + cluster
  resolvedSkills = computed<{ name: string; cluster: string }[]>(() => {
    const c = this.course();
    if (!c || !c.skills || c.skills.length === 0) return [];
    const catalogSkills = this.lms.skills();
    return c.skills.map(skillRef => {
      const match = catalogSkills.find(
        s => s.skillId === skillRef || s.name.toLowerCase() === skillRef.toLowerCase()
      );
      return {
        name: match?.name || skillRef,
        cluster: match?.clusterName || c.category || 'Core Competency'
      };
    });
  });

  // Course-level instructors
  courseInstructors = computed(() => {
    const c = this.course();
    if (!c) return [];
    return c.courseInstructors || [];
  });

  // Resolved Certificate & Badge credentials for "What you earn"
  earnedCredentialsConfig = computed<{
    certificate?: { name: string; templateId: string; credential: TraineeCredential };
    badge?: { name: string; templateId: string; credential: TraineeCredential };
  }>(() => {
    const c = this.course();
    if (!c) return {};
    const evalState = this.passingRuleEvaluation();
    const isEarned = evalState.isCoursePassed;
    const personaName = this.traineeService.activePersona()?.name || 'Learner';
    const issueDate = this.progressMap().completedAt || this.formatTodayDDMMYYYY();

    const certName =
      c.certificateTemplateName ||
      this.lms.certificateTemplates().find(t => t.id === c.certificateTemplateId)?.name;
    const badgeName =
      c.badgeTemplateName ||
      this.lms.badgeTemplates().find(b => b.templateId === c.badgeTemplateId)?.name;

    const result: {
      certificate?: { name: string; templateId: string; credential: TraineeCredential };
      badge?: { name: string; templateId: string; credential: TraineeCredential };
    } = {};

    if (certName || c.certificateTemplateId) {
      const displayName = certName || 'Course Completion Certificate';
      result.certificate = {
        name: displayName,
        templateId: c.certificateTemplateId || 'cert-course',
        credential: {
          id: `cert-${c.courseId}`,
          type: 'certificate',
          title: displayName,
          subtitle: `Awarded for completing ${c.title}`,
          planId: this.routePlanId() || c.courseId,
          planName: this.planContext()?.plan.name || c.title,
          componentId: c.courseId,
          issueDate: isEarned ? issueDate : undefined,
          verificationCode: isEarned ? `CERT-${c.courseId.toUpperCase().slice(-6)}-2026` : undefined,
          recipientName: personaName,
          status: isEarned ? 'Earned' : 'Locked',
          grade: isEarned ? 'Passed' : undefined,
          signatoryName: c.courseInstructors?.[0]?.name || 'Farhana Ahmed',
          signatoryTitle: c.courseInstructors?.[0]?.title || 'Director of Learning & Development'
        }
      };
    }

    if (badgeName || c.badgeTemplateId) {
      const displayName = badgeName || `${c.title} Badge`;
      result.badge = {
        name: displayName,
        templateId: c.badgeTemplateId || 'badge-course',
        credential: {
          id: `badge-${c.courseId}`,
          type: 'badge',
          title: displayName,
          subtitle: `Digital Competency Badge • ${c.category}`,
          planId: this.routePlanId() || c.courseId,
          planName: this.planContext()?.plan.name || c.title,
          componentId: c.courseId,
          issueDate: isEarned ? issueDate : undefined,
          verificationCode: isEarned ? `BDG-${c.courseId.toUpperCase().slice(-6)}-2026` : undefined,
          recipientName: personaName,
          status: isEarned ? 'Earned' : 'Locked',
          skills: this.resolvedSkills().map(s => s.name)
        }
      };
    }

    return result;
  });

  // Safe embedded URL for link items
  activeEmbeddedUrl = computed<SafeResourceUrl | null>(() => {
    const item = this.activeItem();
    if (!item || item.family !== 'learning') return null;
    const url = item.learning?.mediaUrl?.trim();
    if (!url || !/^https?:\/\//i.test(url)) return null;
    if (this.isLinkItem(item)) {
      return this.sanitizer.bypassSecurityTrustResourceUrl(url);
    }
    return null;
  });

  // Active assessment questions (real or clean fallback for auto quizzes)
  activeAssessmentQuestions = computed<AssessmentQuestion[]>(() => {
    const item = this.activeItem();
    if (!item || item.family !== 'assessment') return [];
    if (item.assessment?.questions && item.assessment.questions.length > 0) {
      return item.assessment.questions;
    }
    return this.buildFallbackQuestions(item.title, this.course()?.title || 'Course');
  });

  // Previous / Next navigation entries
  previousEntry = computed<FlattenedCourseItem | null>(() => {
    const curr = this.activeEntry();
    if (!curr || curr.globalIndex <= 0) return null;
    return this.flattenedItems()[curr.globalIndex - 1] || null;
  });

  nextEntry = computed<FlattenedCourseItem | null>(() => {
    const curr = this.activeEntry();
    const flat = this.flattenedItems();
    if (!curr || curr.globalIndex >= flat.length - 1) return null;
    return flat[curr.globalIndex + 1] || null;
  });

  isNextEntryLocked = computed(() => {
    const next = this.nextEntry();
    return next ? this.isEntryLocked(next) : false;
  });

  nextEntryLockReason = computed(() => {
    const next = this.nextEntry();
    if (!next) return null;
    return this.getEntryLockReason(next);
  });

  constructor() {
    // Load persisted progress whenever storageKey changes
    effect(() => {
      const key = this.storageKey();
      const loaded = this.loadProgressFromStorage(key);
      this.progressMap.set(loaded);

      // Determine initial active item from query param, last item, or first unlocked
      const queryItem = this.route.snapshot.queryParamMap.get('item');
      const flat = this.flattenedItems();
      if (flat.length > 0) {
        const candidate =
          (queryItem && flat.find(f => f.item.contentId === queryItem)) ||
          (loaded.lastItemId && flat.find(f => f.item.contentId === loaded.lastItemId)) ||
          flat[0];
        if (candidate) {
          this.activeItemId.set(candidate.item.contentId);
        }
      }
    });

    // Sync assessment stage when active item switches
    effect(() => {
      const item = this.activeItem();
      this.stopTimers();
      this.showSubmitConfirm.set(false);
      this.videoErrorFallback.set(false);
      this.audioErrorFallback.set(false);
      this.resumedTimestampLabel.set(null);

      if (!item) return;

      const st = this.progressMap().items[item.contentId];
      if (item.family === 'assessment') {
        if (st?.assessmentStarted) {
          this.assessmentStage.set('in_progress');
          const defaultSec = Math.max(5, item.assessment?.durationMinutes || 15) * 60;
          const savedSec = st.draftTimeRemainingSec !== undefined ? st.draftTimeRemainingSec : defaultSec;
          this.remainingSeconds.set(savedSec);
          this.startAssessmentTimer();
        } else if (st?.assessmentAttempts && st.assessmentAttempts.length > 0) {
          this.assessmentStage.set('result');
        } else {
          this.assessmentStage.set('brief');
        }
      } else {
        this.assessmentStage.set('brief');
        if ((this.isVideoItem(item) || this.isAudioItem(item)) && st?.mediaSeconds && st.mediaSeconds > 3 && !st.completed) {
          this.resumedTimestampLabel.set(this.formatMediaTime(st.mediaSeconds));
        }
      }
    });
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.routeCourseId.set(params.get('id'));
      this.routePlanId.set(params.get('planId'));
      this.routeComponentId.set(params.get('componentId'));
    });

    this.route.queryParamMap.subscribe(q => {
      const itemId = q.get('item');
      if (itemId && itemId !== this.activeItemId()) {
        const target = this.flattenedItems().find(f => f.item.contentId === itemId);
        if (target && !this.isEntryLocked(target)) {
          this.activeItemId.set(itemId);
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.stopTimers();
  }

  private stopTimers(): void {
    if (this.assessmentTimerInterval) {
      clearInterval(this.assessmentTimerInterval);
      this.assessmentTimerInterval = null;
    }
    if (this.simMediaInterval) {
      clearInterval(this.simMediaInterval);
      this.simMediaInterval = null;
    }
    this.simMediaPlaying.set(false);
  }

  // =========================================================================
  // NAVIGATION & OUTLINE HELPERS
  // =========================================================================

  getLayerLabel(layerNumber: number): string {
    const labels = this.course()?.structureConfig?.layerLabels || ['Section', 'Topic', 'Lesson'];
    return labels[layerNumber - 1] || `Layer ${layerNumber}`;
  }

  toggleNodeCollapse(nodeId: string): void {
    this.collapsedNodeIds.update(map => ({ ...map, [nodeId]: !map[nodeId] }));
  }

  isNodeCollapsed(nodeId: string): boolean {
    return !!this.collapsedNodeIds()[nodeId];
  }

  isSectionLocked(topSectionId: string): boolean {
    return !!this.sectionLockMap()[topSectionId]?.locked;
  }

  getSectionLockReason(topSectionId: string): string | undefined {
    return this.sectionLockMap()[topSectionId]?.reason;
  }

  isEntryLocked(entry: FlattenedCourseItem): boolean {
    return this.isSectionLocked(entry.topSectionId);
  }

  getEntryLockReason(entry: FlattenedCourseItem): string | undefined {
    return this.getSectionLockReason(entry.topSectionId);
  }

  getItemStatus(item: CourseContentItem, topSectionId: string): OutlineItemStatus {
    if (this.isSectionLocked(topSectionId)) return 'locked';
    const st = this.progressMap().items[item.contentId];
    if (st?.completed) return 'complete';
    if (st?.inProgress || st?.assessmentStarted) return 'in_progress';
    const lastAttempt = st?.assessmentAttempts?.[st.assessmentAttempts.length - 1];
    if (lastAttempt?.status === 'pending_review' || lastAttempt?.status === 'failed') return 'in_progress';
    if (this.activeItemId() === item.contentId) return 'in_progress';
    return 'available';
  }

  getNodeProgressSummary(node: CourseStructureNode): { completed: number; total: number } {
    const prog = this.progressMap().items;
    let total = 0;
    let completed = 0;
    const count = (n: CourseStructureNode) => {
      for (const item of n.content || []) {
        total++;
        if (prog[item.contentId]?.completed) completed++;
      }
      for (const child of n.children || []) {
        count(child);
      }
    };
    count(node);
    return { completed, total };
  }

  selectItemById(contentId: string, topSectionId: string): void {
    if (this.isSectionLocked(topSectionId)) {
      const reason = this.getSectionLockReason(topSectionId) || 'Complete the previous section first.';
      this.lockedNotice.set(reason);
      return;
    }
    this.lockedNotice.set(null);
    this.activeItemId.set(contentId);
    this.mobileOutlineOpen.set(false);

    // Mark as in-progress if untouched
    const existing = this.progressMap().items[contentId];
    if (!existing || (!existing.completed && !existing.inProgress)) {
      this.updateItemProgress(contentId, prev => ({ ...prev, inProgress: true }));
    } else {
      this.persistLastItem(contentId);
    }

    // Deep-link URL update
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { item: contentId },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  handleHeaderPrimaryCta(): void {
    const flat = this.flattenedItems();
    if (flat.length === 0) return;

    let target: FlattenedCourseItem | undefined;
    if (this.headerCtaLabel() === 'Review') {
      target = flat[0];
    } else {
      const prog = this.progressMap().items;
      target =
        flat.find(f => !this.isEntryLocked(f) && !prog[f.item.contentId]?.completed) ||
        flat.find(f => !this.isEntryLocked(f)) ||
        flat[0];
    }

    if (target) {
      this.selectItemById(target.item.contentId, target.topSectionId);
    }
    this.playerAnchor?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  goToPreviousItem(): void {
    const prev = this.previousEntry();
    if (prev) {
      this.selectItemById(prev.item.contentId, prev.topSectionId);
    }
  }

  goToNextItem(): void {
    const next = this.nextEntry();
    if (!next) return;
    if (this.isEntryLocked(next)) {
      this.lockedNotice.set(this.getEntryLockReason(next) || 'Complete this section to unlock the next item.');
      return;
    }
    this.selectItemById(next.item.contentId, next.topSectionId);
  }

  // =========================================================================
  // CONTENT TYPE CLASSIFICATION & ICONS
  // =========================================================================

  isVideoItem(item: CourseContentItem): boolean {
    if (item.family !== 'learning') return false;
    return item.learning?.subtype === 'video' || item.learning?.uploadContentType === 'video';
  }

  isAudioItem(item: CourseContentItem): boolean {
    if (item.family !== 'learning') return false;
    return item.learning?.subtype === 'audio' || item.learning?.uploadContentType === 'audio';
  }

  isPdfOrDocItem(item: CourseContentItem): boolean {
    if (item.family !== 'learning') return false;
    const sub = item.learning?.subtype;
    const up = item.learning?.uploadContentType;
    return sub === 'pdf' || sub === 'document' || sub === 'slides' || up === 'pdf' || up === 'document';
  }

  isLinkItem(item: CourseContentItem): boolean {
    if (item.family !== 'learning') return false;
    const sub = item.learning?.subtype;
    const url = item.learning?.mediaUrl || '';
    return sub === 'interactive' || (sub === 'other' && /^https?:\/\//i.test(url));
  }

  isSelfReportedLearningItem(item: CourseContentItem): boolean {
    return item.family === 'learning' && !this.isVideoItem(item) && !this.isAudioItem(item);
  }

  isDownloadAllowed(item: CourseContentItem): boolean {
    return item.learning?.downloadable !== false;
  }

  getItemIcon(item: CourseContentItem): string {
    if (item.family === 'assessment') {
      return item.assessment?.subtype === 'assignment' ? 'assignment' : 'quiz';
    }
    if (this.isVideoItem(item)) return 'smart_display';
    if (this.isAudioItem(item)) return 'headphones';
    if (item.learning?.subtype === 'pdf' || item.learning?.uploadContentType === 'pdf') return 'picture_as_pdf';
    if (this.isPdfOrDocItem(item)) return 'description';
    if (this.isLinkItem(item)) return 'open_in_new';
    return 'article';
  }

  getItemTypeLabel(item: CourseContentItem): string {
    if (item.family === 'assessment') {
      if (item.assessment?.subtype === 'assignment') return 'Assignment';
      if (item.assessment?.subtype === 'questionnaire') return 'Questionnaire';
      return 'Quiz';
    }
    if (this.isVideoItem(item)) return 'Video';
    if (this.isAudioItem(item)) return 'Audio';
    if (item.learning?.subtype === 'pdf' || item.learning?.uploadContentType === 'pdf') return 'PDF Document';
    if (item.learning?.subtype === 'slides') return 'Presentation';
    if (this.isPdfOrDocItem(item)) return 'Document';
    if (this.isLinkItem(item)) return 'Embedded Resource';
    return 'Reading';
  }

  getItemDurationMinutes(item: CourseContentItem): number {
    if (item.family === 'assessment') return item.assessment?.durationMinutes || 15;
    return item.learning?.durationMinutes || 10;
  }

  formatDuration(mins: number): string {
    return formatCourseDuration(mins);
  }

  formatMediaTime(sec: number): string {
    const safe = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // =========================================================================
  // MEDIA PLAYBACK (VIDEO & AUDIO) WITH RESUME & AUTO-COMPLETION
  // =========================================================================

  getVideoSource(item: CourseContentItem): string {
    if (item.learning?.fileDataUrl) return item.learning.fileDataUrl;
    if (item.learning?.mediaUrl && /\.(mp4|webm|ogg)(\?.*)?$/i.test(item.learning.mediaUrl)) {
      return item.learning.mediaUrl;
    }
    return 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
  }

  getAudioSource(item: CourseContentItem): string {
    if (item.learning?.fileDataUrl) return item.learning.fileDataUrl;
    if (item.learning?.mediaUrl && /\.(mp3|wav|ogg|m4a)(\?.*)?$/i.test(item.learning.mediaUrl)) {
      return item.learning.mediaUrl;
    }
    return 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';
  }

  onVideoLoadedMetadata(el: HTMLVideoElement, item: CourseContentItem): void {
    const saved = this.progressMap().items[item.contentId]?.mediaSeconds || 0;
    if (saved > 1 && el.duration && saved < el.duration - 1) {
      el.currentTime = saved;
    }
  }

  onVideoTimeUpdate(el: HTMLVideoElement, item: CourseContentItem): void {
    if (!el.duration || isNaN(el.duration)) return;
    const pct = Math.min(100, Math.round((el.currentTime / el.duration) * 100));
    const reachedThreshold = pct >= 90;
    const prev = this.progressMap().items[item.contentId];
    const shouldSave =
      !prev ||
      Math.abs((prev.mediaSeconds || 0) - el.currentTime) >= 1 ||
      (reachedThreshold && !prev.completed);

    if (shouldSave) {
      this.updateItemProgress(item.contentId, p => ({
        ...p,
        inProgress: true,
        mediaSeconds: el.currentTime,
        mediaDuration: el.duration,
        mediaPercent: Math.max(p.mediaPercent || 0, pct),
        completed: p.completed || reachedThreshold,
        completedAt: p.completedAt || (reachedThreshold ? this.formatTodayDDMMYYYY() : undefined)
      }));
    }
  }

  onVideoEnded(item: CourseContentItem): void {
    this.updateItemProgress(item.contentId, p => ({
      ...p,
      inProgress: false,
      mediaPercent: 100,
      completed: true,
      completedAt: p.completedAt || this.formatTodayDDMMYYYY()
    }));
  }

  onAudioLoadedMetadata(el: HTMLAudioElement, item: CourseContentItem): void {
    const saved = this.progressMap().items[item.contentId]?.mediaSeconds || 0;
    if (saved > 1 && el.duration && saved < el.duration - 1) {
      el.currentTime = saved;
    }
  }

  onAudioTimeUpdate(el: HTMLAudioElement, item: CourseContentItem): void {
    if (!el.duration || isNaN(el.duration)) return;
    const pct = Math.min(100, Math.round((el.currentTime / el.duration) * 100));
    const prev = this.progressMap().items[item.contentId];
    if (!prev || Math.abs((prev.mediaSeconds || 0) - el.currentTime) >= 1) {
      this.updateItemProgress(item.contentId, p => ({
        ...p,
        inProgress: true,
        mediaSeconds: el.currentTime,
        mediaDuration: el.duration,
        mediaPercent: Math.max(p.mediaPercent || 0, pct)
      }));
    }
  }

  onAudioEnded(item: CourseContentItem): void {
    this.updateItemProgress(item.contentId, p => ({
      ...p,
      inProgress: false,
      mediaPercent: 100,
      completed: true,
      completedAt: p.completedAt || this.formatTodayDDMMYYYY()
    }));
  }

  // Fallback simulated media controls (only used if remote video/audio fails to load)
  toggleSimMedia(item: CourseContentItem, isVideo: boolean): void {
    if (this.simMediaPlaying()) {
      this.stopTimers();
      return;
    }
    this.simMediaPlaying.set(true);
    const totalSec = Math.max(30, this.getItemDurationMinutes(item) * 60);
    this.simMediaInterval = setInterval(() => {
      const curr = this.progressMap().items[item.contentId]?.mediaSeconds || 0;
      const nextSec = Math.min(totalSec, curr + 5);
      const pct = Math.round((nextSec / totalSec) * 100);
      const autoComplete = isVideo ? pct >= 90 : nextSec >= totalSec;
      this.updateItemProgress(item.contentId, p => ({
        ...p,
        inProgress: true,
        mediaSeconds: nextSec,
        mediaDuration: totalSec,
        mediaPercent: Math.max(p.mediaPercent || 0, pct),
        completed: p.completed || autoComplete,
        completedAt: p.completedAt || (autoComplete ? this.formatTodayDDMMYYYY() : undefined)
      }));
      if (nextSec >= totalSec) {
        this.stopTimers();
      }
    }, 500);
  }

  seekSimMedia(item: CourseContentItem, pct: number, isVideo: boolean): void {
    const totalSec = Math.max(30, this.getItemDurationMinutes(item) * 60);
    const nextSec = Math.round((pct / 100) * totalSec);
    const autoComplete = isVideo ? pct >= 90 : pct >= 100;
    this.updateItemProgress(item.contentId, p => ({
      ...p,
      inProgress: true,
      mediaSeconds: nextSec,
      mediaDuration: totalSec,
      mediaPercent: Math.max(p.mediaPercent || 0, pct),
      completed: p.completed || autoComplete,
      completedAt: p.completedAt || (autoComplete ? this.formatTodayDDMMYYYY() : undefined)
    }));
  }

  // =========================================================================
  // SELF-REPORTED COMPLETION & DOCUMENT DOWNLOAD
  // =========================================================================

  markCurrentItemComplete(): void {
    const item = this.activeItem();
    if (!item) return;
    this.updateItemProgress(item.contentId, prev => ({
      ...prev,
      completed: true,
      inProgress: false,
      completedAt: this.formatTodayDDMMYYYY()
    }));
    this.lms.showToast(`Marked "${item.title}" as complete.`, 'success', 2500, 'Progress Saved');
  }

  downloadDocumentItem(item: CourseContentItem): void {
    if (!this.isDownloadAllowed(item)) return;
    const filename =
      item.learning?.fileName ||
      item.learning?.attachmentName ||
      `${item.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.txt`;

    if (item.learning?.fileDataUrl) {
      const a = document.createElement('a');
      a.href = item.learning.fileDataUrl;
      a.download = filename;
      a.click();
      return;
    }

    const content = [
      `${item.title}`,
      '='.repeat(item.title.length),
      '',
      item.learning?.summary || item.learning?.description || 'Course reference handout.',
      '',
      `Course: ${this.course()?.title || 'OneLMS Course'}`
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // =========================================================================
  // 4-STAGE INLINE ASSESSMENT RUNTIME
  // =========================================================================

  getMaxAttempts(item: CourseContentItem): number {
    return item.assessment?.gradingMode === 'manual' ? 2 : 3;
  }

  getAttemptsUsed(item: CourseContentItem): number {
    return this.progressMap().items[item.contentId]?.assessmentAttempts?.length || 0;
  }

  getLatestAttempt(item: CourseContentItem): AssessmentAttemptRecord | null {
    const list = this.progressMap().items[item.contentId]?.assessmentAttempts;
    if (!list || list.length === 0) return null;
    return list[list.length - 1];
  }

  getBestScore(item: CourseContentItem): number | null {
    const list = this.progressMap().items[item.contentId]?.assessmentAttempts || [];
    const scored = list.filter(a => a.scorePercent !== undefined).map(a => a.scorePercent!);
    if (scored.length === 0) return null;
    return Math.max(...scored);
  }

  canRetakeAssessment(item: CourseContentItem): boolean {
    const latest = this.getLatestAttempt(item);
    if (!latest || latest.status !== 'failed') return false;
    return this.getAttemptsUsed(item) < this.getMaxAttempts(item);
  }

  getAnsweredQuestionsCount(item: CourseContentItem): number {
    const st = this.progressMap().items[item.contentId];
    if (item.assessment?.gradingMode === 'manual') {
      return (st?.draftWrittenResponse || '').trim().length > 0 ? 1 : 0;
    }
    const answers = st?.draftAnswers || {};
    return this.activeAssessmentQuestions().filter(q => answers[q.id] !== undefined).length;
  }

  startAssessment(isRetake: boolean = false): void {
    const item = this.activeItem();
    if (!item || item.family !== 'assessment') return;
    const durationSec = Math.max(5, item.assessment?.durationMinutes || 15) * 60;

    this.updateItemProgress(item.contentId, prev => ({
      ...prev,
      inProgress: true,
      assessmentStarted: true,
      draftAnswers: isRetake ? {} : prev.draftAnswers || {},
      draftWrittenResponse: isRetake ? '' : prev.draftWrittenResponse || '',
      draftTimeRemainingSec: isRetake ? durationSec : (prev.draftTimeRemainingSec ?? durationSec)
    }));

    this.remainingSeconds.set(
      isRetake ? durationSec : (this.progressMap().items[item.contentId]?.draftTimeRemainingSec ?? durationSec)
    );
    this.assessmentStage.set('in_progress');
    this.showSubmitConfirm.set(false);
    this.startAssessmentTimer();
  }

  private startAssessmentTimer(): void {
    if (this.assessmentTimerInterval) {
      clearInterval(this.assessmentTimerInterval);
    }
    this.assessmentTimerInterval = setInterval(() => {
      const next = this.remainingSeconds() - 1;
      this.remainingSeconds.set(Math.max(0, next));
      const item = this.activeItem();
      if (item && next % 5 === 0) {
        this.updateItemProgress(item.contentId, prev => ({
          ...prev,
          draftTimeRemainingSec: Math.max(0, next)
        }));
      }
      if (next <= 0) {
        this.confirmSubmitAssessment();
      }
    }, 1000);
  }

  selectQuestionOption(questionId: string, optionIndex: number): void {
    const item = this.activeItem();
    if (!item) return;
    this.updateItemProgress(item.contentId, prev => ({
      ...prev,
      inProgress: true,
      draftAnswers: {
        ...(prev.draftAnswers || {}),
        [questionId]: optionIndex
      }
    }));
  }

  updateWrittenResponse(text: string): void {
    const item = this.activeItem();
    if (!item) return;
    this.updateItemProgress(item.contentId, prev => ({
      ...prev,
      inProgress: true,
      draftWrittenResponse: text
    }));
  }

  requestSubmitAssessment(): void {
    this.showSubmitConfirm.set(true);
  }

  cancelSubmitAssessment(): void {
    this.showSubmitConfirm.set(false);
  }

  confirmSubmitAssessment(): void {
    const item = this.activeItem();
    if (!item || item.family !== 'assessment') return;
    this.stopTimers();
    this.showSubmitConfirm.set(false);

    const prev = this.progressMap().items[item.contentId] || { completed: false, inProgress: true };
    const attempts = prev.assessmentAttempts || [];
    const attemptNumber = attempts.length + 1;
    const gradingMode = item.assessment?.gradingMode || 'auto';
    const submittedAt = this.formatNowLabel();

    if (gradingMode === 'manual') {
      const attempt: AssessmentAttemptRecord = {
        attemptNumber,
        submittedAt,
        gradingMode: 'manual',
        status: 'pending_review',
        answers: {},
        writtenResponse: prev.draftWrittenResponse || ''
      };
      this.updateItemProgress(item.contentId, p => ({
        ...p,
        inProgress: true,
        assessmentStarted: false,
        draftTimeRemainingSec: undefined,
        assessmentAttempts: [...(p.assessmentAttempts || []), attempt]
      }));
      this.assessmentStage.set('result');
      this.lms.showToast('Submission received and queued for instructor grading.', 'info', 3500, 'Assessment Submitted');
      return;
    }

    // System-marked ('auto') instant scoring
    const questions = this.activeAssessmentQuestions();
    const answers = prev.draftAnswers || {};
    let correctCount = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctAnswerIndex) {
        correctCount++;
      }
    }
    const scorePercent = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 100;
    const passMark = item.assessment?.passingScorePercent ?? 70;
    const passed = scorePercent >= passMark;

    const attempt: AssessmentAttemptRecord = {
      attemptNumber,
      submittedAt,
      gradingMode: 'auto',
      scorePercent,
      correctCount,
      totalQuestions: questions.length,
      passed,
      status: passed ? 'passed' : 'failed',
      answers: { ...answers }
    };

    this.updateItemProgress(item.contentId, p => ({
      ...p,
      completed: p.completed || passed,
      inProgress: !passed,
      completedAt: passed ? (p.completedAt || this.formatTodayDDMMYYYY()) : p.completedAt,
      assessmentStarted: false,
      draftTimeRemainingSec: undefined,
      assessmentAttempts: [...(p.assessmentAttempts || []), attempt]
    }));

    this.assessmentStage.set('result');
    if (passed) {
      this.lms.showToast(`You passed with ${scorePercent}%!`, 'success', 3500, 'Assessment Passed');
    } else {
      this.lms.showToast(`Score: ${scorePercent}%. Minimum required is ${passMark}%.`, 'warning', 3500, 'Not Passed');
    }
  }

  // =========================================================================
  // PERSISTENCE & PLAN SYNC
  // =========================================================================

  private loadProgressFromStorage(key: string): PersistedCourseProgress {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.items) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage read failures
    }
    return { items: {} };
  }

  private saveProgressToStorage(key: string, data: PersistedCourseProgress): void {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignore storage quota failures
    }
  }

  private persistLastItem(contentId: string): void {
    const next: PersistedCourseProgress = {
      ...this.progressMap(),
      lastItemId: contentId
    };
    this.progressMap.set(next);
    this.saveProgressToStorage(this.storageKey(), next);
  }

  private updateItemProgress(
    contentId: string,
    updater: (prev: ItemProgressState) => ItemProgressState
  ): void {
    const current = this.progressMap();
    const prevItem = current.items[contentId] || { completed: false, inProgress: false };
    const updatedItem = updater(prevItem);

    const nextItems = {
      ...current.items,
      [contentId]: updatedItem
    };

    const nextProgress: PersistedCourseProgress = {
      ...current,
      items: nextItems,
      lastItemId: contentId
    };

    this.progressMap.set(nextProgress);

    // Check if course completion timestamp should be stamped
    const evalAfter = this.passingRuleEvaluation();
    if (evalAfter.isCoursePassed && !nextProgress.completedAt) {
      const stamped: PersistedCourseProgress = {
        ...nextProgress,
        completedAt: this.formatTodayDDMMYYYY()
      };
      this.progressMap.set(stamped);
      this.saveProgressToStorage(this.storageKey(), stamped);
    } else {
      this.saveProgressToStorage(this.storageKey(), nextProgress);
    }

    // Sync progress back to TraineePlanService when opened from a Learning Plan
    const compId = this.routeComponentId();
    if (compId) {
      const pct = this.overallProgressPercent();
      this.traineeService.updateContentConsumption(compId, pct, evalAfter.isCoursePassed);
    }
  }

  openCredentialModal(cred: TraineeCredential): void {
    if (cred.status !== 'Earned') return;
    this.previewCredential.set(cred);
  }

  private formatTodayDDMMYYYY(): string {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  private formatNowLabel(): string {
    const d = new Date();
    return `${this.formatTodayDDMMYYYY()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  // =========================================================================
  // SELF-PACED FALLBACK BUILDERS (FOR PLAN COMPONENTS & QUESTIONS)
  // =========================================================================

  private buildFallbackQuestions(assessmentTitle: string, courseTitle: string): AssessmentQuestion[] {
    return [
      {
        id: 'fb-q1',
        question: `What is the primary goal emphasized in "${courseTitle}"?`,
        options: [
          'Skipping documented field verification steps for speed',
          'Applying standardized, transparent, and ethical operational practices',
          'Delegating all quality checks to external contractors',
          'Recording observations only at the end of the quarter'
        ],
        correctAnswerIndex: 1,
        explanation: 'Standardized, transparent, and ethical practices ensure reliability and client trust.',
        points: 25
      },
      {
        id: 'fb-q2',
        question: `Before finalizing a milestone related to "${assessmentTitle}", what should a practitioner confirm?`,
        options: [
          'That supporting records and client disclosures are complete and accurate',
          'That no review notes were entered into the log',
          'That optional guidelines replace mandatory compliance checks',
          'That approvals are requested informally without documentation'
        ],
        correctAnswerIndex: 0,
        explanation: 'Complete records and clear client disclosures are mandatory compliance checkpoints.',
        points: 25
      },
      {
        id: 'fb-q3',
        question: 'When an exception or discrepancy is observed during self-paced application, what is the right next step?',
        options: [
          'Ignore minor discrepancies to avoid delays',
          'Document the finding clearly and escalate through the designated channel',
          'Overwrite previous records without leaving an audit trail',
          'Wait until the annual review to mention it'
        ],
        correctAnswerIndex: 1,
        explanation: 'Clear documentation and timely escalation preserve audit integrity.',
        points: 25
      },
      {
        id: 'fb-q4',
        question: 'How does structured self-paced progression support field readiness?',
        options: [
          'By replacing practical verification with ungraded browsing',
          'By building foundational knowledge step by step before competency evaluation',
          'By removing the need for passing standards',
          'By limiting access to reference materials permanently'
        ],
        correctAnswerIndex: 1,
        explanation: 'Sequenced learning builds mastery before validating competency through assessment.',
        points: 25
      }
    ];
  }

  private buildSelfPacedCourseFromPlanComponent(
    planName: string,
    componentId: string,
    title: string,
    description: string
  ): CourseEntity {
    const firstInstructor = this.lms.instructors()[0];
    const instructors = firstInstructor
      ? [
          {
            id: firstInstructor.id,
            name: firstInstructor.name,
            email: firstInstructor.email,
            avatar: firstInstructor.avatar,
            title: firstInstructor.title || 'Senior Instructional Specialist',
            department: firstInstructor.department || 'Learning & Development',
            specialization: firstInstructor.specialization || ['Field Operations']
          }
        ]
      : [
          {
            id: 'inst-default',
            name: 'Rafiqul Islam',
            email: 'rafiqul.islam@brac.net',
            avatar: 'https://i.pravatar.cc/150?img=11',
            title: 'Lead Training Specialist',
            department: 'BRAC Learning & Leadership Development',
            specialization: ['Field Operations', 'Microfinance Governance']
          }
        ];

    const firstSkills = this.lms.skills().slice(0, 3).map(s => s.name);

    return {
      courseId: componentId,
      code: `CRS-${componentId.toUpperCase()}`,
      title,
      description:
        description ||
        `Self-paced curriculum module within ${planName}, covering core principles, interactive reference guides, and practical competency checks.`,
      ownerId: 'usr-admin',
      ownerName: 'Curriculum Team',
      ownerEmail: 'curriculum@brac.net',
      ownerAvatar: '',
      category: 'Operations & Field Management',
      tags: ['Self-Paced', 'Core Curriculum'],
      difficulty: 'Intermediate',
      durationMinutes: 95,
      coverImage:
        'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
      lmsId: this.lms.activeLms()?.id || 'lms-1',
      lmsName: this.lms.activeLms()?.basicInfo?.lmsName || 'BRAC LLD LMS',
      tenantId: this.lms.activeTenant().id,
      structureConfig: {
        layerCount: 2,
        layerLabels: ['Module', 'Unit']
      },
      gradingPolicy: {
        sectionProgression: 'sequential'
      },
      passingRule: {
        completeAllContent: true,
        passAssessment: true,
        combinator: 'AND'
      },
      courseInstructors: instructors,
      skills: firstSkills.length > 0 ? firstSkills : ['Client Protection Principles', 'Field Governance'],
      certificateTemplateId: 'cert-tmpl-1',
      certificateTemplateName: `${title} Certificate`,
      badgeTemplateId: 'badge-tmpl-1',
      badgeTemplateName: `${title} Practitioner Badge`,
      reviewsConfig: {
        contentReviewsEnabled: false,
        instructorReviewsEnabled: false
      },
      structure: [
        {
          nodeId: `${componentId}-m1`,
          layer: 1,
          title: 'Foundations & Operating Standards',
          order: 1,
          instructorTags: [],
          children: [
            {
              nodeId: `${componentId}-m1-u1`,
              layer: 2,
              title: 'Core Briefing & Audio Walkthrough',
              order: 1,
              instructorTags: [],
              content: [
                {
                  contentId: `${componentId}-c1`,
                  title: 'Executive Video Overview',
                  family: 'learning',
                  order: 1,
                  authors: [],
                  learning: {
                    subtype: 'video',
                    uploadContentType: 'video',
                    durationMinutes: 12,
                    summary:
                      'Watch this self-paced briefing covering key operating standards and daily field checkpoints. Completes automatically at 90% watched.'
                  }
                },
                {
                  contentId: `${componentId}-c2`,
                  title: 'Field Practitioner Audio Guide',
                  family: 'learning',
                  order: 2,
                  authors: [],
                  learning: {
                    subtype: 'audio',
                    uploadContentType: 'audio',
                    durationMinutes: 8,
                    summary:
                      'Listen to practical field tips from senior specialists. Your playback position is saved automatically if you pause and return.'
                  }
                }
              ]
            },
            {
              nodeId: `${componentId}-m1-u2`,
              layer: 2,
              title: 'Reference Handbooks & External Standards',
              order: 2,
              instructorTags: [],
              content: [
                {
                  contentId: `${componentId}-c3`,
                  title: 'Standard Operating Handbook (Downloadable PDF)',
                  family: 'learning',
                  order: 1,
                  authors: [],
                  learning: {
                    subtype: 'pdf',
                    uploadContentType: 'pdf',
                    fileName: 'Standard_Operating_Handbook_2026.pdf',
                    fileSizeLabel: '1.8 MB',
                    downloadable: true,
                    durationMinutes: 15,
                    summary:
                      'Comprehensive reference guide detailing client verification checklists, ethical communication guidelines, and record-keeping templates.'
                  }
                },
                {
                  contentId: `${componentId}-c4`,
                  title: 'Confidential Compliance Policy (View-Only Document)',
                  family: 'learning',
                  order: 2,
                  authors: [],
                  learning: {
                    subtype: 'document',
                    uploadContentType: 'document',
                    fileName: 'Internal_Compliance_Policy.docx',
                    fileSizeLabel: '920 KB',
                    downloadable: false,
                    durationMinutes: 10,
                    summary:
                      'Internal governance policy for controlled on-screen reading only. Offline download is restricted for data protection compliance.'
                  }
                },
                {
                  contentId: `${componentId}-c5`,
                  title: 'Global Standards Reference Portal',
                  family: 'learning',
                  order: 3,
                  authors: [],
                  learning: {
                    subtype: 'interactive',
                    mediaUrl: 'https://www.brac.net',
                    durationMinutes: 10,
                    summary:
                      'Explore the embedded reference resource directly inside the player or open it in a new browser tab.'
                  }
                }
              ]
            }
          ]
        },
        {
          nodeId: `${componentId}-m2`,
          layer: 1,
          title: 'Competency Evaluation',
          order: 2,
          instructorTags: [],
          children: [
            {
              nodeId: `${componentId}-m2-u1`,
              layer: 2,
              title: 'Knowledge Check & Case Submission',
              order: 1,
              instructorTags: [],
              content: [
                {
                  contentId: `${componentId}-a1`,
                  title: 'Module Knowledge Quiz',
                  family: 'assessment',
                  order: 1,
                  authors: [],
                  assessment: {
                    subtype: 'quiz',
                    gradingMode: 'auto',
                    passingScorePercent: 75,
                    durationMinutes: 15,
                    instructions:
                      'Answer all multiple-choice questions to validate your grasp of core procedures. Score at least 75% to pass.',
                    questions: this.buildFallbackQuestions('Module Knowledge Quiz', title)
                  }
                },
                {
                  contentId: `${componentId}-a2`,
                  title: 'Field Scenario Case Reflection',
                  family: 'assessment',
                  order: 2,
                  authors: [],
                  assessment: {
                    subtype: 'assignment',
                    gradingMode: 'manual',
                    passingScorePercent: 70,
                    durationMinutes: 25,
                    instructions:
                      'Write a concise action plan explaining how you would resolve a client documentation discrepancy in the field while upholding ethical standards.',
                    rubricCriteria: [
                      'Identifies the root compliance risk clearly',
                      'Outlines transparent client communication steps',
                      'Documents escalation and verification trail accurately'
                    ]
                  }
                }
              ]
            }
          ]
        }
      ],
      version: {
        versionNumber: 1,
        label: 'v1.0',
        state: 'published-current',
        lockedInPhasesCount: 1
      },
      versionHistory: [],
      status: 'published',
      usedInPlansCount: 1,
      usedInPhasesCount: 1,
      createdBy: 'Curriculum Team',
      createdById: 'usr-admin',
      createdAt: this.formatTodayDDMMYYYY(),
      updatedAt: this.formatTodayDDMMYYYY()
    };
  }
}

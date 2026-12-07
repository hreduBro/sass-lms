import { UserRole } from './lms.model';

export interface NavChildItem {
  label: string;
  route: string;
  icon: string;
  badge?: string;
  description?: string;
  roles?: UserRole[];
  matchPatterns?: (string | RegExp)[];
  queryParams?: Record<string, string>;
  children?: NavChildItem[];
}

export interface NavItem {
  label: string;
  route?: string;
  icon: string;
  roles: UserRole[];
  badge?: string;
  description?: string;
  children?: NavChildItem[];
  matchPatterns?: (string | RegExp)[];
  queryParams?: Record<string, string>;
}

export const APP_NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    route: '/dashboard',
    icon: 'space_dashboard',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'Overview metrics, recent activities & quick insights'
  },
  {
    label: 'Instructor Dashboard',
    route: '/instructor/dashboard',
    icon: 'co_present',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
    description: 'Unified delivery hub for assigned Offline Trainings & Online Courses',
    matchPatterns: ['/instructor/**']
  },
  {
    label: 'My Learning',
    route: '/my-plans',
    icon: 'school',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'Trainee Plan Journey, Classroom Sessions, Credentials, and Transcripts',
    matchPatterns: ['/my-plans', '/my-plans/**', '/my-schedule', '/my-schedule/**', '/my-achievements', '/my-achievements/**', '/achievements', '/schedule', '/my-transcripts', '/my-transcripts/**'],
    children: [
      {
        label: 'My Plans',
        route: '/my-plans',
        icon: 'assignment_turned_in',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
        description: 'Onboarded learning pathways & ordered journey spine',
        matchPatterns: ['/my-plans', '/my-plans/**']
      },
      {
        label: 'My Schedule',
        route: '/my-schedule',
        icon: 'calendar_month',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
        description: 'In-person classroom sessions, exams & phase windows',
        matchPatterns: ['/my-schedule', '/my-schedule/**', '/schedule']
      },
      {
        label: 'My Achievements',
        route: '/my-achievements',
        icon: 'military_tech',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
        description: 'Earned course badges, phase & graduation certificates',
        matchPatterns: ['/my-achievements', '/my-achievements/**', '/achievements']
      },
      {
        label: 'My Transcripts',
        route: '/my-transcripts',
        icon: 'receipt_long',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
        description: 'Personal verified academic transcripts & grades',
        matchPatterns: ['/my-transcripts', '/my-transcripts/**']
      }
    ]
  },
  {
    label: 'Organizations',
    route: '/tenants',
    icon: 'corporate_fare',
    roles: ['system_admin', 'super_admin'],
    description: 'Manage workspace tenants & subsidiaries',
    matchPatterns: ['/tenants/**', '/organization/**'],
    children: [
      { 
        label: 'All Organizations', 
        route: '/tenants', 
        icon: 'domain', 
        description: 'Browse and switch workspaces', 
        roles: ['system_admin', 'super_admin'],
        matchPatterns: ['/tenants', '/tenants/edit/**', '/tenants/details/**', '/tenants/view/**']
      },
      { 
        label: 'Organization Dashboard', 
        route: '/organization/dashboard', 
        icon: 'space_dashboard', 
        description: 'Platform-wide status, health & capacity metrics', 
        roles: ['system_admin', 'super_admin'],
        matchPatterns: ['/organization/dashboard', '/tenants/dashboard']
      },
      { 
        label: 'Create Organization', 
        route: '/tenants/create', 
        icon: 'domain_add', 
        description: 'Step-by-step enterprise onboarding', 
        roles: ['system_admin', 'super_admin'],
        matchPatterns: ['/tenants/create', '/organization/create']
      }
    ]
  },
  {
    label: 'Login Branding',
    route: '/login-branding',
    icon: 'branding_watermark',
    roles: ['system_admin', 'super_admin'],
    description: 'Custom portal login branding, SSO styling, and theme customizer',
    matchPatterns: ['/login-branding', '/login-branding/**'],
    children: [
      {
        label: 'Branding Preview',
        route: '/login-branding',
        icon: 'preview',
        description: 'Interactive multi-device preview of portal login page',
        roles: ['system_admin', 'super_admin'],
        matchPatterns: ['/login-branding']
      },
      {
        label: 'Edit Branding',
        route: '/login-branding/edit',
        icon: 'tune',
        description: 'Configure logos, layouts, backgrounds, SSO and legal copy',
        roles: ['system_admin', 'super_admin'],
        matchPatterns: ['/login-branding/edit']
      },
      {
        label: 'Live Login Portal',
        route: '/login',
        icon: 'login',
        description: 'View full standalone live authentication portal',
        roles: ['system_admin', 'super_admin'],
        matchPatterns: ['/login']
      }
    ]
  },
  {
    label: 'Org Dashboard',
    route: '/organization/dashboard',
    icon: 'space_dashboard',
    roles: ['tenant_admin'],
    description: 'Organization-wide health, capacity & LMS allocation',
    matchPatterns: ['/organization/dashboard', '/tenants/dashboard']
  },
  {
    label: 'LMS Instances',
    route: '/lms',
    icon: 'layers',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'],
    description: 'Multi-portal LMS instance allocation',
    matchPatterns: ['/lms/**'],
    children: [
      { 
        label: 'LMS Dashboard', 
        route: '/lms/dashboard', 
        icon: 'space_dashboard', 
        description: 'Organization LMS status, active drafts & capacity metrics',
        matchPatterns: ['/lms/dashboard']
      },
      { 
        label: 'LMS Instances Grid', 
        route: '/lms', 
        icon: 'grid_view', 
        description: 'View organization LMS instances',
        matchPatterns: ['/lms', '/lms/edit/**', '/lms/details/**', '/lms/view/**']
      },
      { 
        label: 'Create LMS', 
        route: '/lms/create', 
        icon: 'add_circle', 
        description: '4-step LMS creation wizard', 
        roles: ['system_admin', 'super_admin', 'tenant_admin'],
        matchPatterns: ['/lms/create']
      }
    ]
  },
  {
    label: 'Plan Management',
    route: '/plans',
    icon: 'event_note',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
    description: 'Plan Grid, Owner Assignment, Phase Architecture & Lifecycle',
    matchPatterns: ['/plans/**', '/phases/**'],
    children: [
      { 
        label: 'Plan Grid', 
        route: '/plans', 
        icon: 'table_view', 
        description: 'View & filter plans in current LMS workspace',
        matchPatterns: ['/plans', '/plans/details/**', '/plans/view/**']
      },
      { 
        label: 'Plan Dashboard', 
        route: '/plans/dashboard', 
        icon: 'monitoring', 
        description: 'Plan progress, phase sequencing & completion rates',
        matchPatterns: ['/plans/dashboard']
      },
      { 
        label: 'Transcripts', 
        route: '/transcripts', 
        icon: 'receipt_long', 
        description: 'View and export trainee transcripts across courses, phases and plans',
        matchPatterns: ['/transcripts', '/transcripts/**']
      },
      { 
        label: 'Engagement Hub', 
        route: '/engagement', 
        icon: 'reviews', 
        description: 'Ratings telemetry, feedback questionnaires & discussion forums',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
        matchPatterns: ['/engagement', '/engagement/**']
      },
      { 
        label: 'Create Plan', 
        route: '/plans/create', 
        icon: 'add_task', 
        description: 'Design new learning plan & phase structure', 
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
        matchPatterns: ['/plans/create', '/plans/edit/**']
      }
    ]
  },
  {
    label: 'Content Repository',
    route: '/content-repository',
    icon: 'folder_special',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
    description: 'Centralized Learning & Assessment Repository, Multi-LMS Sharing & Content Lifecycle',
    matchPatterns: ['/content-repository', '/content-repository/**'],
    children: [
      {
        label: 'Repository Grid',
        route: '/content-repository',
        icon: 'grid_view',
        description: 'Browse, filter & manage LMS repository assets and shared-in content',
        matchPatterns: ['/content-repository', '/content-repository/view/**']
      },
      {
        label: 'Create Content',
        route: '/content-repository/kind/audio',
        icon: 'add_circle',
        description: 'Open a content kind listing page to browse or create new items',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
        matchPatterns: ['/content-repository/kind/**', '/content-repository/create', '/content-repository/edit/**'],
        children: [
          {
            label: 'Audio',
            route: '/content-repository/kind/audio',
            icon: 'graphic_eq',
            description: 'Browse existing audio content or create new audio',
            roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor']
          },
          {
            label: 'Video',
            route: '/content-repository/kind/video',
            icon: 'smart_display',
            description: 'Browse existing videos or upload new video content',
            roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor']
          },
          {
            label: 'Reading content',
            route: '/content-repository/kind/reading',
            icon: 'article',
            description: 'Browse reading materials or upload new documents',
            roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor']
          },
          {
            label: 'Embedded link',
            route: '/content-repository/kind/embedded_link',
            icon: 'link',
            description: 'Browse embedded links or attach a new resource URL',
            roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor']
          },
          {
            label: 'Assessment',
            route: '/content-repository/kind/assessment',
            icon: 'quiz',
            description: 'Browse assessments or author system/manual assessments',
            roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor']
          },
          {
            label: 'Question Bank',
            route: '/content-repository/kind/question_bank',
            icon: 'library_books',
            description: 'Browse question banks or add questions via single/bulk CSV',
            roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor']
          }
        ]
      }
    ]
  },
  {
    label: 'Offline Trainings',
    route: '/offline-trainings',
    icon: 'groups_3',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'In-person classroom workshops, physical venues, reusable content & multi-mode assessments',
    matchPatterns: ['/offline-trainings', '/offline-trainings/**'],
    children: [
      {
        label: 'Training Catalog',
        route: '/offline-trainings',
        icon: 'grid_view',
        description: 'Browse, filter & search offline trainings',
        matchPatterns: ['/offline-trainings', '/offline-trainings/view/**']
      },
      {
        label: 'Create Training',
        route: '/offline-trainings/create',
        icon: 'add_circle',
        description: '4-step multi-day, multi-venue offline training wizard',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
        matchPatterns: ['/offline-trainings/create', '/offline-trainings/edit/**']
      },
      {
        label: 'Trainee Results',
        route: '/offline-trainings/results',
        icon: 'fact_check',
        description: 'Attendance log, manual mark entry & cohort pass status',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
        matchPatterns: ['/offline-trainings/results']
      }
    ]
  },
  {
    label: 'Venues & Facilities',
    route: '/venues',
    icon: 'location_city',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
    description: 'Manage physical learning centers, rooms, seating layouts & capacity guidance',
    matchPatterns: ['/venues', '/venues/**'],
    children: [
      {
        label: 'Venue Directory',
        route: '/venues',
        icon: 'domain',
        description: 'Browse, filter & manage physical venues & rooms',
        matchPatterns: ['/venues', '/venues/view/**']
      },
      {
        label: 'Create Venue',
        route: '/venues/create',
        icon: 'add_location_alt',
        description: 'Register physical venue with geo-coords & room configurations',
        matchPatterns: ['/venues/create', '/venues/edit/**']
      }
    ]
  },
  {
    label: 'Courses & Catalog',
    route: '/courses',
    icon: 'school',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'Design, configure & manage reusable curriculum modules & templates',
    matchPatterns: ['/courses', '/courses/create', '/courses/edit/**', '/courses/*/learn', '/courses/learn/**', '/courses/templates', '/courses/templates/**'],
    children: [
      {
        label: 'Course Library',
        route: '/courses',
        icon: 'grid_view',
        description: 'Browse, filter & search curriculum catalog',
        matchPatterns: ['/courses']
      },
      {
        label: 'Template Grid',
        route: '/courses/templates',
        icon: 'dashboard_customize',
        description: 'Browse, filter & manage course blueprints',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
        matchPatterns: ['/courses/templates', '/courses/templates/view/**']
      }
    ]
  },
  {
    label: 'Assessments & Exams',
    route: '/assessments/results',
    icon: 'quiz',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'Learner attempt results, score distributions & manual grading queue',
    matchPatterns: ['/assessments/results', '/assessments/results/**', '/assessments/grade/**'],
    children: [
      {
        label: 'Results & Analytics',
        route: '/assessments/results',
        icon: 'fact_check',
        description: 'Learner attempt results, score distributions & manual grading queue',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
        matchPatterns: ['/assessments/results', '/assessments/grade/**']
      }
    ]
  },
  {
    label: 'Users & Personnel',
    route: '/users',
    icon: 'groups',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
    description: 'Personnel directory, author pool & instructor assignments',
    matchPatterns: ['/users/**', '/authors/**', '/instructors/**', '/authors', '/instructors'],
    children: [
      {
        label: 'All Users',
        route: '/users',
        icon: 'manage_accounts',
        description: 'System user accounts, roles & permissions',
        matchPatterns: ['/users']
      },
      {
        label: 'Authors Pool',
        route: '/authors',
        icon: 'history_edu',
        description: 'Organization-scoped author pool & media credits',
        matchPatterns: ['/authors', '/authors/view/**', '/authors/details/**']
      },
      {
        label: 'Instructors Pool',
        route: '/instructors',
        icon: 'co_present',
        description: 'Instructor pool & course layer assignments',
        matchPatterns: ['/instructors', '/instructors/view/**', '/instructors/details/**']
      },
      {
        label: 'Create Author',
        route: '/authors/create',
        icon: 'person_add',
        description: 'Onboard new content author with duplicate check',
        matchPatterns: ['/authors/create', '/authors/edit/**']
      },
      {
        label: 'Create Instructor',
        route: '/instructors/create',
        icon: 'school',
        description: 'Onboard new course delivery instructor',
        matchPatterns: ['/instructors/create', '/instructors/edit/**']
      }
    ]
  },
  {
    label: 'Compliance & Analytics',
    route: '/analytics',
    icon: 'analytics',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'],
    description: 'KPI metrics, audit reports & compliance',
    matchPatterns: ['/analytics/**']
  },
  {
    label: 'Skill Mapping',
    route: '/skills',
    icon: 'psychology',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
    description: 'Centralized skill repository, competency clusters, polymorphic element mappings & gap reports',
    matchPatterns: ['/skills', '/skills/**'],
    children: [
      {
        label: 'Skills Repository',
        route: '/skills',
        icon: 'list_alt',
        description: 'Manage skills, statuses, domain categories & element mappings',
        matchPatterns: ['/skills']
      },
      {
        label: 'Competency Clusters',
        route: '/skills/clusters',
        icon: 'bubble_chart',
        description: 'Group skills into broader competency areas',
        matchPatterns: ['/skills/clusters']
      }
    ]
  },
  {
    label: 'Certificate Templates',
    route: '/certificates/templates',
    icon: 'workspace_premium',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'Slot-based certificate designer, template grid & verifiable credentials',
    matchPatterns: ['/certificates/templates/**', '/certificates/templates', '/certificates/vault', '/certificates/signatories/**'],
    children: [
      {
        label: 'Template Grid',
        route: '/certificates/templates',
        icon: 'grid_view',
        description: 'Browse, filter, create & manage certificate templates',
        matchPatterns: ['/certificates/templates', '/certificates/templates/create', '/certificates/templates/edit/**', '/certificates/templates/view/**']
      },
      {
        label: 'Certificates Vault',
        route: '/certificates/vault',
        icon: 'verified',
        description: 'Verifiable credentials & issued student certificates',
        matchPatterns: ['/certificates/vault', '/certificates']
      },
      {
        label: 'Signatories',
        route: '/certificates/signatories',
        icon: 'edit_note',
        description: 'Centralized repository of authorized signatories & digital signatures',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
        matchPatterns: ['/certificates/signatories', '/signatories']
      }
    ]
  },
  {
    label: 'Badges & Credentials',
    route: '/certificates/badges',
    icon: 'military_tech',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'Manage, design, and configure badge templates',
    matchPatterns: ['/certificates/badges/**', '/certificates/badges', '/badges/**', '/badges'],
    children: [
      {
        label: 'Badge Repository',
        route: '/certificates/badges',
        queryParams: { tab: 'templates' },
        icon: 'grid_view',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
        description: 'Browse, filter & manage digital badge templates',
        matchPatterns: ['/certificates/badges?tab=templates', '/certificates/badges/repository', '/badges/repository', '/certificates/badges/view/**']
      },
      {
        label: 'Create Badge',
        route: '/certificates/badges/create',
        icon: 'add_task',
        description: '3-step emblem design, criteria & placeholder authoring',
        roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'],
        matchPatterns: ['/certificates/badges/create', '/badges/create', '/certificates/badges/edit/**']
      }
    ]
  },
  {
    label: 'Live Classrooms',
    route: '/webinars',
    icon: 'videocam',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'],
    description: 'Virtual interactive classrooms & webinars',
    matchPatterns: ['/webinars/**']
  },
  {
    label: 'LMS Theming & Layout',
    route: '/settings',
    icon: 'palette',
    roles: ['system_admin', 'super_admin', 'tenant_admin'],
    description: 'LMS-mapped theme, layout & brand customizer',
    matchPatterns: ['/settings/**']
  },
  {
    label: 'My Profile',
    route: '/profile',
    icon: 'account_circle',
    roles: ['system_admin', 'super_admin', 'tenant_admin', 'instructor', 'learner'],
    description: 'Personal profile & skills',
    matchPatterns: ['/profile/**']
  }
];

/**
 * Utility helper that checks whether a URL path matches a glob or wildcard pattern:
 * e.g. '/tenants/**', '/plans/edit/**', '/courses/*\/learn', '/users/**'
 */
export function matchesUrlPattern(url: string, pattern: string | RegExp): boolean {
  if (!url || !pattern) return false;
  if (pattern instanceof RegExp) {
    return pattern.test(url);
  }

  const cleanUrl = url.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const cleanPattern = pattern.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  // Exact pattern without wildcards must match exactly
  if (!pattern.includes('*')) {
    return cleanUrl === cleanPattern || url === pattern;
  }

  // Handle patterns ending in '/**' (e.g. '/users/**', '/analytics/**')
  // which should match both '/users' (exact base) AND any sub-path '/users/xxx'
  let regexPattern: string;
  if (cleanPattern.endsWith('/**')) {
    const base = cleanPattern.slice(0, -3).replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    regexPattern = `^${base}(?:/.*)?$`;
  } else {
    const escaped = cleanPattern
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\/\*\*/g, '(?:/.*)?')
      .replace(/\*\*/g, '.*')
      .replace(/\*/g, '[^/]+');
    regexPattern = '^' + escaped + '$';
  }

  return new RegExp(regexPattern).test(cleanUrl) || new RegExp(regexPattern).test(url);
}

/**
 * Checks if a child navigation route is active for the current URL.
 */
export function isNavChildActive(currentUrl: string, child: NavChildItem | string): boolean {
  if (!currentUrl || !child) return false;
  if (typeof child === 'string') {
    const rawUrl = currentUrl.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    const target = child.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    return rawUrl === target;
  }

  const childRoute = child.route;
  const childQueryParams = child.queryParams;
  const cleanUrl = currentUrl.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const cleanChildRoute = childRoute.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  // Nested dropdown parent (e.g., Content Repository -> Create Content -> Audio / Video / ...)
  if (child.children && child.children.length > 0) {
    if (child.children.some(grandchild => isNavChildActive(currentUrl, grandchild))) {
      return true;
    }
  }

  // Handle per-kind listing routes and their corresponding create flows (CR-01 & CR-02)
  if (cleanChildRoute.startsWith('/content-repository/kind/')) {
    const kindVal = cleanChildRoute.replace('/content-repository/kind/', '');
    if (cleanUrl === cleanChildRoute) {
      return true;
    }
    if (cleanUrl === '/content-repository/create') {
      const hasKindParam = currentUrl.includes('kind=');
      if (currentUrl.includes(`kind=${kindVal}`)) {
        return true;
      }
      if (!hasKindParam && kindVal === 'reading') {
        return true;
      }
    }
    return false;
  }

  // Disambiguation for Content Repository Grid vs Per-Kind Listing / Create / Edit
  if (cleanChildRoute === '/content-repository') {
    if (
      cleanUrl.startsWith('/content-repository/kind/') ||
      cleanUrl.startsWith('/content-repository/create') ||
      cleanUrl.startsWith('/content-repository/edit')
    ) {
      return false;
    }
  }

  // Handle items with specific tab query parameters (e.g., Competency Clusters, Earned Badges)
  if (childQueryParams && childQueryParams['tab']) {
    const tabVal = childQueryParams['tab'];
    if (currentUrl.includes(`tab=${tabVal}`) || currentUrl.includes(`${childRoute}/${tabVal}`)) {
      return true;
    }
    // Default tab when no query parameter is in URL
    if (childRoute === '/certificates/badges' && tabVal === 'earned' && cleanUrl === '/certificates/badges' && !currentUrl.includes('tab=')) {
      return true;
    }
  }

  // If this child has no queryParams.tab, check if another tab query param is present in current URL
  if (childRoute === '/skills' && (!childQueryParams || !childQueryParams['tab'])) {
    if (currentUrl.includes('tab=clusters') || currentUrl.includes('tab=mappings') || currentUrl.includes('/skills/clusters') || currentUrl.includes('/skills/mappings')) {
      return false;
    }
  }

  if (childRoute === '/certificates/badges' && (!childQueryParams || !childQueryParams['tab'])) {
    if (currentUrl.includes('tab=earned') || currentUrl.includes('tab=templates')) {
      return false;
    }
  }

  // Disambiguation for Phase Grid vs Create Phase
  if (cleanChildRoute === '/plans/phases' || cleanChildRoute === '/phases') {
    if (cleanUrl === '/plans/phases/create' || cleanUrl.endsWith('/phases/create') || cleanUrl.includes('/phases/create')) {
      return false;
    }
  }

  if (cleanChildRoute === '/plans/phases/create' || cleanChildRoute === '/phases/create') {
    if (cleanUrl === '/plans/phases/create' || cleanUrl.endsWith('/phases/create') || cleanUrl.includes('/phases/create')) {
      return true;
    }
  }

  // Disambiguation for Authors Pool vs Create / Edit Author
  if (cleanChildRoute === '/authors') {
    if (cleanUrl === '/authors/create' || cleanUrl.startsWith('/authors/create/') || cleanUrl.startsWith('/authors/edit')) {
      return false;
    }
    if (cleanUrl === '/authors' || cleanUrl.startsWith('/authors/')) {
      return true;
    }
  }

  if (cleanChildRoute === '/authors/create') {
    if (cleanUrl === '/authors/create' || cleanUrl.startsWith('/authors/create/') || cleanUrl.startsWith('/authors/edit')) {
      return true;
    }
  }

  // Disambiguation for Instructors Pool vs Create / Edit Instructor
  if (cleanChildRoute === '/instructors') {
    if (cleanUrl === '/instructors/create' || cleanUrl.startsWith('/instructors/create/') || cleanUrl.startsWith('/instructors/edit')) {
      return false;
    }
    if (cleanUrl === '/instructors' || cleanUrl.startsWith('/instructors/')) {
      return true;
    }
  }

  if (cleanChildRoute === '/instructors/create') {
    if (cleanUrl === '/instructors/create' || cleanUrl.startsWith('/instructors/create/') || cleanUrl.startsWith('/instructors/edit')) {
      return true;
    }
  }

  // 1. Direct exact route match
  if (cleanUrl === cleanChildRoute) {
    return true;
  }

  // 2. Explicit Custom Match Patterns
  const matchPatterns = child.matchPatterns;
  if (matchPatterns && matchPatterns.length > 0) {
    for (const pattern of matchPatterns) {
      if (matchesUrlPattern(cleanUrl, pattern) || matchesUrlPattern(currentUrl, pattern)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Checks if a parent navigation item or any of its child items is active for the current URL.
 */
export function isNavigationItemActive(currentUrl: string, item: NavItem): boolean {
  if (!currentUrl || !item) return false;
  const cleanUrl = currentUrl.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  // 1. If item has children, it is active if at least one child is active
  if (item.children && item.children.length > 0) {
    if (item.children.some(child => isNavChildActive(currentUrl, child))) {
      return true;
    }
  }

  // 2. Direct exact route match
  if (item.route) {
    const cleanItemRoute = item.route.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    if (cleanItemRoute === '/dashboard') {
      if (cleanUrl === '/dashboard' || cleanUrl === '/') return true;
    } else if (cleanUrl === cleanItemRoute) {
      return true;
    }
  }

  // 3. Explicit Custom Match Patterns on the Item
  if (item.matchPatterns && item.matchPatterns.length > 0) {
    for (const pattern of item.matchPatterns) {
      if (matchesUrlPattern(cleanUrl, pattern) || matchesUrlPattern(currentUrl, pattern)) {
        return true;
      }
    }
  }

  return false;
}

// ponytail: route-based parent filter for admin portal sessions; upgrade to permission schema if dynamic menus added
export function isAdminParentAllowed(item: NavItem, activeRole: string, isAdminPortalSession: boolean): boolean {
  if (!isAdminPortalSession) return true;
  const route = item?.route ? item.route.split('?')[0].replace(/\/+$/, '') : '';
  if (activeRole === 'system_admin' || activeRole === 'super_admin') {
    return route === '/dashboard' || route === '/tenants';
  }
  if (activeRole === 'tenant_admin') {
    return route === '/organization/dashboard' || route === '/lms';
  }
  return false;
}


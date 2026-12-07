import { Routes } from '@angular/router';
import { roleGuard } from './guards/role.guard';
import { authGuard } from './guards/auth.guard';
import { unsavedChangesGuard } from './guards/unsaved-changes.guard';
import { LandingComponent } from './pages/landing/landing.component';

export const routes: Routes = [
  // Root URL displays the Public Landing Page
  { 
    path: '', 
    component: LandingComponent, 
    title: 'LLD LMS | Learning & Leadership Development, by BRAC' 
  },
  
  // Public-Facing Multi-Tenant Landing Pages (SSR SEO Enabled)
  {
    path: 'landing',
    component: LandingComponent,
    title: 'Learning Academy & Public Portal | Multi-Tenant LMS'
  },
  {
    path: 'landing/:id',
    component: LandingComponent,
    title: 'Learning Academy & Public Portal | Multi-Tenant LMS'
  },
  {
    path: 'p/:id',
    component: LandingComponent,
    title: 'Learning Academy & Public Portal | Multi-Tenant LMS'
  },

  // Multi-Tenant LMS Landing Page Builder Studio (WordPress-Style Full Screen)
  {
    path: 'landing-builder',
    loadComponent: () => import('./pages/landing-builder/landing-builder.component').then(m => m.LandingBuilderComponent),
    title: 'Landing Page Builder | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'] }
  },
  {
    path: 'landing-builder/:id',
    loadComponent: () => import('./pages/landing-builder/landing-builder.component').then(m => m.LandingBuilderComponent),
    title: 'Landing Page Builder | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'] }
  },
  
  // Dashboard & Profile: Accessible to authenticated users with permitted roles
  { 
    path: 'dashboard', 
    loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent), 
    title: 'Dashboard | Multi-Tenant LMS',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  { 
    path: 'profile', 
    loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent), 
    title: 'User Profile | Multi-Tenant LMS',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'instructor', 'learner'] }
  },

  // Organization Level Routes:
  // - Organization Dashboard: System Admin & Org Admin (tenant_admin)
  // - Organization Grid & Organization Creation: Strictly System Admin
  { 
    path: 'organization/dashboard', 
    loadComponent: () => import('./pages/organization-dashboard/organization-dashboard.component').then(m => m.OrganizationDashboardComponent), 
    title: 'Organization Dashboard | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin'] }
  },
  { path: 'tenants/dashboard', redirectTo: 'organization/dashboard', pathMatch: 'full' },
  { 
    path: 'tenants', 
    loadComponent: () => import('./pages/tenants/tenants.component').then(m => m.TenantsComponent), 
    title: 'Organizations | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin'] }
  },
  { 
    path: 'tenants/create', 
    loadComponent: () => import('./pages/organization-create/organization-create.component').then(m => m.OrganizationCreateComponent), 
    title: 'Create Organization | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin'] }
  },
  { path: 'organization/create', redirectTo: 'tenants/create', pathMatch: 'full' },

  // LMS Instance Level Routes:
  // - LMS Grid & Dashboard: System Admin, Org Admin, and LMS Admin
  // - LMS Creation & Edit: System Admin & Org Admin (Org Admin provisions LMS under their Org)
  { 
    path: 'lms', 
    loadComponent: () => import('./pages/lms-list/lms-list.component').then(m => m.LmsListComponent), 
    title: 'LMS Instances | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'] }
  },
  { 
    path: 'lms/dashboard', 
    loadComponent: () => import('./pages/lms-dashboard/lms-dashboard.component').then(m => m.LmsDashboardComponent), 
    title: 'LMS Dashboard | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'] }
  },
  { 
    path: 'lms/create', 
    loadComponent: () => import('./pages/lms-create/lms-create.component').then(m => m.LmsCreateComponent), 
    title: 'Create LMS Instance | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin'] }
  },
  { 
    path: 'lms/edit/:id', 
    loadComponent: () => import('./pages/lms-create/lms-create.component').then(m => m.LmsCreateComponent), 
    title: 'Edit LMS Instance | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin'] }
  },

  // Plan Management: System Admin, Org Admin, LMS Admin, and Instructor
  { 
    path: 'plans', 
    loadComponent: () => import('./pages/plans/plan-grid/plan-grid.component').then(m => m.PlanGridComponent), 
    title: 'Plan Grid | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'plans/dashboard', 
    loadComponent: () => import('./pages/plans/plan-dashboard/plan-dashboard.component').then(m => m.PlanDashboardComponent), 
    title: 'Plan Dashboard | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'plans/create', 
    loadComponent: () => import('./pages/plans/plan-create/plan-create.component').then(m => m.PlanCreateComponent), 
    title: 'Create Plan | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'plans/edit/:id', 
    loadComponent: () => import('./pages/plans/plan-create/plan-create.component').then(m => m.PlanCreateComponent), 
    title: 'Edit Plan | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'plans/details/:id', 
    loadComponent: () => import('./pages/plans/plan-details/plan-details.component').then(m => m.PlanDetailsComponent), 
    title: 'Plan Details | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // =========================================================================
  // TRAINEE / LEARNER PLAN EXPERIENCE
  // =========================================================================
  {
    path: 'my-plans',
    loadComponent: () => import('./pages/trainee/my-plans/my-plans.component').then(m => m.TraineePlanGridComponent),
    title: 'My Learning Plans | Trainee Experience',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  {
    path: 'my-plans/:planId',
    loadComponent: () => import('./pages/trainee/plan-overview/plan-overview.component').then(m => m.TraineePlanOverviewComponent),
    title: 'Plan Journey Overview | Trainee Experience',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  {
    path: 'my-plans/:planId/phase/:phaseId',
    loadComponent: () => import('./pages/trainee/phase-view/phase-view.component').then(m => m.TraineePhaseViewComponent),
    title: 'Phase View & Curriculum | Trainee Experience',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  {
    path: 'my-plans/:planId/course/:componentId',
    loadComponent: () => import('./pages/trainee/course-learning/trainee-course-learning.component').then(m => m.TraineeCourseLearningComponent),
    title: 'Course Learning | Trainee Experience',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  {
    path: 'my-achievements',
    loadComponent: () => import('./pages/trainee/my-achievements/my-achievements.component').then(m => m.MyAchievementsComponent),
    title: 'My Achievements & Credentials | Trainee Experience',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  {
    path: 'my-schedule',
    loadComponent: () => import('./pages/trainee/my-schedule/my-schedule.component').then(m => m.MyScheduleComponent),
    title: 'My Schedule & Classroom Sessions | Trainee Experience',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  { path: 'my-learning', redirectTo: 'my-plans', pathMatch: 'full' },
  { path: 'achievements', redirectTo: 'my-achievements', pathMatch: 'full' },
  { path: 'schedule', redirectTo: 'my-schedule', pathMatch: 'full' },
  { 
    path: 'engagement', 
    loadComponent: () => import('./pages/engagement/engagement-hub.component').then(m => m.EngagementHubComponent), 
    title: 'Engagement Hub & Telemetry | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  { 
    path: 'transcripts', 
    loadComponent: () => import('./pages/transcripts/transcript-grid/transcript-grid.component').then(m => m.TranscriptGridComponent), 
    title: 'Transcripts | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'my-transcripts', 
    loadComponent: () => import('./pages/transcripts/my-transcripts/my-transcripts.component').then(m => m.MyTranscriptsComponent), 
    title: 'My Transcripts | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  { 
    path: 'plans/phases', 
    redirectTo: 'plans',
    pathMatch: 'full'
  },
  { 
    path: 'phases', 
    redirectTo: 'plans',
    pathMatch: 'full'
  },
  { 
    path: 'plans/:planId/phases/create', 
    loadComponent: () => import('./pages/plans/phase-create/phase-create.component').then(m => m.PhaseCreateComponent), 
    title: 'Create Phase | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'plans/:planId/phases/edit/:phaseId', 
    loadComponent: () => import('./pages/plans/phase-create/phase-create.component').then(m => m.PhaseCreateComponent), 
    title: 'Edit Phase | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'plans/phases/create', 
    loadComponent: () => import('./pages/plans/phase-create/phase-create.component').then(m => m.PhaseCreateComponent), 
    title: 'Create Phase | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // =========================================================================
  // CONTENT REPOSITORY & SHARING FLOW (§0 - §6)
  // Sibling destination alongside Plan, Phase, and Course Management
  // =========================================================================
  {
    path: 'content-repository',
    loadComponent: () => import('./pages/content-repository/repository-grid/repository-grid.component').then(m => m.RepositoryGridComponent),
    title: 'Content Repository Grid | OneLMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'content-repository/kind/:kind',
    loadComponent: () => import('./pages/content-repository/repository-grid/repository-grid.component').then(m => m.RepositoryGridComponent),
    title: 'Content Repository | OneLMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'content-repository/create',
    loadComponent: () => import('./pages/content-repository/repository-create/repository-create.component').then(m => m.RepositoryCreateComponent),
    title: 'Create Repository Item | OneLMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'content-repository/edit/:id',
    loadComponent: () => import('./pages/content-repository/repository-create/repository-create.component').then(m => m.RepositoryCreateComponent),
    title: 'Edit Repository Item | OneLMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'content-repository/view/:id',
    loadComponent: () => import('./pages/content-repository/repository-grid/repository-grid.component').then(m => m.RepositoryGridComponent),
    title: 'View Repository Item | OneLMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Courses & Learning Player
  { 
    path: 'courses/dashboard', 
    redirectTo: 'courses',
    pathMatch: 'full'
  },
  { 
    path: 'courses/create', 
    loadComponent: () => import('./pages/courses/course-create/course-create.component').then(m => m.CourseCreateComponent), 
    title: 'Create Course | Multi-Tenant LMS',
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'courses/edit/:id', 
    loadComponent: () => import('./pages/courses/course-create/course-create.component').then(m => m.CourseCreateComponent), 
    title: 'Edit Course | Multi-Tenant LMS',
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'courses/templates', 
    loadComponent: () => import('./pages/course-templates/template-grid/course-template-grid.component').then(m => m.CourseTemplateGridComponent), 
    title: 'Course Templates | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'courses/templates/dashboard', 
    redirectTo: 'courses/templates',
    pathMatch: 'full'
  },
  { 
    path: 'courses/templates/create', 
    redirectTo: 'courses/templates',
    pathMatch: 'full'
  },
  { 
    path: 'courses/templates/edit/:id', 
    loadComponent: () => import('./pages/courses/course-create/course-create.component').then(m => m.CourseCreateComponent), 
    title: 'Edit Course | Multi-Tenant LMS',
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'], editSource: 'template' }
  },
  { 
    path: 'courses', 
    loadComponent: () => import('./pages/courses/courses.component').then(m => m.CoursesComponent), 
    title: 'Courses | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  { 
    path: 'courses/:id/learn', 
    loadComponent: () => import('./pages/trainee/course-learning/trainee-course-learning.component').then(m => m.TraineeCourseLearningComponent), 
    title: 'Course Learning | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },

  // Personnel & Directory
  { 
    path: 'users', 
    loadComponent: () => import('./pages/users/users.component').then(m => m.UsersComponent), 
    title: 'Personnel Directory | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { path: 'users/instructors', redirectTo: 'instructors', pathMatch: 'full' },
  { path: 'users/authors', redirectTo: 'authors', pathMatch: 'full' },
  { path: 'users/offline-trainings', redirectTo: 'offline-trainings', pathMatch: 'full' },
  { path: 'users/venues', redirectTo: 'venues', pathMatch: 'full' },

  // Author Management (Organization-Scoped Author Pool)
  {
    path: 'authors',
    loadComponent: () => import('./pages/authors/author-grid/author-grid.component').then(m => m.AuthorGridComponent),
    title: 'Content Authors Pool | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'authors/create',
    loadComponent: () => import('./pages/authors/author-create/author-create.component').then(m => m.AuthorCreateComponent),
    title: 'Create Author Profile | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'authors/edit/:id',
    loadComponent: () => import('./pages/authors/author-create/author-create.component').then(m => m.AuthorCreateComponent),
    title: 'Edit Author Profile | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'authors/:id',
    loadComponent: () => import('./pages/authors/author-details/author-details.component').then(m => m.AuthorDetailsComponent),
    title: 'Author Profile & History | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Instructor Management (Organization-Scoped Instructor Pool)
  {
    path: 'instructors',
    loadComponent: () => import('./pages/instructors/instructor-grid/instructor-grid.component').then(m => m.InstructorGridComponent),
    title: 'Instructors Pool | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'instructors/create',
    loadComponent: () => import('./pages/instructors/instructor-create/instructor-create.component').then(m => m.InstructorCreateComponent),
    title: 'Create Instructor Profile | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'instructors/edit/:id',
    loadComponent: () => import('./pages/instructors/instructor-create/instructor-create.component').then(m => m.InstructorCreateComponent),
    title: 'Edit Instructor Profile | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'instructors/:id',
    loadComponent: () => import('./pages/instructors/instructor-details/instructor-details.component').then(m => m.InstructorDetailsComponent),
    title: 'Instructor Profile & History | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Compliance Analytics & Audit
  { 
    path: 'analytics', 
    loadComponent: () => import('./pages/analytics/analytics.component').then(m => m.AnalyticsComponent), 
    title: 'Compliance Analytics | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'] }
  },

  // Certificate Templates & Studio Module
  { 
    path: 'certificates/templates', 
    loadComponent: () => import('./pages/certificate-templates/template-grid/template-grid.component').then(m => m.CertificateTemplateGridComponent), 
    title: 'Certificate Templates | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'certificates/templates/dashboard', 
    redirectTo: 'certificates/templates',
    pathMatch: 'full'
  },
  { 
    path: 'certificates/templates/create', 
    loadComponent: () => import('./pages/certificate-templates/template-create/template-create.component').then(m => m.CertificateTemplateCreateComponent), 
    title: 'Create Certificate Template | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'certificates/templates/edit/:id', 
    loadComponent: () => import('./pages/certificate-templates/template-create/template-create.component').then(m => m.CertificateTemplateCreateComponent), 
    title: 'Edit Certificate Template | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'certificates/vault', 
    loadComponent: () => import('./pages/certificate-templates/certificates-vault/certificates-vault.component').then(m => m.CertificatesVaultComponent), 
    title: 'Issued Certificates Vault | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },

  // Signatory Management (§4.8.1)
  {
    path: 'certificates/signatories',
    loadComponent: () => import('./pages/signatories/signatory-grid/signatory-grid.component').then(m => m.SignatoryGridComponent),
    title: 'Signatories Repository | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'certificates/signatories/dashboard',
    redirectTo: 'certificates/signatories',
    pathMatch: 'full'
  },
  { path: 'signatories', redirectTo: 'certificates/signatories', pathMatch: 'full' },
  { path: 'signatories/dashboard', redirectTo: 'certificates/signatories', pathMatch: 'full' },

  // Badge Template Management (§4.8.2)
  {
    path: 'certificates/badges',
    loadComponent: () => import('./pages/badge-templates/badge-grid/badge-grid.component').then(m => m.BadgeGridComponent),
    title: 'Badge Repository | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'certificates/badges/dashboard',
    redirectTo: 'certificates/badges',
    pathMatch: 'full'
  },
  {
    path: 'certificates/badges/create',
    loadComponent: () => import('./pages/badge-templates/badge-create/badge-create.component').then(m => m.BadgeCreateComponent),
    title: 'Create Badge Template | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { path: 'badges', redirectTo: 'certificates/badges', pathMatch: 'full' },
  { path: 'badges/dashboard', redirectTo: 'certificates/badges', pathMatch: 'full' },
  { path: 'badges/create', redirectTo: 'certificates/badges/create', pathMatch: 'full' },

  // Certificates Vault (Legacy / Root)
  { 
    path: 'certificates', 
    loadComponent: () => import('./pages/certificates/certificates.component').then(m => m.CertificatesComponent), 
    title: 'Certificates Vault | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },

  // Live Virtual Classrooms & Webinars
  { 
    path: 'webinars', 
    loadComponent: () => import('./pages/webinars/webinars.component').then(m => m.WebinarsComponent), 
    title: 'Live Virtual Classrooms | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },

  // Skill Mapping Module (§4.10)
  { 
    path: 'skills/dashboard', 
    redirectTo: 'skills',
    pathMatch: 'full'
  },
  { 
    path: 'skills/clusters', 
    loadComponent: () => import('./pages/skills/skill-clusters/skill-clusters.component').then(m => m.SkillClustersComponent), 
    title: 'Competency Clusters | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'skills', 
    loadComponent: () => import('./pages/skills/skill-grid/skill-grid.component').then(m => m.SkillGridComponent), 
    title: 'Skill Repository & Mapping | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Assessment & Quiz Module (Results & Analytics only; authoring moved to Content Repository)
  { 
    path: 'assessments', 
    redirectTo: 'assessments/results',
    pathMatch: 'full'
  },
  { 
    path: 'assessments/dashboard', 
    redirectTo: 'assessments/results',
    pathMatch: 'full'
  },
  { 
    path: 'assessments/create', 
    redirectTo: 'content-repository/create',
    pathMatch: 'full'
  },
  { 
    path: 'assessments/edit/:id', 
    redirectTo: 'content-repository/create',
    pathMatch: 'full'
  },
  { 
    path: 'assessments/take/:id', 
    loadComponent: () => import('./pages/assessments/assessment-runtime/assessment-runtime.component').then(m => m.AssessmentRuntimeComponent), 
    title: 'Take Assessment Exam | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  { 
    path: 'assessments/results', 
    loadComponent: () => import('./pages/assessments/assessment-results/assessment-results.component').then(m => m.AssessmentResultsComponent), 
    title: 'Assessment Results & Grading | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  { 
    path: 'assessments/results/:attemptId', 
    loadComponent: () => import('./pages/assessments/assessment-results/assessment-results.component').then(m => m.AssessmentResultsComponent), 
    title: 'Grade Assessment Attempt | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Venues & Physical Facilities Management (BRD §4.11 / Spec 2)
  {
    path: 'venues',
    loadComponent: () => import('./pages/venues/venue-grid/venue-grid.component').then(m => m.VenueGridComponent),
    title: 'Venues & Facilities | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'venues/dashboard',
    redirectTo: 'venues',
    pathMatch: 'full'
  },
  {
    path: 'venues/create',
    loadComponent: () => import('./pages/venues/venue-create/venue-create.component').then(m => m.VenueCreateComponent),
    title: 'Register Venue | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'] }
  },
  {
    path: 'venues/edit/:id',
    loadComponent: () => import('./pages/venues/venue-create/venue-create.component').then(m => m.VenueCreateComponent),
    title: 'Edit Venue | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin'] }
  },
  {
    path: 'venues/view/:id',
    loadComponent: () => import('./pages/venues/venue-view/venue-view.component').then(m => m.VenueViewComponent),
    title: 'Venue Details & Room Directory | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Offline Training & In-Person Classroom Delivery (BRD §4.11 / Spec 2)
  {
    path: 'offline-trainings',
    loadComponent: () => import('./pages/offline-trainings/offline-training-grid/offline-training-grid.component').then(m => m.OfflineTrainingGridComponent),
    title: 'In-Person Workshops | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  {
    path: 'offline-trainings/dashboard',
    redirectTo: 'offline-trainings',
    pathMatch: 'full'
  },
  {
    path: 'offline-trainings/create',
    loadComponent: () => import('./pages/offline-trainings/offline-training-create/offline-training-create.component').then(m => m.OfflineTrainingCreateComponent),
    title: 'Design Offline Training | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'offline-trainings/edit/:id',
    loadComponent: () => import('./pages/offline-trainings/offline-training-create/offline-training-create.component').then(m => m.OfflineTrainingCreateComponent),
    title: 'Edit Offline Training | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'offline-trainings/view/:id',
    loadComponent: () => import('./pages/offline-trainings/offline-training-view/offline-training-view.component').then(m => m.OfflineTrainingViewComponent),
    title: 'Offline Training Details & Cohorts | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor', 'learner'] }
  },
  {
    path: 'offline-trainings/results',
    loadComponent: () => import('./pages/offline-trainings/offline-training-results/offline-training-results.component').then(m => m.OfflineTrainingResultsComponent),
    title: 'Trainee Gradebook & Manual Marks | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Instructor Unified Delivery Dashboard & Offline Training Workspace (OT-14)
  {
    path: 'instructor/dashboard',
    loadComponent: () => import('./pages/instructor-dashboard/instructor-dashboard.component').then(m => m.InstructorDashboardComponent),
    title: 'Instructor Dashboard | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },
  {
    path: 'instructor/offline-training/:id',
    loadComponent: () => import('./pages/instructor-dashboard/instructor-offline-workspace.component').then(m => m.InstructorOfflineWorkspaceComponent),
    title: 'Instructor Offline Training Workspace | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin', 'lms_admin', 'instructor'] }
  },

  // Theming, Layout & Branding Setup (Org Admin, System Admin)
  { 
    path: 'settings', 
    loadComponent: () => import('./pages/settings/settings.component').then(m => m.SettingsComponent), 
    title: 'LMS Theming & Settings | Multi-Tenant LMS',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin', 'tenant_admin'] }
  },

  // Login Branding Management (System Admin Scope)
  {
    path: 'login-branding',
    loadComponent: () => import('./pages/login-branding/login-branding-preview/login-branding-preview.component').then(m => m.LoginBrandingPreviewComponent),
    title: 'Login Branding Preview | System Administration',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin'] }
  },
  {
    path: 'login-branding/preview',
    loadComponent: () => import('./pages/login-branding/login-branding-preview/login-branding-preview.component').then(m => m.LoginBrandingPreviewComponent),
    title: 'Login Branding Preview | System Administration',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin'] }
  },
  {
    path: 'login-branding/edit',
    loadComponent: () => import('./pages/login-branding/login-branding-edit/login-branding-edit.component').then(m => m.LoginBrandingEditComponent),
    title: 'Edit Login Branding Studio | System Administration',
    canActivate: [roleGuard],
    data: { roles: ['system_admin', 'super_admin'] }
  },

  // Standalone Live Authentication Portal
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),
    title: 'Sign In | Multi-Tenant Learning Portal'
  },

  // Dedicated BRAC Admin Live Authentication Portal (System Admin & Org Admin)
  {
    path: 'login/admin',
    loadComponent: () => import('./pages/admin-login/admin-login.component').then(m => m.AdminLoginComponent),
    title: 'BRAC Admin Portal Sign In | OneLMS'
  },
  {
    path: 'admin/login',
    redirectTo: 'login/admin',
    pathMatch: 'full'
  },

  // Dedicated Error & Exception Pages (§4.15)
  {
    path: '401',
    loadComponent: () => import('./pages/errors/unauthorized.component').then(m => m.UnauthorizedComponent),
    title: '401 Unauthorized | Multi-Tenant LMS'
  },
  { path: 'unauthorized', redirectTo: '401', pathMatch: 'full' },
  {
    path: 'maintenance',
    loadComponent: () => import('./pages/errors/maintenance.component').then(m => m.MaintenanceComponent),
    title: 'System Maintenance | Multi-Tenant LMS'
  },
  { path: '503', redirectTo: 'maintenance', pathMatch: 'full' },
  {
    path: '403',
    loadComponent: () => import('./pages/errors/forbidden.component').then(m => m.ForbiddenComponent),
    title: '403 Forbidden | Multi-Tenant LMS'
  },
  { path: 'forbidden', redirectTo: '403', pathMatch: 'full' },
  {
    path: '404',
    loadComponent: () => import('./pages/errors/not-found.component').then(m => m.NotFoundComponent),
    title: '404 Not Found | Multi-Tenant LMS'
  },
  { path: 'not-found', redirectTo: '404', pathMatch: 'full' },
  {
    path: '500',
    loadComponent: () => import('./pages/errors/server-error.component').then(m => m.ServerErrorComponent),
    title: '500 Server Error | Multi-Tenant LMS'
  },
  { path: 'server-error', redirectTo: '500', pathMatch: 'full' },

  // Wildcard Route -> 404 Not Found
  { 
    path: '**', 
    loadComponent: () => import('./pages/errors/not-found.component').then(m => m.NotFoundComponent),
    title: '404 Not Found | Multi-Tenant LMS'
  },
];

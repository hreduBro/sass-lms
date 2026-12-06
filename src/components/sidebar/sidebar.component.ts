import { Component, ChangeDetectionStrategy, inject, input, output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { LmsDataService } from '../../services/lms-data.service';
import { NavItem, NavChildItem, APP_NAV_ITEMS, isNavigationItemActive, isNavChildActive, isAdminParentAllowed } from '../../models/navigation.model';

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'contents'
  }
})
export class SidebarComponent {
  isOpen = input<boolean>(true);
  close = output<void>();
  lms = inject(LmsDataService);
  router = inject(Router);

  isCompact = computed(() => this.lms.adminLayoutPreferences().navigationMode === 'compact_rail');
  isTopMenu = computed(() => this.lms.adminLayoutPreferences().navigationMode === 'top_menu');

  // Expanded menus state map
  expandedMenus = signal<Record<string, boolean>>({});
  expandedSubMenus = signal<Record<string, boolean>>({});

  navItems: NavItem[] = APP_NAV_ITEMS;

  constructor() {
    // Initial sync on startup
    this.syncActiveMenuWithRoute();

    // Whenever a menu item / route is selected, close all other menus and leave only the selected menu open
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.syncActiveMenuWithRoute();
    });
  }

  private syncActiveMenuWithRoute() {
    const currentUrl = this.router.url;
    const activeParent = this.navItems.find(item => item.children && item.children.length > 0 && isNavigationItemActive(currentUrl, item));
    if (activeParent) {
      this.expandedMenus.set({ [activeParent.label]: true });
      const activeSub = activeParent.children?.find(
        c => c.children && c.children.length > 0 && isNavChildActive(currentUrl, c)
      );
      if (activeSub) {
        this.expandedSubMenus.set({ [activeSub.label]: true });
      }
    } else {
      this.expandedMenus.set({});
      this.expandedSubMenus.set({});
    }
  }

  toggleMenu(menuLabel: string, event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    // Allow opening multiple menus when exploring/clicking headers
    this.expandedMenus.update(current => ({
      ...current,
      [menuLabel]: !current[menuLabel]
    }));
  }

  isMenuExpanded(menuLabel: string): boolean {
    return !!this.expandedMenus()[menuLabel];
  }

  toggleSubMenu(subMenuLabel: string, event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.expandedSubMenus.update(current => ({
      ...current,
      [subMenuLabel]: !current[subMenuLabel]
    }));
  }

  isSubMenuExpanded(subMenuLabel: string): boolean {
    return !!this.expandedSubMenus()[subMenuLabel];
  }

  isRouteActive(item: NavItem): boolean {
    return isNavigationItemActive(this.router.url, item);
  }

  isChildActive(child: NavChildItem | string): boolean {
    return isNavChildActive(this.router.url, child);
  }

  isAllowed(roles?: string[], label?: string, item?: NavItem): boolean {
    const permitted = this.lms.permittedRoles();
    const activeRole = this.lms.activeRole();

    // If active role is not in the account's permitted roles, deny immediately
    if (!permitted.includes(activeRole)) {
      return false;
    }

    if (item && !isAdminParentAllowed(item, activeRole, this.lms.isAdminPortalSession())) {
      return false;
    }

    if (this.lms.isAdminPortalSession()) {
      // In Admin Portal Session, suppress trainee-only / learner views
      if (label === 'My Learning' || label === 'My Plans' || label === 'My Schedule' || label === 'My Achievements' || label === 'My Transcripts') {
        return false;
      }
      if (!roles || roles.length === 0) return true;
      const hasAdmin = roles.includes('system_admin') || roles.includes('super_admin') || roles.includes('tenant_admin');
      if (!hasAdmin) return false;

      return roles.includes(activeRole) ||
        (activeRole === 'super_admin' && roles.includes('system_admin')) ||
        (activeRole === 'system_admin' && roles.includes('super_admin'));
    }

    // For standard session (e.g. Dumbledore who only has lms_admin, instructor, learner):
    // Never show items that strictly require system_admin or tenant_admin and don't include any permitted role
    if (!roles || roles.length === 0) return true;

    return roles.includes(activeRole) ||
      (activeRole === 'super_admin' && roles.includes('system_admin')) ||
      (activeRole === 'system_admin' && roles.includes('super_admin'));
  }

  onNavItemClick() {
    // Only close drawer on mobile viewports (< 1024px); keep open on desktop
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      this.close.emit();
    }
  }
}

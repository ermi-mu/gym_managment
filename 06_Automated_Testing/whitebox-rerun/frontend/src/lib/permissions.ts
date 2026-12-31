/**
 * Role-based access control for staff routes.
 *
 * This is the SINGLE SOURCE OF TRUTH for which roles can access which routes.
 * Both the Sidebar (visual hiding) and RoleRoute (URL guard) read from here.
 * To change permissions, only edit this file.
 */

export type StaffRoleLabel = 'Owner' | 'Manager' | 'Receptionist' | 'Trainer' | 'Guest Trainer';

const ROLE_PERMISSIONS: Record<StaffRoleLabel, string[]> = {
  // Owner sees everything
  Owner: [
    '/dashboard',
    '/members',
    '/memberships',
    '/attendance',
    '/classes',
    '/staff',
    '/billing',
    '/analytics',
    '/branches',
    '/users',
    '/settings',
    '/profile',
    '/browse-trainers',
    '/browse-trainers/performance',
  ],

  // Manager: no Analytics, Branches, Memberships, Company Settings.
  // Manager (and Owner) can also browse trainer profiles and view their
  // performance dashboards — Receptionist can browse but not view performance.
  Manager: [
    '/dashboard',
    '/members',
    '/attendance',
    '/classes',
    '/staff',
    '/billing',
    '/users',
    '/profile',
    '/browse-trainers',
    '/browse-trainers/performance',
  ],

  // Receptionist: Dashboard, Members, Memberships, Classes, Browse Trainers, Payments & Billing,
  // Profile only
  Receptionist: [
    '/dashboard',
    '/members',
    '/memberships',
    '/classes',
    '/browse-trainers',
    '/billing',
    '/profile',
  ],

  // Trainer: operational access, no admin/billing/HR
  Trainer: [
    '/dashboard',
    '/members',
    '/attendance',
    '/classes',
    '/profile',
  ],

  // Guest Trainer: record-only entry, no login or route access
  'Guest Trainer': [],
};

/**
 * Returns true if the given roleLabel can access the given route path.
 * Unknown or undefined roles are denied (fail-secure).
 */
export function canAccess(roleLabel: string | undefined, path: string): boolean {
  if (!roleLabel) return false;
  const allowed = ROLE_PERMISSIONS[roleLabel as StaffRoleLabel];
  if (!allowed) return false;
  return allowed.includes(path);
}

/**
 * Returns the ordered list of allowed route paths for a role.
 * Used by the Sidebar to conditionally render NavItems.
 */
export function getAllowedRoutes(roleLabel: string | undefined): string[] {
  if (!roleLabel) return [];
  return ROLE_PERMISSIONS[roleLabel as StaffRoleLabel] ?? [];
}

/**
 * Only Owner has Branches access → only Owner sees the Branch Switcher.
 */
export function canSeeBranchSwitcher(roleLabel: string | undefined): boolean {
  return canAccess(roleLabel, '/branches');
}

/**
 * Only Owner and Manager may view a trainer's performance dashboard from the
 * staff side. Receptionist can still browse trainer profiles, just without
 * this button.
 */
export function canViewTrainerPerformance(roleLabel: string | undefined): boolean {
  return canAccess(roleLabel, '/browse-trainers/performance');
}

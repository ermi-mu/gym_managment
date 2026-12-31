// ── Role-based email domains ── every account's email ends with a role tag (Owner→@owner.app,
// Trainer→@trainer.app, members→@member.app, …); login re-checks the pairing to block mismatches.

export const ROLE_EMAIL_DOMAINS: Record<string, string> = {
  Owner: 'owner.app',
  Manager: 'manager.app',
  Trainer: 'trainer.app',
  'Guest Trainer': 'guesttrainer.app',
  Receptionist: 'reception.app',
};

export const MEMBER_EMAIL_DOMAIN = 'member.app';

/** The email domain for a staff role label, or null for unknown roles. */
export function domainForRole(roleLabel: string): string | null {
  return ROLE_EMAIL_DOMAINS[roleLabel] ?? null;
}

/** Local part must be a sane mailbox name: letters/digits, dots/dashes/underscores inside. */
const LOCAL_PART_RE = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/i;

export function isValidLocalPart(localPart: string): boolean {
  return LOCAL_PART_RE.test(localPart);
}

/** "abebe" + "trainer.app" → "abebe@trainer.app" (lowercased). */
export function buildRoleEmail(localPart: string, domain: string): string {
  return `${localPart.trim().toLowerCase()}@${domain}`;
}

/** True if `email` ends with the given role tag (case-insensitive). */
export function emailMatchesDomain(email: string, domain: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${domain}`);
}

/** True if a staff email carries the correct tag for its role. */
export function staffEmailMatchesRole(email: string, roleLabel: string): boolean {
  const domain = domainForRole(roleLabel);
  // Roles we don't know (e.g. legacy 'admin') are not constrained.
  return domain === null || emailMatchesDomain(email, domain);
}

/** Human-readable rule for error messages, e.g. "Trainer emails must end with @trainer.app". */
export function roleEmailRule(roleLabel: string): string {
  const domain = domainForRole(roleLabel);
  return domain
    ? `${roleLabel} emails must end with @${domain}`
    : `Unknown role: ${roleLabel}`;
}

export const STAFF_ROLES = ['admin', 'analyst'] as const;

export function isStaffRole(role: string | null | undefined): boolean {
  return STAFF_ROLES.some(r => r === role);
}

import { UserRole } from '../generated/prisma/client.js';

export function canManageRole(
  actorRole: UserRole,
  targetRole: UserRole,
): boolean {
  if (actorRole === UserRole.SUPERADMIN) return true;
  return actorRole === UserRole.ADMIN && targetRole === UserRole.SURVEY;
}

export function canCreateRole(
  actorRole: UserRole,
  requestedRole: UserRole,
): boolean {
  return canManageRole(actorRole, requestedRole);
}

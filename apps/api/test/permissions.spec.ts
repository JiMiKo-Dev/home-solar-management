import { describe, expect, it } from 'vitest';

import { UserRole } from '../src/generated/prisma/client.js';
import { canCreateRole, canManageRole } from '../src/users/permissions.js';

describe('user permission matrix', () => {
  it('allows admins to manage survey users only', () => {
    expect(canManageRole(UserRole.ADMIN, UserRole.SURVEY)).toBe(true);
    expect(canManageRole(UserRole.ADMIN, UserRole.ADMIN)).toBe(false);
    expect(canManageRole(UserRole.ADMIN, UserRole.SUPERADMIN)).toBe(false);
  });

  it('allows superadmins to manage every role', () => {
    expect(canManageRole(UserRole.SUPERADMIN, UserRole.SURVEY)).toBe(true);
    expect(canManageRole(UserRole.SUPERADMIN, UserRole.ADMIN)).toBe(true);
    expect(canCreateRole(UserRole.SUPERADMIN, UserRole.SUPERADMIN)).toBe(true);
  });

  it('does not grant user management to survey users', () => {
    expect(canCreateRole(UserRole.SURVEY, UserRole.SURVEY)).toBe(false);
  });
});

import type { User } from '../generated/prisma/client.js';

export type PublicUser = Omit<User, 'passwordHash'>;

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdById: user.createdById,
    updatedById: user.updatedById,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

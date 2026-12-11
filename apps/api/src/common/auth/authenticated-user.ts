import type { UserRole } from '../../generated/prisma/client.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

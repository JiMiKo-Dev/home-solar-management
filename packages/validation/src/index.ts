import { z } from 'zod';

export const userRoleSchema = z.enum(['survey', 'admin', 'superadmin']);
export type UserRole = z.infer<typeof userRoleSchema>;

export const userStatusSchema = z.enum(['active', 'inactive']);
export type UserStatus = z.infer<typeof userStatusSchema>;

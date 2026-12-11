import { HttpStatus, Injectable } from '@nestjs/common';
import argon2 from 'argon2';

import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../common/auth/authenticated-user.js';
import { AppException } from '../common/errors/app.exception.js';
import { ErrorCode } from '../common/errors/error-code.js';
import {
  Prisma,
  UserRole,
  UserStatus,
  type User,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { ListUsersQueryDto } from './dto/list-users-query.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import { canCreateRole, canManageRole } from './permissions.js';
import { toPublicUser } from './user.presenter.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(actor: AuthenticatedUser, query: ListUsersQueryDto) {
    const where: Prisma.UserWhereInput = {
      ...(actor.role === UserRole.ADMIN ? { role: UserRole.SURVEY } : {}),
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search, mode: 'insensitive' } },
              { displayName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.pageSize;
    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: query.pageSize,
        orderBy: [{ role: 'asc' }, { displayName: 'asc' }],
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users.map(toPublicUser),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    };
  }

  async findOne(actor: AuthenticatedUser, id: string) {
    const target = await this.requireUser(id);
    this.assertCanManage(actor, target);
    return toPublicUser(target);
  }

  async create(
    actor: AuthenticatedUser,
    dto: CreateUserDto,
    requestId?: string,
  ) {
    const role = dto.role ?? UserRole.SURVEY;
    if (!canCreateRole(actor.role, role)) {
      throw new AppException(
        ErrorCode.UserRoleForbidden,
        'You cannot create a user with this role',
        HttpStatus.FORBIDDEN,
      );
    }

    const email = dto.email.trim().toLowerCase();
    await this.assertEmailAvailable(email);
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });
    const user = await this.prisma.user.create({
      data: {
        email,
        displayName: dto.displayName.trim(),
        passwordHash,
        role,
        createdById: actor.id,
        updatedById: actor.id,
      },
    });
    await this.audit.record({
      action: 'USER_CREATED',
      actorId: actor.id,
      targetUserId: user.id,
      entityType: 'User',
      entityId: user.id,
      after: this.auditSnapshot(user),
      requestId,
    });
    return toPublicUser(user);
  }

  async update(
    actor: AuthenticatedUser,
    id: string,
    dto: UpdateUserDto,
    requestId?: string,
  ) {
    const target = await this.requireUser(id);
    this.assertCanManage(actor, target);
    const email = dto.email?.trim().toLowerCase();
    if (email && email !== target.email) await this.assertEmailAvailable(email);

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(email ? { email } : {}),
        ...(dto.displayName ? { displayName: dto.displayName.trim() } : {}),
        updatedById: actor.id,
      },
    });
    await this.auditChange('USER_UPDATED', actor, target, user, requestId);
    return toPublicUser(user);
  }

  async updateStatus(
    actor: AuthenticatedUser,
    id: string,
    status: UserStatus,
    requestId?: string,
  ) {
    const target = await this.requireUser(id);
    this.assertCanManage(actor, target);
    if (actor.id === target.id && status === UserStatus.INACTIVE) {
      throw new AppException(
        ErrorCode.UserRoleForbidden,
        'You cannot deactivate your own account',
        HttpStatus.FORBIDDEN,
      );
    }
    if (target.role === UserRole.SUPERADMIN && status === UserStatus.INACTIVE) {
      await this.assertAnotherActiveSuperadmin(target.id);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: { status, updatedById: actor.id },
    });
    if (status === UserStatus.INACTIVE) {
      await this.prisma.authSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await this.auditChange(
      'USER_STATUS_CHANGED',
      actor,
      target,
      user,
      requestId,
    );
    return toPublicUser(user);
  }

  async updateRole(
    actor: AuthenticatedUser,
    id: string,
    role: UserRole,
    requestId?: string,
  ) {
    const target = await this.requireUser(id);
    if (actor.role !== UserRole.SUPERADMIN || actor.id === target.id) {
      throw new AppException(
        ErrorCode.UserRoleForbidden,
        'Only a superadmin can change another user role',
        HttpStatus.FORBIDDEN,
      );
    }
    if (target.role === UserRole.SUPERADMIN && role !== UserRole.SUPERADMIN) {
      await this.assertAnotherActiveSuperadmin(target.id);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: { role, updatedById: actor.id },
    });
    await this.prisma.authSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.auditChange('USER_ROLE_CHANGED', actor, target, user, requestId);
    return toPublicUser(user);
  }

  async resetPassword(
    actor: AuthenticatedUser,
    id: string,
    newPassword: string,
    requestId?: string,
  ): Promise<void> {
    const target = await this.requireUser(id);
    this.assertCanManage(actor, target);
    if (actor.id === target.id) {
      throw new AppException(
        ErrorCode.UserRoleForbidden,
        'Use the change-password endpoint for your own account',
        HttpStatus.FORBIDDEN,
      );
    }

    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { passwordHash, updatedById: actor.id },
      }),
      this.prisma.authSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    await this.audit.record({
      action: 'USER_PASSWORD_RESET',
      actorId: actor.id,
      targetUserId: target.id,
      entityType: 'User',
      entityId: target.id,
      requestId,
    });
  }

  private async requireUser(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new AppException(
        ErrorCode.ResourceNotFound,
        'User was not found',
        HttpStatus.NOT_FOUND,
      );
    }
    return user;
  }

  private assertCanManage(actor: AuthenticatedUser, target: User): void {
    if (!canManageRole(actor.role, target.role)) {
      throw new AppException(
        ErrorCode.UserRoleForbidden,
        'You cannot manage this user',
        HttpStatus.FORBIDDEN,
      );
    }
  }

  private async assertEmailAvailable(email: string): Promise<void> {
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new AppException(
        ErrorCode.UserEmailExists,
        'Email is already in use',
        HttpStatus.CONFLICT,
      );
    }
  }

  private async assertAnotherActiveSuperadmin(
    excludedId: string,
  ): Promise<void> {
    const count = await this.prisma.user.count({
      where: {
        id: { not: excludedId },
        role: UserRole.SUPERADMIN,
        status: UserStatus.ACTIVE,
      },
    });
    if (count === 0) {
      throw new AppException(
        ErrorCode.LastSuperadminRequired,
        'At least one active superadmin is required',
        HttpStatus.CONFLICT,
      );
    }
  }

  private auditSnapshot(user: User): Prisma.InputJsonObject {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      status: user.status,
    };
  }

  private async auditChange(
    action: string,
    actor: AuthenticatedUser,
    before: User,
    after: User,
    requestId?: string,
  ): Promise<void> {
    await this.audit.record({
      action,
      actorId: actor.id,
      targetUserId: after.id,
      entityType: 'User',
      entityId: after.id,
      before: this.auditSnapshot(before),
      after: this.auditSnapshot(after),
      requestId,
    });
  }
}

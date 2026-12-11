import { createHash, randomUUID } from 'node:crypto';

import { HttpStatus, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import argon2 from 'argon2';

import { AuditService } from '../audit/audit.service.js';
import { AppException } from '../common/errors/app.exception.js';
import { ErrorCode } from '../common/errors/error-code.js';
import { loadEnvironment } from '../config/env.js';
import { UserStatus, type User } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
}

interface RefreshPayload {
  sub: string;
  sessionId: string;
  type: 'refresh';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
  ) {}

  async login(dto: LoginDto, requestId?: string, ipAddress?: string) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
      await this.audit.record({
        action: 'AUTH_LOGIN_FAILED',
        metadata: { email },
        requestId,
        ipAddress,
      });
      throw new AppException(
        ErrorCode.AuthInvalidCredentials,
        'Email or password is incorrect',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new AppException(
        ErrorCode.AuthAccountInactive,
        'Account is inactive',
        HttpStatus.FORBIDDEN,
      );
    }

    const tokens = await this.issueTokenPair(user);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    await this.audit.record({
      action: 'AUTH_LOGIN_SUCCEEDED',
      actorId: user.id,
      targetUserId: user.id,
      entityType: 'User',
      entityId: user.id,
      requestId,
      ipAddress,
    });
    return { user: this.toPublicUser(user), ...tokens };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const payload = await this.verifyRefreshToken(refreshToken);
    const session = await this.prisma.authSession.findUnique({
      where: { id: payload.sessionId },
      include: { user: true },
    });

    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.refreshTokenHash !== this.hashToken(refreshToken)
    ) {
      throw new AppException(
        ErrorCode.AuthTokenInvalid,
        'Refresh token is invalid',
        HttpStatus.UNAUTHORIZED,
      );
    }
    if (session.user.status !== UserStatus.ACTIVE) {
      throw new AppException(
        ErrorCode.AuthAccountInactive,
        'Account is inactive',
        HttpStatus.FORBIDDEN,
      );
    }

    await this.prisma.authSession.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return this.issueTokenPair(session.user);
  }

  async logout(refreshToken: string): Promise<void> {
    try {
      const payload = await this.verifyRefreshToken(refreshToken);
      await this.prisma.authSession.updateMany({
        where: { id: payload.sessionId, userId: payload.sub, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } catch {
      // Logout remains idempotent and does not disclose token validity.
    }
  }

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    requestId?: string,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (
      !user ||
      !(await argon2.verify(user.passwordHash, dto.currentPassword))
    ) {
      throw new AppException(
        ErrorCode.AuthInvalidCredentials,
        'Current password is incorrect',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      this.prisma.authSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    await this.audit.record({
      action: 'USER_PASSWORD_CHANGED',
      actorId: user.id,
      targetUserId: user.id,
      entityType: 'User',
      entityId: user.id,
      requestId,
    });
  }

  private async issueTokenPair(user: User): Promise<TokenPair> {
    const environment = loadEnvironment();
    const sessionId = randomUUID();
    const accessToken = await this.jwtService.signAsync(
      { sub: user.id, type: 'access' },
      {
        secret: environment.jwtSecret,
        expiresIn: environment.accessTtlSeconds,
      },
    );
    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, sessionId, type: 'refresh' },
      {
        secret: environment.jwtSecret,
        expiresIn: environment.refreshTtlSeconds,
      },
    );

    await this.prisma.authSession.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshTokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + environment.refreshTtlSeconds * 1000),
      },
    });

    return {
      accessToken,
      refreshToken,
      accessTokenExpiresIn: environment.accessTtlSeconds,
      refreshTokenExpiresIn: environment.refreshTtlSeconds,
    };
  }

  private async verifyRefreshToken(token: string): Promise<RefreshPayload> {
    try {
      const payload = await this.jwtService.verifyAsync<RefreshPayload>(token, {
        secret: loadEnvironment().jwtSecret,
      });
      if (payload.type !== 'refresh' || !payload.sessionId)
        throw new Error('Invalid token type');
      return payload;
    } catch {
      throw new AppException(
        ErrorCode.AuthTokenExpired,
        'Refresh token is invalid or expired',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private toPublicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

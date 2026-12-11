import {
  HttpStatus,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';

import { loadEnvironment } from '../../config/env.js';
import { UserStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AppException } from '../errors/app.exception.js';
import { ErrorCode } from '../errors/error-code.js';
import type { AuthenticatedUser } from './authenticated-user.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

interface AccessTokenPayload {
  sub: string;
  type: 'access';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ])
    ) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<FastifyRequest & { user?: AuthenticatedUser }>();
    const token = this.extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new AppException(
        ErrorCode.AuthTokenInvalid,
        'Authentication is required',
        HttpStatus.UNAUTHORIZED,
      );
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: loadEnvironment().jwtSecret,
      });
    } catch {
      throw new AppException(
        ErrorCode.AuthTokenExpired,
        'Access token is invalid or expired',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (payload.type !== 'access') {
      throw new AppException(
        ErrorCode.AuthTokenInvalid,
        'Invalid access token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) {
      throw new AppException(
        ErrorCode.AuthTokenInvalid,
        'User no longer exists',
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

    request.user = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };
    return true;
  }

  private extractBearerToken(header: string | undefined): string | undefined {
    const [type, token] = header?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}

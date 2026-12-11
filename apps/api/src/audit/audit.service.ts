import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';

export interface AuditInput {
  action: string;
  actorId?: string;
  targetUserId?: string;
  entityType?: string;
  entityId?: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  metadata?: Prisma.InputJsonValue;
  requestId?: string;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        action: input.action,
        actorId: input.actorId,
        targetUserId: input.targetUserId,
        entityType: input.entityType,
        entityId: input.entityId,
        before: input.before,
        after: input.after,
        metadata: input.metadata,
        requestId: input.requestId,
        ipAddress: input.ipAddress,
      },
    });
  }

  findRecent(limit = 100) {
    return this.prisma.auditLog.findMany({
      take: Math.min(Math.max(limit, 1), 200),
      orderBy: { createdAt: 'desc' },
      include: {
        actor: {
          select: { id: true, email: true, displayName: true, role: true },
        },
        targetUser: {
          select: { id: true, email: true, displayName: true, role: true },
        },
      },
    });
  }
}

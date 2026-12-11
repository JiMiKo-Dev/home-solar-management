import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

import { Roles } from '../common/auth/roles.decorator.js';
import { UserRole } from '../generated/prisma/client.js';
import { AuditService } from './audit.service.js';

class AuditQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}

@ApiTags('audit')
@ApiBearerAuth()
@Roles(UserRole.ADMIN, UserRole.SUPERADMIN)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  findRecent(@Query() query: AuditQueryDto) {
    return this.audit.findRecent(query.limit);
  }
}

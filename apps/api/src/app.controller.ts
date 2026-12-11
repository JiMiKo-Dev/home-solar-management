import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { AppService } from './app.service.js';
import type { HealthResponse } from './app.service.js';
import { Public } from './common/auth/public.decorator.js';

@ApiTags('health')
@Controller('health')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Public()
  @ApiOkResponse({ description: 'API health status' })
  getHealth(): HealthResponse {
    return this.appService.getHealth();
  }
}

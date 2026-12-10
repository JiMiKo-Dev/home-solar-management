import { Injectable } from '@nestjs/common';

export interface HealthResponse {
  service: 'api';
  status: 'ok';
}

@Injectable()
export class AppService {
  getHealth(): HealthResponse {
    return { service: 'api', status: 'ok' };
  }
}

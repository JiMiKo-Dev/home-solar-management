import { describe, expect, it } from 'vitest';

import { AppService } from '../src/app.service';

describe('AppService', () => {
  it('returns the API health status', () => {
    expect(new AppService().getHealth()).toEqual({
      service: 'api',
      status: 'ok',
    });
  });
});

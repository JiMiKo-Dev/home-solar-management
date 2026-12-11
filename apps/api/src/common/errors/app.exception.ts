import { HttpException, type HttpStatus } from '@nestjs/common';

import type { ErrorCodeValue } from './error-code.js';

export class AppException extends HttpException {
  constructor(
    readonly code: ErrorCodeValue,
    message: string,
    status: HttpStatus,
    readonly details?: unknown,
  ) {
    super(message, status);
  }
}

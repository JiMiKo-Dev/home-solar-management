import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { AppException } from './app.exception.js';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<FastifyRequest>();
    const reply = context.getResponse<FastifyReply>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const response =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    const message = this.resolveMessage(response, exception);
    const code =
      exception instanceof AppException
        ? exception.code
        : this.resolveCode(response);
    const details =
      exception instanceof AppException
        ? exception.details
        : this.resolveDetails(response);

    void reply.status(status).send({
      statusCode: status,
      code,
      message,
      ...(details === undefined ? {} : { details }),
      requestId: request.id,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private resolveMessage(
    response: string | object | undefined,
    exception: unknown,
  ): string {
    if (typeof response === 'string') return response;
    if (response && 'message' in response) {
      const value = response.message;
      return Array.isArray(value) ? 'Request validation failed' : String(value);
    }
    if (exception instanceof Error && process.env.NODE_ENV !== 'production') {
      return exception.message;
    }
    return 'Internal server error';
  }

  private resolveCode(response: string | object | undefined): string {
    if (response && typeof response === 'object' && 'code' in response) {
      return String(response.code);
    }
    return 'INTERNAL_SERVER_ERROR';
  }

  private resolveDetails(response: string | object | undefined): unknown {
    if (response && typeof response === 'object' && 'message' in response) {
      return Array.isArray(response.message) ? response.message : undefined;
    }
    return undefined;
  }
}

import { HttpStatus, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

import { AppModule } from './app.module.js';
import { AppException } from './common/errors/app.exception.js';
import { ErrorCode } from './common/errors/error-code.js';
import { HttpExceptionFilter } from './common/errors/http-exception.filter.js';

export interface ApplicationContext {
  app: NestFastifyApplication;
  document: OpenAPIObject;
}

export async function createApplication(): Promise<ApplicationContext> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: process.env.NODE_ENV !== 'test' }),
  );

  app.setGlobalPrefix('api');
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) =>
        new AppException(
          ErrorCode.ValidationFailed,
          'Request validation failed',
          HttpStatus.BAD_REQUEST,
          errors.map((error) => ({
            field: error.property,
            constraints: error.constraints,
          })),
        ),
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Home Solar Management API')
    .setDescription('Research API for survey and bill-extraction workflows')
    .setVersion('0.2.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  return { app, document };
}

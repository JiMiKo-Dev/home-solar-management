import { randomUUID } from 'node:crypto';

import type { NestFastifyApplication } from '@nestjs/platform-fastify';

import { createApplication } from './create-app.js';
import { PrismaService } from './prisma/prisma.service.js';

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: { id: string; role: string };
}

async function request(
  app: NestFastifyApplication,
  method: 'GET' | 'POST' | 'PATCH',
  url: string,
  options: { token?: string; payload?: object } = {},
) {
  return app.inject({
    method,
    url: `/api${url}`,
    headers: options.token
      ? { authorization: `Bearer ${options.token}` }
      : undefined,
    payload: options.payload,
  });
}

async function login(
  app: NestFastifyApplication,
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await request(app, 'POST', '/auth/login', {
    payload: { email, password },
  });
  if (response.statusCode !== 201) {
    throw new Error(
      `Login failed for ${email}: ${response.statusCode} ${response.body}`,
    );
  }
  return response.json<LoginResponse>();
}

const { app } = await createApplication();
await app.init();
const prisma = app.get(PrismaService);
let temporaryUserId: string | undefined;

try {
  const survey = await login(
    app,
    process.env.SEED_SURVEY_EMAIL ?? 'survey@example.test',
    process.env.SEED_SURVEY_PASSWORD ?? 'MockSurvey123!',
  );
  const admin = await login(
    app,
    process.env.SEED_ADMIN_EMAIL ?? 'admin@example.test',
    process.env.SEED_ADMIN_PASSWORD ?? 'MockAdmin123!',
  );
  const superadmin = await login(
    app,
    process.env.SEED_SUPERADMIN_EMAIL ?? 'superadmin@example.test',
    process.env.SEED_SUPERADMIN_PASSWORD ?? 'MockSuperadmin123!',
  );

  const surveyUsersResponse = await request(app, 'GET', '/users', {
    token: survey.accessToken,
  });
  if (surveyUsersResponse.statusCode !== 403) {
    throw new Error(
      `Expected survey user list to return 403, received ${surveyUsersResponse.statusCode}`,
    );
  }

  const forbiddenCreateResponse = await request(app, 'POST', '/users', {
    token: admin.accessToken,
    payload: {
      email: `blocked-${randomUUID()}@example.test`,
      displayName: 'Blocked Admin',
      password: 'BlockedPassword123!',
      role: 'ADMIN',
    },
  });
  if (forbiddenCreateResponse.statusCode !== 403) {
    throw new Error(
      `Expected admin creating admin to return 403, received ${forbiddenCreateResponse.statusCode}`,
    );
  }

  const email = `integration-${randomUUID()}@example.test`;
  const createResponse = await request(app, 'POST', '/users', {
    token: superadmin.accessToken,
    payload: {
      email,
      displayName: 'Integration Survey',
      password: 'IntegrationPassword123!',
      role: 'SURVEY',
    },
  });
  if (createResponse.statusCode !== 201) {
    throw new Error(
      `Creating survey user failed: ${createResponse.statusCode} ${createResponse.body}`,
    );
  }
  temporaryUserId = createResponse.json<{ id: string }>().id;

  const temporaryLogin = await login(app, email, 'IntegrationPassword123!');
  const deactivateResponse = await request(
    app,
    'PATCH',
    `/users/${temporaryUserId}/status`,
    {
      token: superadmin.accessToken,
      payload: { status: 'INACTIVE' },
    },
  );
  if (deactivateResponse.statusCode !== 200) {
    throw new Error(`Deactivation failed: ${deactivateResponse.statusCode}`);
  }

  const inactiveMeResponse = await request(app, 'GET', '/auth/me', {
    token: temporaryLogin.accessToken,
  });
  if (inactiveMeResponse.statusCode !== 403) {
    throw new Error(
      `Expected inactive token to return 403, received ${inactiveMeResponse.statusCode}`,
    );
  }

  console.log(
    'Integration checks passed: authentication, RBAC, user management, inactive accounts.',
  );
} finally {
  if (temporaryUserId) {
    await prisma.auditLog.deleteMany({
      where: { targetUserId: temporaryUserId },
    });
    await prisma.user.deleteMany({ where: { id: temporaryUserId } });
  }
  await app.close();
}

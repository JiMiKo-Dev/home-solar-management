import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';
import { config } from 'dotenv';

import {
  PrismaClient,
  UserRole,
  UserStatus,
} from '../src/generated/prisma/client.js';

config({ path: '../../.env' });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required to seed the database');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const seedUsers = [
  {
    email: process.env.SEED_SUPERADMIN_EMAIL ?? 'superadmin@example.test',
    password: process.env.SEED_SUPERADMIN_PASSWORD ?? 'MockSuperadmin123!',
    displayName: 'Mock Superadmin',
    role: UserRole.SUPERADMIN,
  },
  {
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@example.test',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'MockAdmin123!',
    displayName: 'Mock Admin',
    role: UserRole.ADMIN,
  },
  {
    email: process.env.SEED_SURVEY_EMAIL ?? 'survey@example.test',
    password: process.env.SEED_SURVEY_PASSWORD ?? 'MockSurvey123!',
    displayName: 'Mock Survey User',
    role: UserRole.SURVEY,
  },
] as const;

async function main(): Promise<void> {
  for (const user of seedUsers) {
    const passwordHash = await argon2.hash(user.password, {
      type: argon2.argon2id,
    });
    await prisma.user.upsert({
      where: { email: user.email.toLowerCase() },
      update: {
        displayName: user.displayName,
        passwordHash,
        role: user.role,
        status: UserStatus.ACTIVE,
      },
      create: {
        email: user.email.toLowerCase(),
        displayName: user.displayName,
        passwordHash,
        role: user.role,
        status: UserStatus.ACTIVE,
      },
    });
  }
}

main()
  .finally(async () => prisma.$disconnect())
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });

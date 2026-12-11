export interface AppEnvironment {
  databaseUrl: string;
  jwtSecret: string;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

export function loadEnvironment(): AppEnvironment {
  const jwtSecret = required('JWT_SECRET');
  if (jwtSecret.length < 24) {
    throw new Error('JWT_SECRET must contain at least 24 characters');
  }

  return {
    databaseUrl: required('DATABASE_URL'),
    jwtSecret,
    accessTtlSeconds: positiveInteger('JWT_ACCESS_TTL_SECONDS', 900),
    refreshTtlSeconds: positiveInteger('JWT_REFRESH_TTL_SECONDS', 604800),
  };
}

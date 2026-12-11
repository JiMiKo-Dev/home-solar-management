import argon2 from 'argon2';
import { describe, expect, it } from 'vitest';

describe('password hashing', () => {
  it('uses an Argon2 hash instead of storing the plaintext password', async () => {
    const password = 'MockPassword123!';
    const hash = await argon2.hash(password, { type: argon2.argon2id });

    expect(hash).not.toContain(password);
    await expect(argon2.verify(hash, password)).resolves.toBe(true);
  });
});

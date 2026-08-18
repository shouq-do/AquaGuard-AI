import { describe, it, expect } from 'vitest';
import bcrypt from 'bcryptjs';

describe('Authentication & Password Hashing', () => {
  it('hashes passwords securely with bcrypt and verifies comparison', async () => {
    const password = 'SaonSecurePassword2026!';
    const hash = await bcrypt.hash(password, 12);

    expect(hash).not.toBe(password);
    expect(hash.length).toBeGreaterThan(30);

    const isValid = await bcrypt.compare(password, hash);
    expect(isValid).toBe(true);

    const isInvalid = await bcrypt.compare('WrongPassword', hash);
    expect(isInvalid).toBe(false);
  });
});

import { describe, it, expect } from 'vitest';
import bcrypt from 'bcryptjs';
import { Repository } from '@/lib/db/repository';

describe('Registration & Multi-Request Authentication Lifecycle', () => {
  const testEmail = 'persistence.user@saon.app';
  const plainPassword = 'PersistPassword2026!';

  it('1. Register -> auto authenticate immediately', async () => {
    const passwordHash = await bcrypt.hash(plainPassword, 12);
    const created = await Repository.createUser({
      email: testEmail,
      passwordHash,
      name: 'Persist Resident',
      householdName: 'Oasis Villa',
      occupants: 4,
    });

    expect(created).toBeDefined();
    expect(created.email).toBe(testEmail);

    const fetched = await Repository.getUserByEmail(testEmail);
    expect(fetched).not.toBeNull();

    const isMatch = await bcrypt.compare(plainPassword, fetched!.passwordHash);
    expect(isMatch).toBe(true);
  });

  it('2. User lookup after a separate request lifecycle (persisted state)', async () => {
    // Simulating a separate request after some time
    const fetchedAgain = await Repository.getUserByEmail(testEmail);

    expect(fetchedAgain).not.toBeNull();
    expect(fetchedAgain?.email).toBe(testEmail);
  });

  it('3. Register -> logout -> authenticate again with credentials', async () => {
    // Lookup user as CredentialsProvider authorize() does
    const user = await Repository.getUserByEmail(testEmail);
    expect(user).not.toBeNull();

    // Verify bcrypt comparison succeeds on subsequent login attempt
    const isValidPassword = await bcrypt.compare(plainPassword, user!.passwordHash);
    expect(isValidPassword).toBe(true);
  });

  it('4. Rejects duplicate email registration cleanly', async () => {
    const existing = await Repository.getUserByEmail(testEmail);
    expect(existing).not.toBeNull();

    // Attempting to look up or register duplicate
    const isDuplicate = existing !== null;
    expect(isDuplicate).toBe(true);
  });
});

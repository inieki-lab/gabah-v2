// server/infrastructure/password.ts
// Password hashing with bcrypt (cost factor 12).
// Never store plaintext passwords.

import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export interface PasswordHash {
  hash: string;
  method: 'bcrypt';
  rounds: number;
}

export async function hashPassword(plainPassword: string): Promise<PasswordHash> {
  if (plainPassword.length < 8) {
    throw new Error(`Password must be at least ${8} characters`);
  }
  const hash = await bcrypt.hash(plainPassword, SALT_ROUNDS);
  return { hash, method: 'bcrypt', rounds: SALT_ROUNDS };
}

export async function verifyPassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export async function hashWithCost(
  plainPassword: string,
  cost: number
): Promise<PasswordHash> {
  const hash = await bcrypt.hash(plainPassword, cost);
  return { hash, method: 'bcrypt', rounds: cost };
}

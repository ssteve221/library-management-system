import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

vi.mock('bcrypt', () => ({
  hash: vi.fn(),
  compare: vi.fn(),
}));

const findUnique = vi.fn();
const create = vi.fn();
const sign = vi.fn();

const prisma = {
  user: { findUnique, create },
} as unknown as PrismaService;

const jwt = { sign } as unknown as JwtService;

const storedUser = {
  id: 1,
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  password: 'hashed-password',
  role: Role.LIBRARIAN,
  createdAt: new Date(),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    sign.mockReturnValue('signed-token');
    service = new AuthService(prisma, jwt);
  });

  it('hashes the password before saving a new user', async () => {
    findUnique.mockResolvedValue(null);
    vi.mocked(bcrypt.hash).mockResolvedValue('hashed-password' as never);
    create.mockResolvedValue(storedUser);

    const result = await service.register({
      email: 'ada@example.com',
      name: 'Ada Lovelace',
      password: 'secret123',
    });

    expect(bcrypt.hash).toHaveBeenCalledWith('secret123', 10);
    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({ password: 'hashed-password', role: Role.PATRON }),
    });
    expect(result.access_token).toBe('signed-token');
    expect(result.user).not.toHaveProperty('password');
  });

  it('rejects registration when the email is already taken', async () => {
    findUnique.mockResolvedValue(storedUser);

    await expect(
      service.register({ email: 'ada@example.com', name: 'Ada', password: 'secret123' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('compares the supplied password during login', async () => {
    findUnique.mockResolvedValue(storedUser);
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

    const result = await service.login({ email: 'ada@example.com', password: 'secret123' });

    expect(bcrypt.compare).toHaveBeenCalledWith('secret123', 'hashed-password');
    expect(result.access_token).toBe('signed-token');
  });

  it('rejects login with a wrong password', async () => {
    findUnique.mockResolvedValue(storedUser);
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

    await expect(
      service.login({ email: 'ada@example.com', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

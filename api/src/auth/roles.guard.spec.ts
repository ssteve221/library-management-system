import { ForbiddenException } from '@nestjs/common';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard.js';

function contextFor(role?: Role): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => ({ user: role ? { id: 1, email: 'a@example.com', name: 'A', role } : undefined }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let getAllAndOverride: ReturnType<typeof vi.fn>;
  let guard: RolesGuard;

  beforeEach(() => {
    getAllAndOverride = vi.fn();
    guard = new RolesGuard({ getAllAndOverride } as unknown as Reflector);
  });

  it('allows routes without a @Roles() requirement', () => {
    getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(contextFor())).toBe(true);
  });

  it('allows a user whose role is required', () => {
    getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);

    expect(guard.canActivate(contextFor(Role.LIBRARIAN))).toBe(true);
  });

  it('rejects a user whose role is not required', () => {
    getAllAndOverride.mockReturnValue([Role.LIBRARIAN]);

    expect(() => guard.canActivate(contextFor(Role.PATRON))).toThrow(ForbiddenException);
  });
});

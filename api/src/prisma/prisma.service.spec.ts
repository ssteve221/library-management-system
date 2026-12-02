import { beforeEach, describe, expect, it, vi } from 'vitest';

const connect = vi.fn();
const disconnect = vi.fn();

vi.mock('@prisma/client', () => ({
  PrismaClient: class {
    $connect = connect;
    $disconnect = disconnect;
  },
}));

const { PrismaService } = await import('./prisma.service.js');

describe('PrismaService', () => {
  beforeEach(() => {
    connect.mockReset().mockResolvedValue(undefined);
    disconnect.mockReset().mockResolvedValue(undefined);
  });

  it('connects to the database when the module initializes', async () => {
    const service = new PrismaService();

    await service.onModuleInit();

    expect(connect).toHaveBeenCalledOnce();
  });

  it('disconnects from the database when the module is destroyed', async () => {
    const service = new PrismaService();

    await service.onModuleDestroy();

    expect(disconnect).toHaveBeenCalledOnce();
  });
});

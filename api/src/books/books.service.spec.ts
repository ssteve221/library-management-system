import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { BooksService } from './books.service.js';

const findMany = vi.fn();
const count = vi.fn();
const findUnique = vi.fn();
const create = vi.fn();

const prisma = {
  book: { findMany, count, findUnique, create },
  genre: { findUnique },
} as unknown as PrismaService;

describe('BooksService', () => {
  let service: BooksService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BooksService(prisma);
  });

  it('builds a where clause from genreId and search and applies skip/take', async () => {
    findMany.mockResolvedValue([]);
    count.mockResolvedValue(0);

    const result = await service.findAll({ genreId: 2, search: 'dune', page: 3, limit: 5 });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          genreId: 2,
          OR: [
            { title: { contains: 'dune', mode: 'insensitive' } },
            { author: { contains: 'dune', mode: 'insensitive' } },
            { isbn: { contains: 'dune' } },
          ],
        },
        skip: 10,
        take: 5,
      }),
    );
    expect(count).toHaveBeenCalledWith({
      where: expect.objectContaining({ genreId: 2 }),
    });
    expect(result.meta).toEqual({ page: 3, limit: 5, total: 0, totalPages: 0 });
  });

  it('clamps pagination to safe bounds', async () => {
    findMany.mockResolvedValue([]);
    count.mockResolvedValue(0);

    const result = await service.findAll({ page: 0, limit: 1000 });

    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 100 }));
    expect(result.meta).toEqual({ page: 1, limit: 100, total: 0, totalPages: 0 });
  });

  it('rejects a book whose genre does not exist', async () => {
    findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        title: 'Orphan Book',
        author: 'Nobody',
        isbn: '1234567890',
        totalCopies: 1,
        genreId: 999,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(create).not.toHaveBeenCalled();
  });
});

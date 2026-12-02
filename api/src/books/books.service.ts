import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

export interface FindBooksOptions {
  genreId?: number;
  search?: string;
  page?: number;
  limit?: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBookDto) {
    await this.assertGenreExists(dto.genreId);

    try {
      return await this.prisma.book.create({
        data: dto,
        include: { genre: true },
      });
    } catch (error) {
      this.rethrowKnownError(error, dto.isbn);
    }
  }

  async findAll(options: FindBooksOptions) {
    const page = Math.max(options.page ?? DEFAULT_PAGE, 1);
    const limit = Math.min(Math.max(options.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const search = options.search?.trim();

    const where: Prisma.BookWhereInput = {};

    if (options.genreId !== undefined) {
      where.genreId = options.genreId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        { isbn: { contains: search } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        include: { genre: true },
        orderBy: { title: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: {
        genre: true,
        reviews: { include: { user: { select: { id: true, name: true } } } },
      },
    });

    if (!book) {
      throw new NotFoundException(`Book ${id} was not found.`);
    }

    return book;
  }

  async update(id: number, dto: UpdateBookDto) {
    await this.findOne(id);

    if (dto.genreId !== undefined) {
      await this.assertGenreExists(dto.genreId);
    }

    try {
      return await this.prisma.book.update({
        where: { id },
        data: dto,
        include: { genre: true },
      });
    } catch (error) {
      this.rethrowKnownError(error, dto.isbn);
    }
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.$transaction(async (tx) => {
      await tx.review.deleteMany({ where: { bookId: id } });
      return tx.book.delete({ where: { id } });
    });
  }

  private async assertGenreExists(genreId: number) {
    const genre = await this.prisma.genre.findUnique({ where: { id: genreId } });

    if (!genre) {
      throw new BadRequestException(`Genre ${genreId} does not exist.`);
    }
  }

  private rethrowKnownError(error: unknown, isbn?: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException(`A book with ISBN "${isbn}" already exists.`);
      }

      if (error.code === 'P2025') {
        throw new NotFoundException('The requested book was not found.');
      }
    }

    throw error;
  }
}

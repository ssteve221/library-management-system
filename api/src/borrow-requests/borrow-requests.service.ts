import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';
import { calculateFine } from './fine-calculator.js';

const DEFAULT_LOAN_DAYS = 14;
const FINE_RATE_PER_DAY = 0.5;

const requestInclude = {
  book: { include: { genre: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BorrowRequestInclude;

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });

    if (!book) {
      throw new BadRequestException(`Book ${dto.bookId} does not exist.`);
    }

    const activeRequest = await this.prisma.borrowRequest.findFirst({
      where: {
        userId,
        bookId: dto.bookId,
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
    });

    if (activeRequest) {
      throw new ConflictException('You already have an active request for this book.');
    }

    return this.prisma.borrowRequest.create({
      data: { userId, bookId: dto.bookId },
      include: requestInclude,
    });
  }

  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      include: requestInclude,
      orderBy: { requestedAt: 'desc' },
    });
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: requestInclude,
      orderBy: { requestedAt: 'desc' },
    });
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException(`Borrow request ${id} was not found.`);
    }

    const data: {
      status: BorrowStatus;
      dueDate?: Date;
      returnedAt?: Date;
      fineAmount?: number;
    } = { status: dto.status };

    const suppliedDueDate = dto.dueDate ? new Date(dto.dueDate) : undefined;
    let dueDate = suppliedDueDate ?? existing.dueDate;

    if (dto.status === BorrowStatus.APPROVED && !dueDate) {
      dueDate = addDays(new Date(), DEFAULT_LOAN_DAYS);
    }

    if (suppliedDueDate) {
      data.dueDate = suppliedDueDate;
    }

    if (dueDate && !existing.dueDate && dto.status !== BorrowStatus.RETURNED) {
      data.dueDate = dueDate;
    }

    if (dto.status === BorrowStatus.RETURNED) {
      // A request returned without ever being approved still needs a reference
      // date: fall back to the standard loan period from the request date.
      const effectiveDueDate = dueDate ?? addDays(existing.requestedAt, DEFAULT_LOAN_DAYS);
      const returnedAt = dto.returnDate ? new Date(dto.returnDate) : new Date();

      data.dueDate = effectiveDueDate;
      data.returnedAt = returnedAt;
      data.fineAmount = calculateFine(effectiveDueDate, returnedAt, FINE_RATE_PER_DAY);
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: requestInclude,
    });
  }
}

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto.js';

const bookingInclude = {
  space: true,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException('The end time must be after the start time.');
    }

    const date = this.parseDate(dto.date);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (date < today) {
      throw new BadRequestException('Bookings cannot be made for a past date.');
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });

    if (!space || !space.isActive) {
      throw new BadRequestException(`Space ${dto.spaceId} is not available.`);
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date,
        status: { not: BookingStatus.CANCELLED },
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });

    if (conflict) {
      throw new ConflictException('That space is already booked for the selected time.');
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
      include: bookingInclude,
    });
  }

  findAll(status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: status ? { status } : undefined,
      include: bookingInclude,
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
    });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: bookingInclude,
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
    });
  }

  async updateStatus(id: number, dto: UpdateBookingStatusDto) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });

    if (!booking) {
      throw new NotFoundException(`Booking ${id} was not found.`);
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: dto.status },
      include: bookingInclude,
    });
  }

  private parseDate(value: string): Date {
    const normalized = value.length === 10 ? `${value}T00:00:00.000Z` : value;
    const parsed = new Date(normalized);

    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('date must be a valid date.');
    }

    return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
  }
}

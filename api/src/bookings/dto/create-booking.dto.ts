import { Type } from 'class-transformer';
import { IsDateString, IsInt, Matches, Min } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateBookingDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  spaceId: number;

  @IsDateString()
  date: string;

  @Matches(TIME_PATTERN, { message: 'startTime must use the HH:mm format' })
  startTime: string;

  @Matches(TIME_PATTERN, { message: 'endTime must use the HH:mm format' })
  endTime: string;
}

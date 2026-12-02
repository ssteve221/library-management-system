const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export type DateInput = Date | string | number;

function toDate(value: DateInput, label: string): Date {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`${label} must be a valid date.`);
  }

  return date;
}

/**
 * Calculates an overdue fine. No fine is charged when the book is returned on
 * or before its due date; any started late day is rounded up.
 */
export function calculateFine(
  dueDate: DateInput,
  returnDate: DateInput,
  ratePerDay: number,
): number {
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a non-negative number.');
  }

  const due = toDate(dueDate, 'dueDate');
  const returned = toDate(returnDate, 'returnDate');

  if (returned.getTime() <= due.getTime()) {
    return 0;
  }

  const daysLate = Math.ceil((returned.getTime() - due.getTime()) / MILLISECONDS_PER_DAY);

  return Math.round(daysLate * ratePerDay * 100) / 100;
}

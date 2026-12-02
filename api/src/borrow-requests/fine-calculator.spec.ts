import { describe, expect, it } from 'vitest';
import { calculateFine } from './fine-calculator.js';

describe('calculateFine', () => {
  it('charges nothing when the book is returned on time', () => {
    const dueDate = new Date('2026-01-10T12:00:00.000Z');
    const returnDate = new Date('2026-01-10T11:30:00.000Z');

    expect(calculateFine(dueDate, returnDate, 0.5)).toBe(0);
  });

  it('charges the daily rate for every late day', () => {
    const dueDate = new Date('2026-01-10T12:00:00.000Z');
    const returnDate = new Date('2026-01-13T12:00:00.000Z');

    expect(calculateFine(dueDate, returnDate, 0.5)).toBe(1.5);
  });

  it('rounds a started late day up', () => {
    expect(calculateFine('2026-01-10T12:00:00.000Z', '2026-01-10T13:00:00.000Z', 0.25)).toBe(0.25);
  });

  it('rounds monetary values to two decimals', () => {
    expect(calculateFine('2026-01-01T00:00:00.000Z', '2026-01-04T00:00:00.000Z', 0.333)).toBe(1);
  });
});

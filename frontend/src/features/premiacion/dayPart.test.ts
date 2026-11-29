import { describe, expect, it } from 'vitest';
import { getDayPart } from './dayPart';

// Colombia es UTC-5 todo el año
const bogota = (time: string) => new Date(`2026-11-28T${time}:00-05:00`);

describe('getDayPart', () => {
  it.each([
    ['05:00', 'manana'],
    ['11:59', 'manana'],
    ['12:00', 'tarde'],
    ['17:59', 'tarde'],
    ['18:00', 'noche'],
    ['00:00', 'noche'],
    ['04:59', 'noche'],
  ])('a las %s es %s', (time, expected) => {
    expect(getDayPart(bogota(time))).toBe(expected);
  });
});

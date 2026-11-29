import { describe, expect, it } from 'vitest';
import { getViewableSeasons, pickDefaultSeason } from './seasons';
import type { ISeason, SeasonStatus } from '../types';

const season = (id: string, status: SeasonStatus, start: string, end: string): ISeason => ({
  id,
  name: id,
  status,
  startDate: start,
  endDate: end,
});

const old = season('old', 'COMPLETED', '2026-01-01', '2026-05-31');
const last = season('last', 'COMPLETED', '2026-06-01', '2026-11-30');
const active = season('active', 'ACTIVE', '2026-12-01', '2027-05-31');
const next = season('next', 'UPCOMING', '2027-06-01', '2027-11-30');

describe('temporadas del ranking', () => {
  it('abre la activa cuando existe', () => {
    expect(pickDefaultSeason([old, active, last])?.id).toBe('active');
  });

  it('sin activa abre la última cerrada', () => {
    expect(pickDefaultSeason([old, next, last])?.id).toBe('last');
  });

  it('sin temporadas jugadas no elige ninguna', () => {
    expect(pickDefaultSeason([next])).toBeNull();
  });

  it('lista activa y cerradas, la más reciente primero', () => {
    expect(getViewableSeasons([old, next, active, last]).map(s => s.id)).toEqual([
      'active',
      'last',
      'old',
    ]);
  });
});

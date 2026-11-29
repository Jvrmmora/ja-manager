import type { ISeason } from '../types';

const time = (date: string | Date) => new Date(date).getTime();

/** Temporadas con ranking para consultar (activa y finalizadas), la más reciente primero. */
export const getViewableSeasons = (seasons: ISeason[]): ISeason[] =>
  seasons
    .filter(s => s.status === 'ACTIVE' || s.status === 'COMPLETED')
    .sort((a, b) => time(b.startDate) - time(a.startDate));

/** La temporada activa; si no hay, la última que se cerró. */
export const pickDefaultSeason = (seasons: ISeason[]): ISeason | null =>
  seasons.find(s => s.status === 'ACTIVE') ??
  seasons
    .filter(s => s.status === 'COMPLETED')
    .sort((a, b) => time(b.endDate) - time(a.endDate))[0] ??
  null;

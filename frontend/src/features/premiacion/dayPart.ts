// Momento del día en Colombia en que se ve la premiación: de él dependen el
// título de la intro y el video, que lo trae grabado.
export type DayPart = 'manana' | 'tarde' | 'noche';

export const OPENING_TITLES: Record<DayPart, string> = {
  manana: 'Mañana de premiación',
  tarde: 'Tarde de premiación',
  noche: 'Noche de premiación',
};

/** Mañana de 5:00 a 11:59, tarde de 12:00 a 17:59 y noche el resto */
export const getDayPart = (date: Date = new Date()): DayPart => {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(date)
  );
  if (hour >= 5 && hour < 12) return 'manana';
  if (hour >= 12 && hour < 18) return 'tarde';
  return 'noche';
};

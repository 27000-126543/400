import type { TimeSlot, Session } from '../types';

export function recommendOptimalSlots(
  slots: TimeSlot[],
  playerCount: number,
  difficulty: string
): TimeSlot[] {
  const scored = slots
    .filter((s) => s.sessionId)
    .map((slot) => {
      const isFull = slot.currentBookings >= slot.capacity;
      const capacityRatio = playerCount / slot.capacity;
      const capacityScore = isFull ? 0.1 : (capacityRatio <= 1 && capacityRatio >= 0.5 ? 1 : capacityRatio < 0.5 ? 0.5 : 0.2);

      const hostLoadScore = 1 - slot.hostLoad;

      const hour = parseInt(slot.startTime.split(':')[0], 10);
      let timeScore = 0.5;
      if (hour >= 13 && hour < 17) timeScore = 0.8;
      if (hour >= 17 && hour <= 21) timeScore = 1;
      if (hour < 10) timeScore = 0.3;

      let difficultyBonus = 0;
      if (difficulty === 'hard' || difficulty === 'expert') {
        if (hour >= 13) difficultyBonus = 0.1;
      }

      const totalScore = capacityScore * 0.4 + hostLoadScore * 0.35 + timeScore * 0.25 + difficultyBonus;

      return { ...slot, score: totalScore };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 5);
}

export function calculateHostLoad(
  sessions: Session[],
  hostId: string,
  date: string
): number {
  const hostSessions = sessions.filter(
    (s) => s.hostId === hostId && s.date === date && s.status !== 'cancelled'
  );

  if (hostSessions.length === 0) return 0;

  const totalMinutes = hostSessions.reduce((sum, s) => {
    const [sh, sm] = s.startTime.split(':').map(Number);
    const [eh, em] = s.endTime.split(':').map(Number);
    return sum + (eh * 60 + em) - (sh * 60 + sm);
  }, 0);

  const maxMinutes = 12 * 60;
  const load = totalMinutes / maxMinutes;
  return Math.min(Math.max(load, 0), 1);
}

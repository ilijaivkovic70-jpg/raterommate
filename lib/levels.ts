// Korak 2.2: nivoi (1-5) po poenima. Poene dodeljuje baza (012_points.sql);
// nivo je čisto izveden prikaz, ne čuva se posebno.
const LEVEL_THRESHOLDS = [0, 50, 150, 300, 500] as const;

export function getLevel(points: number): number {
  let level = 1;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (points >= LEVEL_THRESHOLDS[i]) level = i + 1;
  }
  return level;
}

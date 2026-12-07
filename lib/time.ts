// Kratak opis starosti na srpskom: "danas", "pre 3 dana", "pre 2 meseca"...

function plural(n: number, one: string, few: string, many: string): string {
  const last = n % 10;
  const lastTwo = n % 100;
  if (last === 1 && lastTwo !== 11) return one;
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return few;
  return many;
}

export function formatAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return "danas";
  if (days < 30) return `pre ${days} ${plural(days, "dan", "dana", "dana")}`;
  const months = Math.floor(days / 30);
  if (months < 12) {
    return `pre ${months} ${plural(months, "mesec", "meseca", "meseci")}`;
  }
  const years = Math.floor(days / 365);
  return `pre ${years} ${plural(years, "godinu", "godine", "godina")}`;
}

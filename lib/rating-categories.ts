// Kategorije ocenjivanja. Ključevi su isti kao u `ratings.scores` i pogledu `profile_stats`.
export const RATING_CATEGORIES = [
  { key: "cistoca", label: "Čistoća" },
  { key: "higijena", label: "Higijena" },
  { key: "komunikacija", label: "Komunikacija" },
  { key: "tisina", label: "Tišina / noćni mir" },
  { key: "postovanje", label: "Poštovanje tuđih stvari" },
  { key: "gosti", label: "Gosti i žurke" },
] as const;

export type RatingCategoryKey = (typeof RATING_CATEGORIES)[number]["key"];

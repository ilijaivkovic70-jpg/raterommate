import { z } from "zod";

// Provera unosa na serveru. Granice odgovaraju CHECK pravilima u bazi (001_init.sql).

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Unesi ispravnu mejl adresu.")
  .max(254, "Mejl adresa je predugačka.");

export const codeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Kod ima tačno 6 cifara.");

// Token koji Turnstile widget vrati posle provere (nije tajna, ali je jednokratan).
export const captchaTokenSchema = z
  .string()
  .min(1, "Potvrdi da nisi robot.")
  .max(2048, "Provera nije ispravna.");

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Ime mora imati bar 2 znaka.")
  .max(50, "Ime može imati najviše 50 znakova.");

// Broj sobe: slova, cifre, razmak, crta ili kosa crta (npr. "214", "A-12", "12/3").
export const roomNumberSchema = z
  .string()
  .trim()
  .min(1, "Unesi broj sobe.")
  .max(10, "Broj sobe može imati najviše 10 znakova.")
  .regex(/^[\p{L}\p{N} /-]+$/u, "Broj sobe sme da sadrži slova, cifre, razmak, - i /.");

export const ratingValueSchema = z
  .number()
  .int("Ocena mora biti ceo broj.")
  .min(1, "Najmanja ocena je 1.")
  .max(5, "Najveća ocena je 5.");

export const commentSchema = z
  .string()
  .trim()
  .max(500, "Komentar može imati najviše 500 znakova.");

export const reportReasonSchema = z
  .string()
  .trim()
  .min(3, "Razlog mora imati bar 3 znaka.")
  .max(300, "Razlog može imati najviše 300 znakova.");

// Profil (korak 1.1). Prazno polje u formi znači "nije uneto" (null u bazi).
const emptyToNull = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? null : v;

export const profileSchema = z.object({
  display_name: displayNameSchema,
  fakultet: z.preprocess(
    emptyToNull,
    z.string().trim().max(100, "Fakultet može imati najviše 100 znakova.").nullable()
  ),
  dorm_id: z.preprocess(
    emptyToNull,
    z.coerce.number().int().positive("Izaberi dom sa liste.").nullable()
  ),
  room_number: z.preprocess(emptyToNull, roomNumberSchema.nullable()),
  bio: z.preprocess(
    emptyToNull,
    z.string().trim().max(300, "Opis može imati najviše 300 znakova.").nullable()
  ),
  // Rang lista (korak 2.4): checkbox šalje "on" kad je čekiran, ništa kad nije.
  show_in_leaderboard: z.preprocess((v) => v === "on", z.boolean()),
});

// Pretraga studenata (korak 1.2). Nevažeći parametri se tretiraju kao prazna pretraga.
export const searchSchema = z.object({
  q: z.preprocess(emptyToNull, z.string().trim().max(50).nullable()),
  dorm: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()),
  room: z.preprocess(emptyToNull, z.string().trim().max(10).nullable()),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
});

export const uuidSchema = z.string().uuid();

// Brisanje naloga (korak 1.9): korisnik mora da otkuca tačno "OBRIŠI".
export const deleteAccountSchema = z.object({
  potvrda: z.literal("OBRIŠI", { message: "Otkucaj tačno OBRIŠI." }),
});

// Moderacija prijava (korak 1.10).
export const moderateReportSchema = z.object({
  report_id: z.coerce.number().int().positive(),
  rating_id: z.coerce.number().int().positive(),
  action: z.enum(["remove", "dismiss"]),
});

// Prijava komentara (korak 1.6). Granice odgovaraju CHECK pravilu u bazi.
export const reportRatingSchema = z.object({
  rating_id: z.coerce.number().int().positive(),
  razlog: z
    .string()
    .trim()
    .min(3, "Razlog mora imati bar 3 znaka.")
    .max(300, "Razlog može imati najviše 300 znakova."),
});

// Ocena cimera (korak 1.4). Forma šalje score_<kategorija> kao tekst, zato coerce.
export const submitRatingSchema = z.object({
  ratee_id: z.string().uuid(),
  scores: z.object({
    cistoca: z.coerce.number().pipe(ratingValueSchema),
    higijena: z.coerce.number().pipe(ratingValueSchema),
    komunikacija: z.coerce.number().pipe(ratingValueSchema),
    tisina: z.coerce.number().pipe(ratingValueSchema),
    postovanje: z.coerce.number().pipe(ratingValueSchema),
    gosti: z.coerce.number().pipe(ratingValueSchema),
  }),
  comment: z.preprocess(emptyToNull, commentSchema.nullable()),
  // Samo tačno "false" znači javno; sve ostalo (i izostanak) je anonimno.
  is_anonymous: z.preprocess((v) => v !== "false", z.boolean()),
});

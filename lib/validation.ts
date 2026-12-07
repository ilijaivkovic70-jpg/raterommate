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

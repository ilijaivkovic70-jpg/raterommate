"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { captchaTokenSchema, codeSchema, emailSchema } from "@/lib/validation";

export type LoginState = {
  step: "email" | "code";
  email: string;
  error?: string;
};

const TEN_MINUTES = 10 * 60 * 1000;
const TOO_MANY = "Previše pokušaja. Sačekaj nekoliko minuta pa pokušaj ponovo.";

// IP adresu postavlja Vercel (x-forwarded-for), korisnik je ne može da podmetne.
async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

// Korak 1: korisnik unese mejl, Supabase mu šalje 6-cifreni kod.
export async function sendCode(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { step: "email", email: "", error: parsed.error.issues[0].message };
  }

  const captcha = captchaTokenSchema.safeParse(formData.get("captchaToken"));
  if (!captcha.success) {
    return {
      step: "email",
      email: parsed.data,
      error: captcha.error.issues[0].message,
    };
  }

  const ip = await clientIp();
  if (
    !rateLimit(`send-ip:${ip}`, 10, TEN_MINUTES).ok ||
    !rateLimit(`send-email:${parsed.data}`, 3, TEN_MINUTES).ok
  ) {
    return { step: "email", email: parsed.data, error: TOO_MANY };
  }

  // Supabase sam proverava Turnstile token (Authentication → Attack Protection).
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: true, captchaToken: captcha.data },
  });

  if (error) {
    return {
      step: "email",
      email: parsed.data,
      error: "Slanje koda nije uspelo. Pokušaj ponovo za koji minut.",
    };
  }
  return { step: "code", email: parsed.data };
}

// Korak 2: korisnik unese kod, dobija sesiju.
export async function verifyCode(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = emailSchema.safeParse(formData.get("email"));
  const code = codeSchema.safeParse(formData.get("code"));
  if (!email.success) {
    return { step: "email", email: "", error: "Počni ispočetka." };
  }
  if (!code.success) {
    return {
      step: "code",
      email: email.data,
      error: code.error.issues[0].message,
    };
  }

  // Kod ima samo milion mogućnosti, zato ograničavamo pogađanje.
  const ip = await clientIp();
  if (
    !rateLimit(`verify-ip:${ip}`, 10, TEN_MINUTES).ok ||
    !rateLimit(`verify-email:${email.data}`, 5, TEN_MINUTES).ok
  ) {
    return { step: "code", email: email.data, error: TOO_MANY };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: email.data,
    token: code.data,
    type: "email",
  });

  if (error) {
    return {
      step: "code",
      email: email.data,
      error: "Kod nije tačan ili je istekao.",
    };
  }
  redirect("/home");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

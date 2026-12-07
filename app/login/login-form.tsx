"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Turnstile } from "@/components/turnstile";
import { sendCode, verifyCode, type LoginState } from "./actions";

const initial: LoginState = { step: "email", email: "" };

export function LoginForm() {
  const [emailState, emailAction, emailPending] = useActionState(
    sendCode,
    initial
  );
  const [codeState, codeAction, codePending] = useActionState(
    verifyCode,
    emailState
  );

  // Dok kod nije poslat prikazujemo unos mejla; posle toga unos koda.
  const onCode = emailState.step === "code";
  const error = onCode ? codeState.error : emailState.error;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Prijava</CardTitle>
        <CardDescription>
          {onCode
            ? "Poslali smo ti kod od 6 cifara na mejl. Unesi ga ovde."
            : "Unesi mejl i poslaćemo ti kod za prijavu. Lozinka ne treba."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {onCode ? (
          <form action={codeAction} className="flex flex-col gap-3">
            <input type="hidden" name="email" value={emailState.email} />
            <label htmlFor="code" className="text-sm font-medium">
              Kod iz mejla
            </label>
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="\d{6}"
              required
              aria-invalid={!!error}
            />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={codePending}>
              {codePending ? "Proveravam..." : "Prijavi me"}
            </Button>
          </form>
        ) : (
          <form action={emailAction} className="flex flex-col gap-3">
            <label htmlFor="email" className="text-sm font-medium">
              Mejl adresa
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!error}
            />
            <Turnstile resetSignal={emailState} />
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={emailPending}>
              {emailPending ? "Šaljem..." : "Pošalji kod"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

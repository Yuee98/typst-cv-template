"use client";

import { LogIn, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { GithubIcon } from "@/components/ui/github-icon";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { Link } from "@/i18n/navigation";

export type AuthModalMode = "signIn" | "signUp";

export function AuthModal({
  open,
  mode,
  email,
  password,
  error,
  successMessage,
  termsAccepted,
  onEmailChange,
  onPasswordChange,
  onTermsAcceptedChange,
  onSignIn,
  onSignUp,
  onGithubSignIn,
  onClose,
}: {
  open: boolean;
  mode: AuthModalMode;
  email: string;
  password: string;
  error: string | null;
  successMessage: string | null;
  termsAccepted: boolean;
  onEmailChange: (email: string) => void;
  onPasswordChange: (password: string) => void;
  onTermsAcceptedChange: (accepted: boolean) => void;
  onSignIn: () => void;
  onSignUp: () => void;
  onGithubSignIn: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("AuthModal");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "signIn") {
      onSignIn();
    } else {
      onSignUp();
    }
  }

  return (
    <ModalDialog
      open={open}
      title={mode === "signIn" ? t("title.signIn") : t("title.signUp")}
      closeLabel={t("close")}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form="auth-form">
            {mode === "signIn" ? <LogIn /> : <UserPlus />}
            {mode === "signIn" ? t("submit.signIn") : t("submit.signUp")}
          </Button>
        </>
      }
    >
      <form id="auth-form" onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-sm text-danger-foreground">
            {error}
          </div>
        )}
        {successMessage && (
          <div className="rounded-md border border-success-border bg-success-soft px-3 py-2 text-sm text-success-foreground">
            {successMessage}
          </div>
        )}
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          placeholder={t("placeholder.email")}
        />
        <Input
          id="current-password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          placeholder={t("placeholder.password")}
        />
        {mode === "signUp" && (
          <label className="flex cursor-pointer items-start gap-2 rounded-md border border-border bg-surface-hover/70 px-3 py-2 text-sm leading-5 text-foreground-muted">
            <input
              type="checkbox"
              className="mt-1 size-4 cursor-pointer rounded border-border-strong accent-accent"
              checked={termsAccepted}
              onChange={(event) => onTermsAcceptedChange(event.target.checked)}
            />
            <span>
              {t("terms.agreeTo")}{" "}
              <Link className="font-medium text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-foreground hover:opacity-80" href="/terms" target="_blank" rel="noreferrer">
                {t("terms.termsOfUse")}
              </Link>{" "}
              {t("terms.andAcknowledge")}{" "}
              <Link className="font-medium text-foreground underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-foreground hover:opacity-80" href="/privacy" target="_blank" rel="noreferrer">
                {t("terms.privacyPolicy")}
              </Link>
              .
            </span>
          </label>
        )}
        <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-foreground-subtle">
          <div className="h-px flex-1 bg-border" />
          <span>{t("divider")}</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <Button type="button" variant="secondary" className="w-full" onClick={onGithubSignIn}>
          <GithubIcon className="!size-4" />
          {t("continueWithGithub")}
        </Button>
      </form>
    </ModalDialog>
  );
}

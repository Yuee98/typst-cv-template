"use client";

import {
  Cloud,
  LogIn,
  LogOut,
  UserPlus,
  UserRound,
  UserRoundCheck,
} from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type CloudStatus = "idle" | "loading" | "ready" | "error";
export type TermsStatus = "unknown" | "accepted" | "required";

export function AccountMenu({
  session,
  cloudStatus,
  termsStatus,
  supabaseConfigured,
  onOpenAuthModal,
  onSyncCloud,
  onSignOut,
}: {
  session: Session | null;
  cloudStatus: CloudStatus;
  termsStatus: TermsStatus;
  supabaseConfigured: boolean;
  onOpenAuthModal: (mode: "signIn" | "signUp") => void;
  onSyncCloud: () => void;
  onSignOut: () => void;
}) {
  const t = useTranslations("CvToolbar");
  const cloudLabel =
    termsStatus === "required"
      ? t("termsRequired")
      : cloudStatus === "loading"
        ? t("syncing")
        : cloudStatus === "error"
          ? t("cloudIssue")
          : t("cloudReady");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="relative"
          title={session ? t("signedInAccount") : t("account")}
          aria-label={session ? t("signedInAccount") : t("account")}
        >
          {session ? <UserRoundCheck /> : <UserRound />}
          {session && (cloudStatus === "error" || termsStatus === "required") && (
            <span
              aria-hidden="true"
              className={
                cloudStatus === "error"
                  ? "absolute -right-0.5 -top-0.5 size-2 rounded-full bg-danger ring-2 ring-surface"
                  : "absolute -right-0.5 -top-0.5 size-2 rounded-full bg-warning ring-2 ring-surface"
              }
            />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52 max-w-72">
        {session ? (
          <>
            <DropdownMenuLabel className="px-2 py-1.5">
              <div className="truncate text-sm font-medium text-foreground">{session.user.email}</div>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-normal text-foreground-muted">
                <Cloud className="size-3.5" />
                {cloudLabel}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem icon={<Cloud className="size-4" />} onSelect={onSyncCloud}>
              {t("syncCloud")}
            </DropdownMenuItem>
            <DropdownMenuItem icon={<LogOut className="size-4" />} onSelect={onSignOut}>
              {t("logOut")}
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuLabel className="px-2 py-1.5">
              <span className="text-xs font-normal text-foreground-muted">
                {supabaseConfigured ? t("cloudSignedOut") : t("cloudNotConfigured")}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              icon={<LogIn className="size-4" />}
              disabled={!supabaseConfigured}
              onSelect={() => onOpenAuthModal("signIn")}
            >
              {t("logIn")}
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<UserPlus className="size-4" />}
              disabled={!supabaseConfigured}
              onSelect={() => onOpenAuthModal("signUp")}
            >
              {t("signUp")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

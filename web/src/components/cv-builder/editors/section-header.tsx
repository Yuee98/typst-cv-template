"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { CvData } from "@/lib/cv/schema";
import { cn } from "@/lib/utils";

import { fieldPath } from "./shared";

export function SectionHeader({ name, actions }: { name: string; actions?: ReactNode }) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors");
  const basePath = `sectionTitles.${name}` as const;

  return (
    <div
      className={cn(
        "grid gap-3 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-2 max-sm:[&>:first-child]:basis-full sm:items-end",
        actions
          ? "sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
          : "sm:grid-cols-[minmax(0,1fr)_auto_auto]",
      )}
    >
      <Field label={t("Shared.sectionTitle")}>
        <Input {...register(fieldPath(`${basePath}.title`))} />
      </Field>
      <label className="flex h-9 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-md border border-border/80 bg-surface-hover/50 px-2.5 text-sm text-foreground-muted transition-colors hover:border-border-strong hover:text-foreground dark:border-white/[0.08] dark:bg-[#09090c]/85 dark:hover:border-white/[0.15]">
        <input
          type="checkbox"
          {...register(fieldPath(`${basePath}.isDisplay`))}
          className="size-3.5 cursor-pointer accent-accent"
        />
        {t("Shared.show")}
      </label>
      <label className="flex h-9 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-md border border-border/80 bg-surface-hover/50 px-2.5 text-sm text-foreground-muted transition-colors hover:border-border-strong hover:text-foreground dark:border-white/[0.08] dark:bg-[#09090c]/85 dark:hover:border-white/[0.15]">
        <input
          type="checkbox"
          {...register(fieldPath(`${basePath}.pageBreakBefore`))}
          className="size-3.5 cursor-pointer accent-accent"
        />
        {t("Shared.startOnNewPage")}
      </label>
      {actions && <div className="flex h-9 items-center gap-1 max-sm:ml-auto">{actions}</div>}
    </div>
  );
}

export function SelfNameField() {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors");

  return (
    <div className="sm:max-w-1/2">
      <Field label={t("Publications.selfNameLabel")}>
        <Input
          placeholder={t("Publications.selfNamePlaceholder")}
          {...register(fieldPath("header.selfName"))}
        />
      </Field>
    </div>
  );
}

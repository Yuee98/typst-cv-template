"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { CvData } from "@/lib/cv/schema";
import { isAiPolishUiEnabled } from "@/lib/polish/feature-flags";

import { fieldPath } from "./shared";

const checkboxLabelClassName =
  "flex h-7 cursor-pointer select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-surface-hover/50 px-2 text-xs text-foreground-muted transition-colors hover:border-border-strong hover:text-foreground dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/[0.15]";

export function SectionHeader({ name, actions }: { name: string; actions?: ReactNode }) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors");
  const basePath = `sectionTitles.${name}` as const;
  const polishUiEnabled = isAiPolishUiEnabled();

  return (
    <div className="@container">
      <div className="grid items-end gap-x-3 gap-y-2 @min-[25rem]:grid-cols-[minmax(0,1fr)_auto]">
        <Field label={t("Shared.sectionTitle")}>
          <Input {...register(fieldPath(`${basePath}.title`))} />
        </Field>
        <div className="flex min-h-8 flex-wrap items-center gap-1.5 @min-[25rem]:min-h-9 @min-[25rem]:gap-2">
          <label className={checkboxLabelClassName}>
            <input
              type="checkbox"
              {...register(fieldPath(`${basePath}.isDisplay`))}
              className="size-3.5 cursor-pointer accent-accent"
            />
            {t("Shared.show")}
          </label>
          <label className={checkboxLabelClassName}>
            <input
              type="checkbox"
              {...register(fieldPath(`${basePath}.pageBreakBefore`))}
              className="size-3.5 cursor-pointer accent-accent"
            />
            {t("Shared.startOnNewPage")}
          </label>
          {/* Keep the header aligned across sections with and without a polish action. */}
          {polishUiEnabled && <div className="ms-auto size-8 shrink-0">{actions}</div>}
        </div>
      </div>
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

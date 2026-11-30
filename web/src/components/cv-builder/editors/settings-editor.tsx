"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";

import { useLocalFonts, loadLocalFontData } from "@/lib/typst/font-access";
import { addFontFromData } from "@/lib/typst/render";
import type { CvData } from "@/lib/cv/schema";

const CUSTOM_FONT_SENTINEL = "__custom__";

export function FontSettingsEditor() {
  const t = useTranslations("Editors.Settings");
  const { setValue, watch } = useFormContext<CvData>();
  const bodyFont = watch("bodyFont");
  const { supported: fontApiSupported, fonts: localFonts } = useLocalFonts();

  const isCustom = fontApiSupported && (bodyFont === CUSTOM_FONT_SENTINEL || !!bodyFont);

  const selectedFamilies = new Set(
    bodyFont && bodyFont !== CUSTOM_FONT_SENTINEL
      ? bodyFont.split(",").map((f) => f.trim()).filter(Boolean)
      : [],
  );

  const handleModeChange = (custom: boolean) => {
    setValue("bodyFont", custom ? CUSTOM_FONT_SENTINEL : undefined, { shouldDirty: true });
  };

  const handleFontToggle = (family: string, checked: boolean) => {
    const next = new Set(selectedFamilies);
    if (checked) {
      next.add(family);
    } else {
      next.delete(family);
    }

    const fontValue = next.size === 0 ? CUSTOM_FONT_SENTINEL : [...next].join(", ");
    setValue("bodyFont", fontValue, { shouldDirty: true });

    if (next.size > 0) {
      void loadLocalFontData([...next]).then((dataArray) => {
        for (const data of dataArray) void addFontFromData(data);
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="text-xs font-medium text-foreground-muted">{t("font")}</div>
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm transition-colors hover:border-border-strong dark:bg-white/[0.02]">
            <input
              type="radio"
              name="bodyFontMode"
              checked={!isCustom}
              onChange={() => handleModeChange(false)}
              className="cursor-pointer accent-accent"
            />
            Liberation Serif + Noto Serif CJK SC
          </label>
          {fontApiSupported && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm transition-colors hover:border-border-strong dark:bg-white/[0.02]">
              <input
                type="radio"
                name="bodyFontMode"
                checked={isCustom}
                onChange={() => handleModeChange(true)}
                className="cursor-pointer accent-accent"
              />
              {t("customFont")}
            </label>
          )}
        </div>
      </div>

      {isCustom && (
        <div className="space-y-3 pl-6">
          {fontApiSupported && localFonts.length > 0 ? (
            <>
              <p className="text-xs text-foreground-subtle">
                {t("customHint")}
              </p>
              <div className="max-h-48 space-y-1 overflow-auto rounded-md border border-border p-2">
                {localFonts.map((f) => (
                  <label key={f.family} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedFamilies.has(f.family)}
                      onChange={(e) => handleFontToggle(f.family, e.target.checked)}
                      className="accent-accent"
                    />
                    {f.family}
                  </label>
                ))}
              </div>
              {selectedFamilies.size > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {[...selectedFamilies].map((family) => (
                    <span
                      key={family}
                      className="inline-flex items-center gap-1 rounded-full bg-surface-active px-2.5 py-0.5 text-xs text-foreground-muted"
                    >
                      {family}
                      <button
                        type="button"
                        onClick={() => handleFontToggle(family, false)}
                        className="text-foreground-subtle hover:text-foreground"
                        aria-label={t("removeFont", { family })}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-foreground-subtle">
              {t("apiNotAvailable")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

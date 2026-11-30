"use client";

import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "next-intl";

import { isAiPolishUiEnabled } from "@/lib/polish/feature-flags";
import { cn } from "@/lib/utils";

export function Toolbar({ children, className, ...props }: ComponentProps<"header">) {
  return (
    <header className={cn("flex flex-wrap items-center justify-between gap-3 rounded-b-xl border border-t-0 border-border glass-panel px-4 py-3 shadow-sm print:hidden", className)} {...props}>
      {children}
    </header>
  );
}

export function ToolbarGroup({ children }: { children: ReactNode }) {
  return <div className="toolbar-actions flex flex-wrap items-center gap-2">{children}</div>;
}

export function ToolbarSeparator() {
  return <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:block" />;
}

export function ToolbarTitle() {
  const t = useTranslations("ToolbarTitle");
  const aiPolishEnabled = isAiPolishUiEnabled();

  return (
    <div className="toolbar-brand flex min-w-0 items-center gap-2.5">
      {/* The SVG is tiny and already served directly as the app icon. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icon.svg"
        alt=""
        aria-hidden="true"
        className="size-8 shrink-0 rounded-lg shadow-xs ring-1 ring-border dark:ring-white/15 sm:size-9"
      />
      <div className="min-w-0">
        <h1 className="text-base font-semibold text-foreground">
          {t(aiPolishEnabled ? "aiTitle" : "title")}
        </h1>
        <p className="text-xs text-foreground-muted">
          {t(aiPolishEnabled ? "aiSubtitle" : "subtitle")}
        </p>
      </div>
    </div>
  );
}

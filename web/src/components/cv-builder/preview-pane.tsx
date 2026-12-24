"use client";

import type { ReactNode } from "react";
import { useMemo } from "react";
import { AlertTriangle, CheckCircle2, Clock, Loader2, Maximize2, Minimize2, X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import type { LoadStage } from "@/lib/typst/render";
import { splitTypstSvg } from "@/lib/typst/typst-svg-utils";

export type PreviewStatus = LoadStage;

function StatusBadge({ status, label, percent }: { status: PreviewStatus; label: string; percent: number | null }) {
  const isActive = status === "loading-assets" || status === "compiling";
  const Icon = isActive
    ? Loader2
    : status === "error"
      ? AlertTriangle
      : status === "ready"
        ? CheckCircle2
        : Clock;
  const accessibleLabel = percent == null ? label : `${label} (${percent}%)`;

  return (
    <span
      role="status"
      aria-label={accessibleLabel}
      title={accessibleLabel}
      className={cn(
        "preview-status inline-flex h-6 min-w-0 max-w-full shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium",
        status === "error" && "border-danger-border bg-danger-soft text-danger-foreground",
        status === "ready" && "border-success-border/80 bg-success-soft/80 text-success-foreground",
        isActive && "border-border-strong bg-surface-hover text-foreground",
        status === "idle" && "border-border bg-surface-hover text-foreground-muted",
      )}
    >
      <Icon aria-hidden className={cn("size-3.5 shrink-0", isActive && "animate-spin")} />
      <span aria-hidden className="min-w-0 truncate">{label}</span>
      {percent != null && (
        <>
          <span aria-hidden className="h-1.5 w-11 overflow-hidden rounded-full bg-border-strong/60">
            <span
              className="block h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </span>
          <span aria-hidden className="shrink-0 tabular-nums">{percent}%</span>
        </>
      )}
    </span>
  );
}

const PAGE_CLASS =
  "typst-page-shell bg-white shadow-[0_2px_8px_rgba(9,9,11,0.06),0_12px_32px_-8px_rgba(9,9,11,0.12)] ring-1 ring-black/[0.06] dark:brightness-[0.89] dark:shadow-[0_4px_16px_rgba(0,0,0,0.5),0_20px_48px_-12px_rgba(0,0,0,0.8)] dark:ring-white/10";

export function TypstPrintPages({ svg }: { svg: string | null }) {
  const pages = useMemo(() => splitTypstSvg(svg ?? ""), [svg]);
  if (pages.length === 0) return null;
  return (
    <>
      {pages.map((page, index) => (
        <div
          key={index}
          className={PAGE_CLASS}
          dangerouslySetInnerHTML={{ __html: page }}
        />
      ))}
    </>
  );
}

export function PreviewPane({
  svg,
  status,
  percent,
  error,
  actions,
  layout,
  inDrawer = false,
  onClose,
}: {
  svg: string | null;
  status: PreviewStatus;
  percent: number | null;
  error: string | null;
  actions?: ReactNode;
  layout?: { expanded: boolean; onToggle: () => void };
  inDrawer?: boolean;
  onClose?: () => void;
}) {
  const t = useTranslations("PreviewPane");
  const toggleLabel = t(layout?.expanded ? "restoreLayout" : "expandPreview");
  const statusLabels: Record<LoadStage, string> = {
    idle: t("status.waiting"),
    "loading-assets": t("status.loadingAssets"),
    compiling: t("status.compiling"),
    ready: t("status.ready"),
    error: t("status.error"),
  };
  const pages = useMemo(() => splitTypstSvg(svg ?? ""), [svg]);

  return (
    <Panel
      title={t("title")}
      actions={
        <div className="preview-actions flex min-w-0 flex-wrap items-center justify-end gap-2">
          <StatusBadge status={status} label={statusLabels[status]} percent={percent} />
          {actions}
          {layout && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("preview-layout-toggle", inDrawer ? "inline-flex" : "hidden")}
              aria-label={toggleLabel}
              title={toggleLabel}
              onClick={layout.onToggle}
            >
              {layout.expanded ? <Minimize2 /> : <Maximize2 />}
            </Button>
          )}
          {inDrawer && onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("closePreview")}
              title={t("closePreview")}
              onClick={onClose}
            >
              <X />
            </Button>
          )}
        </div>
      }
      className={cn(
        "preview-pane flex h-full flex-col overflow-hidden",
        inDrawer && "rounded-none border-0 shadow-none",
      )}
    >
      {error && (
        <div className="preview-error border-b border-danger-border bg-danger-soft px-4 py-3 text-sm leading-6 text-danger-foreground print:hidden">
          {error}
        </div>
      )}
      <div className="preview-scroll preview-canvas min-h-0 flex-1 overflow-auto p-5 sm:p-6">
        <div className="mx-auto flex w-full max-w-[210mm] flex-col gap-5">
          {pages.length > 0 ? (
            pages.map((page, index) => (
              <div
                key={index}
                className={PAGE_CLASS}
                role="group"
                aria-label={t("pagePosition", { page: index + 1, total: pages.length })}
                dangerouslySetInnerHTML={{ __html: page }}
              />
            ))
          ) : (
            <div className={cn(PAGE_CLASS, "flex aspect-[210/297] w-full items-center justify-center text-sm text-zinc-500")}>
              {t("emptyHint")}
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

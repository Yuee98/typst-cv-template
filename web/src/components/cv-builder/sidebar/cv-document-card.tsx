"use client";

import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import { CloudUpload, Copy, LockKeyhole, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { CvDocumentSummary } from "@/lib/cv/storage";
import type { Locale } from "@/i18n/routing";

import { CompactStorageMark, StorageBadge } from "./storage-indicator";

export function CvDocumentCard({
  document,
  selected,
  collapsed,
  cloudActionsEnabled,
  onSelect,
  activatorRef,
  dragAttributes,
  dragListeners,
  onRename,
  onDuplicate,
  onMoveToCloud,
  onEnableEncryption,
  onDelete,
}: {
  document: CvDocumentSummary;
  selected: boolean;
  collapsed: boolean;
  cloudActionsEnabled: boolean;
  onSelect: () => void;
  activatorRef: (node: HTMLButtonElement | null) => void;
  dragAttributes: DraggableAttributes;
  dragListeners: DraggableSyntheticListeners;
  onRename: () => void;
  onDuplicate: () => void;
  onMoveToCloud: () => void;
  onEnableEncryption: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations("CvDocumentCard");
  const tStorage = useTranslations("StorageIndicator");
  const locale = useLocale() as Locale;

  if (collapsed) {
    return (
      <button
        type="button"
        ref={activatorRef}
        data-cv-card-select={document.id}
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        title={`${document.title} (${tStorage(document.storageKind)})`}
        {...dragAttributes}
        {...(dragListeners ?? {})}
        className={cn(
          "relative flex size-9 cursor-pointer items-center justify-center rounded-lg border text-foreground-muted transition-colors hover:bg-surface-hover",
          selected
            ? "border-accent-border bg-accent-soft text-accent-soft-foreground shadow-2xs ring-1 ring-accent/15 dark:ring-white/15"
            : "border-border bg-surface dark:border-white/[0.08] dark:bg-white/[0.03]",
        )}
      >
        <span className="text-sm font-semibold">{document.title.trim().charAt(0).toUpperCase() || t("fallbackInitial")}</span>
        <CompactStorageMark storageKind={document.storageKind} />
      </button>
    );
  }

  return (
    <div
      onClick={onSelect}
      className={cn(
        "group relative cursor-pointer rounded-lg border transition-all duration-150",
        selected
          ? "border-border-strong bg-surface-hover/90 shadow-2xs before:absolute before:inset-y-2.5 before:left-1 before:w-0.5 before:rounded-full before:bg-accent dark:border-white/[0.13] dark:bg-white/[0.065] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
          : "border-border/80 bg-surface hover:border-border-strong hover:bg-surface-hover/50 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.11] dark:hover:bg-white/[0.045]",
      )}
    >
      <button
        type="button"
        ref={activatorRef}
        data-cv-card-select={document.id}
        aria-current={selected ? "true" : undefined}
        {...dragAttributes}
        {...(dragListeners ?? {})}
        className="block w-full cursor-pointer rounded-lg bg-transparent py-2.5 pl-3.5 pr-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="block truncate pr-7 text-sm font-medium text-foreground">{document.title}</span>
        <span className="mt-2 flex items-center justify-between gap-2">
          <span className="truncate text-xs text-foreground-muted">
            {new Intl.DateTimeFormat(locale, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(document.updatedAt))}
          </span>
          <StorageBadge storageKind={document.storageKind} />
        </span>
      </button>

      <div className="absolute right-1.5 top-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-foreground-subtle opacity-80 transition-opacity hover:text-foreground group-hover:opacity-100 data-[state=open]:opacity-100"
              aria-label={t("moreActions")}
              title={t("moreActions")}
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
            <DropdownMenuItem icon={<Pencil className="size-4" />} onSelect={onRename}>
              {t("rename")}
            </DropdownMenuItem>
            <DropdownMenuItem icon={<Copy className="size-4" />} onSelect={onDuplicate}>
              {t("duplicate")}
            </DropdownMenuItem>
            {document.storageKind === "local" && cloudActionsEnabled && (
              <DropdownMenuItem icon={<CloudUpload className="size-4" />} onSelect={onMoveToCloud}>
                {t("moveToCloud")}
              </DropdownMenuItem>
            )}
            {document.storageKind !== "encrypted" && cloudActionsEnabled && (
              <DropdownMenuItem icon={<LockKeyhole className="size-4" />} onSelect={onEnableEncryption}>
                {t("enableEncryption")}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              icon={<Trash2 className="size-4" />}
              className="text-danger-foreground focus:bg-danger-soft focus:text-danger-foreground"
              onSelect={onDelete}
            >
              {t("delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

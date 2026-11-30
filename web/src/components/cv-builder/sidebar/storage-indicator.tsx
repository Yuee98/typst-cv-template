"use client";

import { Cloud, HardDrive, LockKeyhole } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import type { CvStorageKind } from "@/lib/cv/storage";

function StorageIcon({ storageKind, className = "size-3" }: { storageKind: CvStorageKind; className?: string }) {
  if (storageKind === "encrypted") {
    return <LockKeyhole className={className} />;
  }

  if (storageKind === "cloud") {
    return <Cloud className={className} />;
  }

  return <HardDrive className={className} />;
}

export function storageLabel(storageKind: CvStorageKind) {
  if (storageKind === "encrypted") return "Encrypted";
  if (storageKind === "cloud") return "Cloud";
  return "Local";
}

export function StorageBadge({ storageKind }: { storageKind: CvStorageKind }) {
  const t = useTranslations("StorageIndicator");

  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-full border px-2 text-[11px] font-medium",
        storageKind === "encrypted" && "border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400",
        storageKind === "cloud" && "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
        storageKind === "local" && "border-border bg-surface-hover text-foreground-muted",
      )}
    >
      <StorageIcon storageKind={storageKind} className="size-3" />
      {t(storageKind)}
    </span>
  );
}

export function CompactStorageMark({ storageKind }: { storageKind: CvStorageKind }) {
  return (
    <span
      className={cn(
        "absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full border bg-surface",
        storageKind === "encrypted" && "border-violet-500/30 text-violet-600 dark:text-violet-400",
        storageKind === "cloud" && "border-sky-500/30 text-sky-600 dark:text-sky-400",
        storageKind === "local" && "border-border text-foreground-muted",
      )}
    >
      <StorageIcon storageKind={storageKind} className="size-2.5" />
    </span>
  );
}

"use client";

import {
  ChevronDown,
  Download,
  FileArchive,
  FileCode2,
  FileJson,
  Loader2,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CvExportFormat } from "@/lib/cv/export-utils";

export function ExportMenu({
  disabled,
  exportingFormat,
  onDownloadPdf,
  onExportTypstPackage,
  onExportTypstSource,
  onExportJson,
}: {
  disabled: boolean;
  exportingFormat: CvExportFormat | null;
  onDownloadPdf: () => void;
  onExportTypstPackage: () => void;
  onExportTypstSource: () => void;
  onExportJson: () => void;
}) {
  const t = useTranslations("ExportMenu");
  const busy = exportingFormat != null;
  const label = exportingFormat === "pdf" ? t("generatingPdf") : busy ? t("exporting") : t("downloadPdf");

  return (
    <div className="isolate inline-flex shrink-0 items-stretch" role="group" aria-label={t("export")}>
      <Button
        type="button"
        size="sm"
        className="rounded-e-none focus-visible:z-10"
        disabled={disabled || busy}
        onClick={onDownloadPdf}
      >
        {busy ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <Download />}
        <span aria-live="polite">{label}</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            size="sm"
            className="w-8 rounded-s-none border-s-accent-foreground/25 px-0 focus-visible:z-10"
            disabled={disabled || busy}
            aria-label={t("moreFormats")}
            title={t("moreFormats")}
          >
            <ChevronDown className="!size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem icon={<FileArchive className="size-4" />} disabled={busy} onSelect={onExportTypstPackage}>
            {t("typstPackage")}
          </DropdownMenuItem>
          <DropdownMenuItem icon={<FileCode2 className="size-4" />} disabled={busy} onSelect={onExportTypstSource}>
            {t("typstSource")}
          </DropdownMenuItem>
          <DropdownMenuItem icon={<FileJson className="size-4" />} disabled={busy} onSelect={onExportJson}>
            {t("dataJson")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

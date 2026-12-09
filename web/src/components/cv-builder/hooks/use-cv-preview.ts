import type { MutableRefObject } from "react";
import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslations } from "next-intl";

import { cloudDraftTick, type CvBaseline } from "@/lib/cv/baseline";
import { errorMessage } from "@/lib/cv/cv-utils";
import { cvSchema, type CvData } from "@/lib/cv/schema";
import type { CvDocumentSummary } from "@/lib/cv/storage";
import { buildTypstDocument } from "@/lib/cv/typst";
import { defaultLocale, type Locale } from "@/i18n/routing";
import { renderTypstSvg, type LoadStage } from "@/lib/typst/render";

export type CvPreviewStatus = LoadStage | "updating";

const UPDATE_INDICATOR_DELAY = 180;

export function useCvPreview({
  tImportExport,
  locale = defaultLocale,
  activeDocument,
  activeDocumentId,
  clearDraft,
  form,
  getDirtyBaseline,
  initializedRef,
  saveCurrentDocument,
  saveDraft,
  watchedData,
}: {
  tImportExport: ReturnType<typeof useTranslations<"ImportExport">>;
  locale?: Locale;
  activeDocument: CvDocumentSummary | null;
  activeDocumentId: string | null;
  clearDraft: (cvId: string) => void;
  form: UseFormReturn<CvData>;
  getDirtyBaseline: () => CvBaseline | null;
  initializedRef: MutableRefObject<boolean>;
  saveCurrentDocument: (options?: { silent?: boolean }) => Promise<boolean>;
  saveDraft: (cvId: string, data: CvData) => void;
  watchedData: unknown;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [status, setStatus] = useState<CvPreviewStatus>("idle");
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isResettingRef = useRef(false);
  const hasPreviewRef = useRef(false);
  const renderId = useRef(0);

  function reset() {
    renderId.current += 1;
    hasPreviewRef.current = false;
    setSvg(null);
    setStatus("idle");
    setPercent(null);
    setError(null);
  }

  function resetForFormLoad() {
    isResettingRef.current = true;
    reset();
  }

  useEffect(() => {
    if (!initializedRef.current || !activeDocumentId) {
      return;
    }

    let cancelled = false;
    let progressTimer: number | undefined;
    const timer = window.setTimeout(async () => {
      const nextRenderId = ++renderId.current;
      const ownsRender = () => !cancelled && renderId.current === nextRenderId;
      const isResetting = isResettingRef.current;
      if (isResetting) {
        isResettingRef.current = false;
      }

      const parsed = cvSchema.safeParse(form.getValues());
      if (!parsed.success) {
        setStatus("error");
        setPercent(null);
        setError(tImportExport("currentSchemaError"));
        return;
      }

      // Auto-save: only for local CVs (skip during reset)
      if (!isResetting) {
        if (activeDocument?.storageKind === "local") {
          const saved = await saveCurrentDocument({ silent: true });
          if (!ownsRender()) return;
          if (!saved) {
            setStatus(hasPreviewRef.current ? "ready" : "idle");
            setPercent(null);
            return;
          }
        } else if (activeDocument?.storageKind === "cloud") {
          // Cloud CVs: keep the localStorage draft as a safety net while the
          // form differs from the persisted baseline; a form back at the
          // baseline makes the draft redundant, so clear it instead.
          const { action } = cloudDraftTick(getDirtyBaseline(), activeDocumentId, parsed.data);
          if (action === "save-draft") {
            saveDraft(activeDocumentId, parsed.data);
          } else {
            clearDraft(activeDocumentId);
          }
        }
      }

      const hasPreview = hasPreviewRef.current;
      setPercent(null);
      setError(null);
      if (hasPreview) {
        setStatus((previous) => previous === "updating" ? previous : "ready");
        progressTimer = window.setTimeout(() => {
          if (ownsRender()) setStatus("updating");
        }, UPDATE_INDICATOR_DELAY);
      } else {
        setStatus("loading-assets");
      }

      try {
        const document = buildTypstDocument(parsed.data);
        const nextSvg = await renderTypstSvg(
          document,
          hasPreview ? undefined : (progress) => {
            if (ownsRender()) {
              setStatus(progress.stage);
              setPercent(progress.percent);
            }
          },
          locale,
        );
        if (ownsRender()) {
          hasPreviewRef.current = true;
          setSvg(nextSvg);
          setStatus("ready");
          setPercent(null);
        }
      } catch (renderError) {
        if (ownsRender()) {
          setStatus("error");
          setPercent(null);
          setError(errorMessage(renderError));
        }
      } finally {
        window.clearTimeout(progressTimer);
      }
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(progressTimer);
    };
    // saveCurrentDocument updates document summaries, so depending on it would retrigger saves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedData, form, activeDocumentId, activeDocument?.storageKind]);

  return {
    error,
    percent,
    reset,
    resetForFormLoad,
    setError,
    status,
    svg,
  };
}

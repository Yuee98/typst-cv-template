import { useLayoutEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useTranslations } from "next-intl";

import { stableSerializeCvData } from "@/lib/cv/baseline";
import { errorMessage } from "@/lib/cv/cv-utils";
import { captureEncryptionPasswordOwner } from "@/lib/cv/encryption-storage";
import { cvSchema, type CvData } from "@/lib/cv/schema";
import type { CvDocumentSummary } from "@/lib/cv/storage";
import type { CvStorageAdapters } from "@/lib/cv/storage-adapters";

export function useCvPersistence({
  userId,
  tPersistence,
  activeDocument,
  activeDocumentId,
  captureLoadedDocument,
  clearDraft,
  form,
  handleStorageDeferredError,
  loadDataIntoForm,
  onPersisted,
  onError,
  storageAdapters,
  upsertDocumentSummary,
}: {
  userId: string | null;
  tPersistence: ReturnType<typeof useTranslations<"CvPersistence">>;
  activeDocument: CvDocumentSummary | null;
  activeDocumentId: string | null;
  captureLoadedDocument: () => (() => boolean) | null;
  clearDraft: (cvId: string) => void;
  form: UseFormReturn<CvData>;
  handleStorageDeferredError: (error: unknown, mode: "unlock" | "duplicate") => boolean;
  loadDataIntoForm: (id: string, data: CvData, options?: { cloudRevision?: string }) => boolean;
  onPersisted: (id: string, data: CvData) => void;
  onError: (message: string) => void;
  storageAdapters: CvStorageAdapters;
  upsertDocumentSummary: (summary: CvDocumentSummary) => void;
}) {
  const [actor, setActor] = useState({ userId });
  if (actor.userId !== userId) setActor({ userId });
  const ownerRef = useRef(actor);
  useLayoutEffect(() => { ownerRef.current = actor; }, [actor]);
  const [saveState, setSaveState] = useState<{ actor: typeof actor; documentId: string; pending: boolean; failedData?: string } | null>(null);
  const saveRun = useRef<{ actor: typeof actor } | null>(null);
  const discardRun = useRef<{ actor: typeof actor; documentId: string } | null>(null);
  const actorSaveState = saveState?.actor === actor ? saveState : null;
  const currentSaveState = actorSaveState?.documentId === activeDocumentId ? actorSaveState : null;
  function actorGuard() {
    return () => ownerRef.current === actor;
  }

  async function saveCurrentDocument({ silent = false }: { silent?: boolean } = {}) {
    const ownsActor = actorGuard();
    if (!ownsActor()) return false;
    if (!activeDocumentId || !activeDocument) {
      return false;
    }

    if (saveRun.current?.actor === actor ||
        (discardRun.current?.actor === actor && discardRun.current.documentId === activeDocumentId)) {
      return false;
    }

    const parsed = cvSchema.safeParse(form.getValues());
    if (!parsed.success) {
      onError(tPersistence("schemaError"));
      return false;
    }

    void silent;

    const run = { actor };
    saveRun.current = run;
    setSaveState({ actor, documentId: activeDocumentId, pending: true });
    let succeeded = false;
    try {
      const updated = await storageAdapters[activeDocument.storageKind].save(activeDocument, parsed.data);
      if (!ownsActor()) return false;
      upsertDocumentSummary(updated);
      succeeded = true;
    } catch (saveError) {
      if (!ownsActor()) return false;
      if (handleStorageDeferredError(saveError, "unlock")) {
        return false;
      }

      onError(errorMessage(saveError));
      return false;
    } finally {
      if (saveRun.current === run) saveRun.current = null;
      if (ownsActor()) setSaveState({
        actor,
        documentId: activeDocumentId,
        pending: false,
        failedData: succeeded ? undefined : stableSerializeCvData(parsed.data),
      });
    }

    // The save succeeded: the form data just written becomes the persisted
    // baseline. On failure above, the baseline is left untouched.
    onPersisted(activeDocumentId, parsed.data);
    return true;
  }

  async function discardChanges() {
    const ownsCurrentActor = actorGuard();
    const ownsPassword = userId ? captureEncryptionPasswordOwner(userId) : () => true;
    const ownsActor = () => ownsCurrentActor() && ownsPassword();
    if (!ownsActor()) return;
    if (!activeDocumentId || !activeDocument || activeDocument.storageKind === "local") return;
    if (saveRun.current?.actor === actor ||
        (discardRun.current?.actor === actor && discardRun.current.documentId === activeDocumentId)) return;
    const ownsForm = captureLoadedDocument();
    if (!ownsForm) return;
    const discardedData = stableSerializeCvData(form.getValues());
    const run = { actor, documentId: activeDocumentId };
    discardRun.current = run;

    try {
      const document = await storageAdapters[activeDocument.storageKind].load(activeDocument);
      if (!ownsActor() || !ownsForm() || document.summary.id !== activeDocumentId ||
          stableSerializeCvData(form.getValues()) !== discardedData) return;
      const loaded = loadDataIntoForm(document.summary.id, document.data,
        document.cloudRevision === undefined ? undefined : { cloudRevision: document.cloudRevision });
      if (loaded && activeDocument.storageKind === "cloud") {
        clearDraft(activeDocumentId);
      }
    } catch (discardError) {
      if (!ownsActor() || !ownsForm()) return;
      if (handleStorageDeferredError(discardError, "unlock")) {
        return;
      }

      onError(errorMessage(discardError));
    } finally {
      if (discardRun.current === run) discardRun.current = null;
    }
  }

  return {
    discardChanges,
    saveCurrentDocument,
    saving: actorSaveState?.pending === true,
    savingCurrentDocument: currentSaveState?.pending === true,
    failedSaveData: currentSaveState?.failedData,
  };
}

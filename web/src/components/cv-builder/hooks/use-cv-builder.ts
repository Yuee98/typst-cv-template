import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { activateCloudDocument, captureExistingCloudWrite, editingCloudRevision, cloudDocumentOwner } from "@/lib/cv/cloud-storage";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useAuthModal } from "@/components/cv-builder/hooks/use-auth-modal";
import { useCloudSession } from "@/components/cv-builder/hooks/use-cloud-session";
import { useCvAuthActions } from "@/components/cv-builder/hooks/use-cv-auth-actions";
import { useCvCloudDocumentActions } from "@/components/cv-builder/hooks/use-cv-cloud-document-actions";
import { useCvCloudDocumentListQuery } from "@/components/cv-builder/hooks/use-cv-cloud-document-list-query";
import { useCvCloudDocumentQuery } from "@/components/cv-builder/hooks/use-cv-cloud-document-query";
import { useCvCloudMutations } from "@/components/cv-builder/hooks/use-cv-cloud-mutations";
import { useCvCloudSync } from "@/components/cv-builder/hooks/use-cv-cloud-sync";
import { useCvDocumentActions } from "@/components/cv-builder/hooks/use-cv-document-actions";
import { useCvDocuments } from "@/components/cv-builder/hooks/use-cv-documents";
import { useCvExport } from "@/components/cv-builder/hooks/use-cv-export";
import { useCvLibraryBootstrap } from "@/components/cv-builder/hooks/use-cv-library-bootstrap";
import { useCvPersistence } from "@/components/cv-builder/hooks/use-cv-persistence";
import { useCvPreview } from "@/components/cv-builder/hooks/use-cv-preview";
import { useEncryptionModal } from "@/components/cv-builder/hooks/use-encryption-modal";
import { handleCvStorageDeferredError } from "@/components/cv-builder/hooks/storage-deferred-error";
import { useTermsGate } from "@/components/cv-builder/hooks/use-terms-gate";
import { parseImportedCvFile } from "@/components/cv-builder/hooks/import-cv";
import type { Locale } from "@/i18n/routing";
import { baselineOnPersisted, createCvBaseline, stableSerializeCvData, type CvBaseline } from "@/lib/cv/baseline";
import { cloneCvData, errorMessage, titleFromImportedData } from "@/lib/cv/cv-utils";
import { clearCvDraft, loadCvDraft, saveCvDraft } from "@/lib/cv/draft-storage";
import { captureEncryptionPasswordOwner, loadEncryptionPassword } from "@/lib/cv/encryption-storage";
import { cvSchema, type CvData } from "@/lib/cv/schema";
import { getSampleCvData } from "@/lib/cv/sample-data";
import { type CvCloudAccessAction, createCvStorageAdapters, TermsNotAcceptedError } from "@/lib/cv/storage-adapters";
import { saveActiveCvDocumentId } from "@/lib/cv/storage";

export type DocumentSaveStatus = "saving" | "saved" | "unsaved" | "error" | null;

export function useCvBuilder() {
  const locale = useLocale() as Locale;
  const tActions = useTranslations("CvDocumentActions");
  const tImportExport = useTranslations("ImportExport");
  const tCloudActions = useTranslations("CvCloudActions");
  const tPersistence = useTranslations("CvPersistence");
  const tTermsGate = useTranslations("TermsGate");
  const tEncryption = useTranslations("EncryptionModal");
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [importExportError, setImportExportError] = useState<string | null>(null);
  const initializedRef = useRef(false);
  // Kept in sync by useCvDocuments before state updates so async save
  // completions never observe a removed account-owned document as active.
  const activeDocumentIdRef = useRef<string | null>(null);
  const actorRef = useRef<string | null>(null);
  const clientRef = useRef<ReturnType<typeof getSupabaseBrowserClient>>(null);
  const {
    activeDocument,
    activeDocumentId,
    documents,
    libraryCollapsed,
    loadCollapsedPreference,
    removeCloudSummaries,
    reorderDocuments,
    replaceCloudSummaries,
    replaceLocalDocumentSummary,
    setActiveDocumentId: setActiveDocumentIdState,
    setOrderedDocuments,
    toggleLibraryCollapsed,
    upsertDocumentSummary
  } = useCvDocuments({
    activeDocumentIdRef,
    initializedRef,
    canAdoptCloudDocument: id => Boolean(clientRef.current && actorRef.current && cloudDocumentOwner(clientRef.current, id) === actorRef.current)
  });
  const {
    cloudStatus,
    session,
    sessionInitialized,
    setCloudStatus,
    supabase
  } = useCloudSession({
    onError: setLibraryError
  });
  useLayoutEffect(() => {
    actorRef.current = session?.user.id ?? null;
    clientRef.current = supabase;
  }, [session?.user.id, supabase]);
  const authModal = useAuthModal();
  const termsGate = useTermsGate({
    tTermsGate,
    userId: session?.user.id ?? null,
    onError: setLibraryError,
    supabase
  });
  const encryptionModal = useEncryptionModal(tEncryption);
  // Dirty state is derived by comparing the form data against the persisted
  // baseline of the same document (see lib/cv/baseline.ts).
  const baselineRef = useRef<CvBaseline | null>(null);
  const [baseline, setBaseline] = useState<CvBaseline | null>(null);
  const formAdoptionRef = useRef<object | null>(null);
  const loadedDocumentId = baseline?.documentId ?? null;
  const pendingDraftRevisions = useRef(new Map<string, string>());
  const form = useForm<CvData>({
    resolver: zodResolver(cvSchema),
    defaultValues: cloneCvData(getSampleCvData(locale)),
    mode: "onChange"
  });
  const watchedData = useWatch({
    control: form.control
  });
  const serializedForm = useMemo(() => {
    const parsed = cvSchema.safeParse(watchedData);
    return parsed.success ? stableSerializeCvData(parsed.data) : null;
  }, [watchedData]);
  const isDirty = baseline !== null && loadedDocumentId === activeDocumentId &&
    baseline.serialized !== serializedForm;
  const supabaseConfigured = Boolean(supabase);
  const cloudActionsEnabled = Boolean(supabase && session);
  const {
    data: documentsData,
    refetch: refetchDocuments
  } = useCvCloudDocumentListQuery({
    enabled: termsGate.status === "accepted",
    session,
    supabase
  });
  const {
    fetchCloudDocument
  } = useCvCloudDocumentQuery({
    session
  });
  const cloudMutations = useCvCloudMutations({
    userId: session?.user.id,
    locale
  });
  function cloudWriteActor() {
    const userId = session?.user.id;
    if (!userId) throw new Error("Sign in before changing a cloud CV.");
    return userId;
  }
  function captureExistingWrite(id: string) {
    if (!supabase) throw new Error("Sign in before changing a cloud CV.");
    return captureExistingCloudWrite(supabase, id, cloudWriteActor());
  }
  const storageAdapters = createCvStorageAdapters({
    locale,
    captureExistingWrite,
    cloudStorage: {
      deleteCloudDocument: async (client, id, writeToken) => {
        await cloudMutations.deleteCloudDocument.mutateAsync({
          client,
          id,
          writeToken,
          expectedUserId: cloudWriteActor()
        });
      },
      loadCloudDocument: (client, id) => fetchCloudDocument(client, id, locale),
      renameCloudDocument: (client, id, title, writeToken) => cloudMutations.renameCloudDocument.mutateAsync({
        client,
        id,
        title,
        writeToken,
        expectedUserId: cloudWriteActor()
      }),
      updateCloudDocumentData: (client, id, data, _locale, writeToken) => cloudMutations.updateCloudDocumentData.mutateAsync({
        client,
        data,
        id,
        writeToken,
        expectedUserId: cloudWriteActor()
      }),
      updateEncryptedCloudDocumentData: (client, id, update, _locale, writeToken) => cloudMutations.updateEncryptedCloudDocumentData.mutateAsync({
        client,
        id,
        ...update,
        writeToken,
        expectedUserId: cloudWriteActor()
      })
    },
    getEncryptionPassphrase: getKnownEncryptionPassphrase,
    requireCloudAccess
  });
  const persistence = useCvPersistence({
    userId: session?.user.id ?? null,
    tPersistence,
    activeDocument,
    activeDocumentId,
    captureLoadedDocument,
    clearDraft,
    form,
    handleStorageDeferredError,
    loadDataIntoForm,
    onPersisted: markDocumentPersisted,
    onError: setLibraryError,
    storageAdapters,
    upsertDocumentSummary
  });
  const preview = useCvPreview({
    tImportExport,
    locale,
    activeDocument,
    activeDocumentId: loadedDocumentId === activeDocumentId ? activeDocumentId : null,
    clearDraft,
    form,
    getDirtyBaseline,
    initializedRef,
    saveCurrentDocument: persistence.saveCurrentDocument,
    saveDraft,
    watchedData
  });
  const cvExport = useCvExport({
    captureExport: captureLoadedDocument,
    locale,
    getCurrentData: getCurrentCvData,
    getDownloadTitle: currentDownloadTitle,
    onImportExportError: setImportExportError,
    onPreviewError: preview.setError
  });
  const documentActions = useCvDocumentActions({
    userId: session?.user.id ?? null,
    activeDocument,
    activeDocumentId,
    clearDraft,
    documents,
    form,
    handleStorageDeferredError,
    loadDataIntoForm,
    loadDraft,
    onError: setLibraryError,
    replaceLocalDocumentSummary,
    resetActiveDocument,
    saveCurrentDocument: persistence.saveCurrentDocument,
    setActiveDocumentId,
    setOrderedDocuments,
    storageAdapters,
    upsertDocumentSummary
  });
  const cloudSync = useCvCloudSync({
    getLoadedDocumentId: () => baselineRef.current?.documentId ?? null,
    locale,
    activeDocumentId,
    clearDraft,
    documentsData,
    loadDataIntoForm,
    loadDraft,
    onError: setLibraryError,
    refetchDocuments,
    removeCloudSummaries,
    replaceCloudSummaries,
    session,
    sessionInitialized,
    setCloudStatus,
    setTermsAccepted: authModal.setTermsAccepted,
    setTrustDevice: encryptionModal.setTrustDevice,
    supabase,
    termsGate,
    upsertDocumentSummary
  });
  const cloudDocumentActions = useCvCloudDocumentActions({
    captureExistingWrite,
    locale,
    tCloudActions,
    activeDocumentId,
    closeEncryptionModal: encryptionModal.closeModal,
    createCloudDocument: cloudMutations.createCloudDocument.mutateAsync,
    createEncryptedCloudDocument: cloudMutations.createEncryptedCloudDocument.mutateAsync,
    documents,
    duplicateDocument: documentActions.duplicateDocument,
    encryptExistingCloudDocument: cloudMutations.encryptExistingCloudDocument.mutateAsync,
    fetchCloudDocument: fetchCloudDocument,
    loadDataIntoForm,
    onError: setLibraryError,
    openEnableEncryptionModal: documentId => encryptionModal.openModal("enable", documentId),
    saveCurrentDocument: persistence.saveCurrentDocument,
    session,
    setCloudStatus,
    setOrderedDocuments,
    supabase,
    termsGate,
    upsertDocumentSummary
  });
  const authActions = useCvAuthActions({
    activeDocument,
    authModal,
    closeEncryptionModal: encryptionModal.closeModal,
    documents,
    form,
    loadDataIntoForm,
    session,
    setOrderedDocuments,
    supabase
  });
  useCvLibraryBootstrap({
    onError: setLibraryError,
    form,
    initialData: cloneCvData(getSampleCvData(locale)),
    initializedRef,
    loadCollapsedPreference,
    localFallbackTitle: tActions("localTitle"),
    setActiveDocumentId,
    setPersistedBaseline,
    setOrderedDocuments
  });

  // ── helpers ──────────────────────────────────────────────────────

  async function getKnownEncryptionPassphrase(id: string) {
    const userId = session?.user.id;
    return userId ? await loadEncryptionPassword(userId, id) : null;
  }
  async function requireCloudAccess(action: CvCloudAccessAction) {
    if (!supabase || !session) {
      throw new Error(tCloudActions(action));
    }
    if (!(await termsGate.ensure())) {
      throw new TermsNotAcceptedError(locale);
    }
    return supabase;
  }
  function handleStorageDeferredError(error: unknown, mode: "unlock" | "duplicate") {
    return handleCvStorageDeferredError(error, mode, encryptionModal.openModal);
  }

  // Single synchronous entry point for changing the active document: the ref
  // is updated before the state so async completions (e.g. an in-flight save)
  // always observe the truly current document — no effect-flush window.
  function setActiveDocumentId(id: string | null) {
    activeDocumentIdRef.current = id;
    setActiveDocumentIdState(id);
  }
  function loadDataIntoForm(id: string, data: CvData, options?: {
    baselineData?: CvData;
    cloudRevision?: string;
  }) {
    if (id.startsWith("cv_")) {
      if (!clientRef.current || cloudDocumentOwner(clientRef.current, id) !== actorRef.current) return false;
      const revision = pendingDraftRevisions.current.get(id) ?? options?.cloudRevision;
      if (!revision) throw new Error("CONFLICT: Cloud document body revision is required.");
      activateCloudDocument(clientRef.current, id, revision);
    }
    pendingDraftRevisions.current.delete(id);
    // The baseline must track what is persisted, which is not always what goes
    // into the form: when a local draft is recovered, the form gets the draft
    // while the baseline stays at the server data (so the doc reads dirty).
    setPersistedBaseline(id, options?.baselineData ?? data);
    setActiveDocumentId(id);
    saveActiveCvDocumentId(id);
    form.reset(data);
    preview.resetForFormLoad();
    setLibraryError(null);
    return true;
  }
  function setPersistedBaseline(id: string, data: CvData) {
    updateBaseline(createCvBaseline(id, data));
    formAdoptionRef.current = {};
  }
  function updateBaseline(value: CvBaseline | null) {
    baselineRef.current = value;
    setBaseline(value);
  }
  function getDirtyBaseline() {
    return baselineRef.current;
  }
  function markDocumentPersisted(id: string, data: CvData) {
    // A save that completes after the user switched documents must not rebase
    // the newly active document; dirty is re-derived from the live form data
    // because the form may have advanced past the saved snapshot while the
    // save was in flight.
    const current = cvSchema.safeParse(form.getValues());
    const result = baselineOnPersisted({
      baseline: baselineRef.current,
      activeDocumentId: activeDocumentIdRef.current,
      savedDocumentId: id,
      savedData: data,
      currentData: current.success ? current.data : null
    });
    if (!result) {
      return;
    }
    updateBaseline(result.baseline);
    if (activeDocument?.storageKind === "cloud" && current.success) {
      if (result.dirty) saveDraft(id, current.data);
      else clearDraft(id);
    }
  }
  function saveDraft(cvId: string, data: CvData) {
    const revision = supabase ? editingCloudRevision(supabase, cvId) : null;
    if (revision) saveCvDraft(session?.user.id, cvId, data, revision);
  }
  function loadDraft(cvId: string): CvData | null {
    const draft = loadCvDraft(session?.user.id, cvId);
    if (draft) pendingDraftRevisions.current.set(cvId, draft.baseRevision);
    return draft?.data ?? null;
  }
  function clearDraft(cvId: string) {
    pendingDraftRevisions.current.delete(cvId);
    clearCvDraft(session?.user.id, cvId);
  }
  function resetActiveDocument() {
    preview.reset();
    setLibraryError(null);
    updateBaseline(null);
    formAdoptionRef.current = null;
  }
  async function acceptTerms() {
    if (await termsGate.accept()) {
      await cloudSync.refreshCloudDocuments({
        skipTermsCheck: true
      });
    }
  }

  // ── export / import ──────────────────────────────────────────────

  function isExportReady(currentId: string | null, loadedId: string | null) {
    return Boolean(activeDocument && activeDocumentId &&
      currentId === activeDocumentId && loadedId === activeDocumentId);
  }
  function captureLoadedDocument() {
    const ready = () => isExportReady(activeDocumentIdRef.current, baselineRef.current?.documentId ?? null);
    if (!ready()) return null;
    // A normal save advances the persisted baseline without replacing the
    // adopted form. Only a new load/reset should revoke pending work on it.
    const adoption = formAdoptionRef.current;
    const userId = session?.user.id ?? null;
    const ownsOwner = userId ? captureEncryptionPasswordOwner(userId) : () => true;
    return () => ready() && formAdoptionRef.current === adoption &&
      actorRef.current === userId && clientRef.current === supabase && ownsOwner();
  }
  function getCurrentCvData() {
    const parsed = cvSchema.safeParse(form.getValues());
    if (!parsed.success) {
      throw new Error(tImportExport("currentSchemaError"));
    }
    return parsed.data;
  }
  function currentDownloadTitle(data: CvData) {
    return activeDocument?.title || titleFromImportedData(data, tImportExport("importFallbackTitle"));
  }
  async function importJson(file: File | undefined) {
    try {
      const parsed = await parseImportedCvFile(file, tImportExport("importFallbackTitle"));
      if (!parsed) {
        if (file) {
          setImportExportError(tImportExport("importSchemaError"));
        }
        return;
      }
      await documentActions.createDocumentFromData(parsed.data, parsed.title);
    } catch (importError) {
      setImportExportError(errorMessage(importError));
    }
  }

  // ── return ───────────────────────────────────────────────────────

  const formLoaded = isExportReady(activeDocumentId, loadedDocumentId);
  let saveStatus: DocumentSaveStatus = null;
  if (formLoaded) {
    if (persistence.savingCurrentDocument) saveStatus = "saving";
    else if (!isDirty) saveStatus = "saved";
    else if (serializedForm !== null && serializedForm === persistence.failedSaveData) saveStatus = "error";
    else saveStatus = "unsaved";
  }

  return {
    // state
    svg: preview.svg,
    status: preview.status,
    percent: preview.percent,
    previewError: preview.error,
    libraryError,
    importExportError,
    documents,
    activeDocumentId,
    activeDocument,
    isDirty,
    saving: persistence.saving,
    saveStatus,
    exportingFormat: cvExport.exportingFormat,
    exportReady: formLoaded,
    libraryCollapsed,
    session,
    supabase,
    cloudStatus,
    supabaseConfigured,
    cloudActionsEnabled,
    authModal,
    termsGate,
    encryptionModal,
    form,
    // setters
    setLibraryError,
    setImportExportError,
    // dialogs
    renameDialog: documentActions.renameDialog,
    duplicateDialog: documentActions.duplicateDialog,
    deleteDialog: documentActions.deleteDialog,
    openRenameDialog: documentActions.openRenameDialog,
    closeRenameDialog: documentActions.closeRenameDialog,
    submitRenameDialog: documentActions.submitRenameDialog,
    openDuplicateDialog: documentActions.openDuplicateDialog,
    closeDuplicateDialog: documentActions.closeDuplicateDialog,
    submitDuplicateDialog: documentActions.submitDuplicateDialog,
    openDeleteDialog: documentActions.openDeleteDialog,
    closeDeleteDialog: documentActions.closeDeleteDialog,
    confirmDeleteDialog: documentActions.confirmDeleteDialog,
    // actions
    signIn: authActions.signIn,
    signUp: authActions.signUp,
    signInWithGithub: authActions.signInWithGithub,
    acceptTerms,
    signOut: authActions.signOut,
    saveCurrentDocument: persistence.saveCurrentDocument,
    discardChanges: persistence.discardChanges,
    selectDocument: documentActions.selectDocument,
    createSampleDocument: documentActions.createSampleDocument,
    createEmptyDocument: documentActions.createEmptyDocument,
    renameDocument: documentActions.renameDocument,
    duplicateDocument: documentActions.duplicateDocument,
    deleteDocument: documentActions.deleteDocument,
    reorderDocuments,
    toggleLibraryCollapsed,
    moveToCloud: cloudDocumentActions.moveToCloud,
    openEnableEncryptionModal: cloudDocumentActions.openEnableEncryption,
    refreshCloudDocuments: cloudSync.refreshCloudDocuments,
    handleEncryptionSubmit: cloudDocumentActions.handleEncryptionSubmit,
    importJson,
    downloadPdf: cvExport.downloadPdf,
    exportTypstPackage: cvExport.exportTypstPackage,
    exportTypstSource: cvExport.exportTypstSource,
    exportDocument: cvExport.exportDocument
  };
}

"use client";

import { Circle, FilePlus2, FileText, Loader2, RotateCcw, Save, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { AppShell, Workspace } from "@/components/layout/app-shell";
import { ResponsiveLibrary } from "@/components/layout/responsive-library";
import { ResponsivePreview } from "@/components/layout/responsive-preview";
import { Button } from "@/components/ui/button";
import { CvEditor } from "@/components/cv-builder/editors";
import { ExportMenu } from "@/components/cv-builder/export-menu";
import { CvToolbar } from "@/components/cv-builder/cv-toolbar";
import { AuthModal } from "@/components/cv-builder/modals/auth-modal";
import { EncryptionModal } from "@/components/cv-builder/modals/encryption-modal";
import { ImportExportErrorModal } from "@/components/cv-builder/modals/import-export-error-modal";
import { TermsAcceptanceModal } from "@/components/cv-builder/modals/terms-acceptance-modal";
import { DocumentActionDialogs } from "@/components/cv-builder/document-action-dialogs";
import { CvLibrarySidebar } from "@/components/cv-builder/sidebar/cv-library-sidebar";
import { PreviewPane, TypstPrintPages } from "@/components/cv-builder/preview-pane";
import { useCvBuilder } from "@/components/cv-builder/hooks/use-cv-builder";
type PolishFlowProviderComponent = (props: Record<string, unknown> & {
  children: ReactNode;
}) => ReactNode;

// This direct compile-time guard must stay here rather than behind a helper:
// static builds replace the public flag and eliminate the AI-only module,
// including its flow hook and `/api/polish` fetch client.
const PolishFlowProvider: PolishFlowProviderComponent | null = process.env.NEXT_PUBLIC_AI_POLISH_ENABLED === "true"
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a static import ships the API client in static exports.
? require("./polish/polish-dialog").PolishFlowProvider : null;
function PolishBoundary({
  children,
  ...props
}: Record<string, unknown> & {
  children: ReactNode;
}) {
  // The provider is compile-time absent in static mode. The flag-off entry
  // buttons independently render nothing when this boundary is absent.
  return PolishFlowProvider ? <PolishFlowProvider {...props}>{children}</PolishFlowProvider> : <>{children}</>;
}
export function CvBuilder() {
  const t = useTranslations("CvBuilder");
  const tLibrary = useTranslations("CvLibrary");
  const tPreview = useTranslations("PreviewPane");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDrawerFullscreen, setPreviewDrawerFullscreen] = useState(false);
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const libraryTriggerRef = useRef<HTMLButtonElement | null>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const dockedExpandRef = useRef<HTMLButtonElement | null>(null);
  const deleteRestoreFocusRef = useRef<HTMLElement | null>(null);
  const h = useCvBuilder();
  function handleCollapseDockedLibrary() {
    h.toggleLibraryCollapsed();
    queueMicrotask(() => {
      dockedExpandRef.current?.focus({ preventScroll: true });
    });
  }
  return <FormProvider {...h.form}>
      <PolishBoundary form={h.form} documentId={h.activeDocumentId} encrypted={h.activeDocument?.storageKind === "encrypted"} session={h.session} supabase={h.supabase} onRequestSignIn={() => h.authModal.openModal("signIn")}>
        <AppShell>
        <CvToolbar session={h.session} cloudStatus={h.cloudStatus} termsStatus={h.termsGate.status} supabaseConfigured={h.supabaseConfigured} onOpenAuthModal={h.authModal.openModal} onSyncCloud={() => void h.refreshCloudDocuments()} onSignOut={() => void h.signOut()} libraryOpen={libraryOpen} onOpenLibrary={() => setLibraryOpen(true)} libraryTriggerRef={libraryTriggerRef} previewOpen={previewOpen} onOpenPreview={() => { setPreviewDrawerFullscreen(false); setPreviewOpen(true); }} previewTriggerRef={previewTriggerRef} showDockedExpand={h.libraryCollapsed && !previewExpanded} onExpandDockedLibrary={h.toggleLibraryCollapsed} dockedExpandRef={dockedExpandRef} expandLabel={tLibrary("expand")} />
        {h.libraryError && !libraryOpen && <div className="cv-app-content-inset shrink-0 print:hidden">
          <div role="alert" className="flex items-start justify-between gap-3 rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-sm text-danger-foreground">
            <p>{h.libraryError}</p>
            <Button type="button" variant="ghost" size="icon" aria-label={tLibrary("dismiss")} onClick={() => h.setLibraryError(null)}><X /></Button>
          </div>
        </div>}
        <Workspace previewExpanded={Boolean(h.activeDocumentId) && previewExpanded} library={<ResponsiveLibrary open={libraryOpen} onOpenChange={setLibraryOpen} triggerRef={libraryTriggerRef} title={tLibrary("title")} collapsed={h.libraryCollapsed}>
          {docked => <CvLibrarySidebar documents={h.documents} activeDocumentId={h.activeDocumentId} inDrawer={!docked} cloudActionsEnabled={h.cloudActionsEnabled} error={libraryOpen ? h.libraryError : null} onToggleCollapsed={docked ? handleCollapseDockedLibrary : () => setLibraryOpen(false)} onCreateEmpty={() => { setLibraryOpen(false); void h.createEmptyDocument(); }} onCreateSample={() => { setLibraryOpen(false); void h.createSampleDocument(); }} onImportFile={file => { setLibraryOpen(false); void h.importJson(file); }} onSelect={id => { setLibraryOpen(false); void h.selectDocument(id); }} onRename={id => void h.openRenameDialog(id)} onDuplicate={id => void h.openDuplicateDialog(id)} onReorder={h.reorderDocuments} onDelete={id => void h.openDeleteDialog(id)} onMoveToCloud={id => void h.moveToCloud(id)} onEnableEncryption={id => void h.openEnableEncryptionModal(id)} onDismissError={() => h.setLibraryError(null)} restoreFocusRef={deleteRestoreFocusRef} />}
        </ResponsiveLibrary>} editor={h.activeDocumentId ? <CvEditor actions={h.activeDocument?.storageKind !== "local" && <div className="flex items-center gap-1">
                      {h.isDirty && <Button type="button" variant="ghost" size="icon" onClick={() => void h.discardChanges()} title={t("discardChanges")}>
                          <RotateCcw />
                        </Button>}
                      <div className="relative">
                        <Button type="button" variant="secondary" size="icon" disabled={h.saving} onClick={() => void h.saveCurrentDocument()} title={t("save")}>
                          {h.saving ? <Loader2 className="animate-spin" /> : <Save />}
                        </Button>
                        {h.isDirty && <Circle className="absolute -right-0.5 -top-0.5 size-2.5 fill-warning text-warning" />}
                      </div>
                    </div>} /> : <div className="flex h-full min-h-0 items-center justify-center overflow-hidden rounded-xl border border-border glass-panel shadow-sm">
                <div className="flex max-w-sm flex-col items-center gap-4 px-6 text-center">
                  <FilePlus2 className="size-10 text-foreground-subtle" />
                  <p className="text-sm text-foreground-muted">{t("emptyState")}</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button type="button" onClick={() => void h.createEmptyDocument()}>
                      <FilePlus2 />
                      {t("createEmpty")}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => void h.createSampleDocument()}>
                      <FileText />
                      {t("createSample")}
                    </Button>
                  </div>
                </div>
              </div>} preview={
          <ResponsivePreview
            open={previewOpen}
            onOpenChange={setPreviewOpen}
            fullscreen={previewDrawerFullscreen}
            onFullscreenChange={setPreviewDrawerFullscreen}
            triggerRef={previewTriggerRef}
            title={tPreview("title")}
            printContent={h.activeDocumentId ? <TypstPrintPages svg={h.svg} /> : null}
          >
            {({ docked, fullscreen }) => (
              <PreviewPane
                svg={h.activeDocumentId ? h.svg : null}
                status={h.activeDocumentId ? h.status : "idle"}
                percent={h.activeDocumentId ? h.percent : null}
                error={h.activeDocumentId ? h.previewError : null}
                inDrawer={!docked}
                onClose={!docked ? () => setPreviewOpen(false) : undefined}
                layout={docked
                  ? (h.activeDocumentId ? {
                      expanded: previewExpanded,
                      onToggle: () => setPreviewExpanded(expanded => !expanded),
                    } : undefined)
                  : {
                      expanded: fullscreen,
                      onToggle: () => setPreviewDrawerFullscreen(value => !value),
                    }}
                actions={<ExportMenu disabled={!h.exportReady} exportingFormat={h.exportingFormat} onDownloadPdf={() => void h.downloadPdf()} onExportTypstPackage={() => void h.exportTypstPackage()} onExportTypstSource={() => void h.exportTypstSource()} onExportJson={() => void h.exportDocument()} />}
              />
            )}
          </ResponsivePreview>
        } />
        <AuthModal open={!!h.authModal.mode} mode={h.authModal.mode ?? "signIn"} email={h.authModal.email} password={h.authModal.password} error={h.authModal.error} successMessage={h.authModal.successMessage} termsAccepted={h.authModal.termsAccepted} onEmailChange={h.authModal.setEmail} onPasswordChange={h.authModal.setPassword} onTermsAcceptedChange={h.authModal.setTermsAccepted} onSignIn={() => void h.signIn()} onSignUp={() => void h.signUp()} onGithubSignIn={() => void h.signInWithGithub()} onClose={h.authModal.closeModal} />
        <EncryptionModal open={!!h.encryptionModal.modalState} mode={h.encryptionModal.modalState?.mode ?? "unlock"} password={h.encryptionModal.password} error={h.encryptionModal.error} trustDevice={h.encryptionModal.trustDevice} confirming={h.encryptionModal.confirming} onPasswordChange={h.encryptionModal.setPassword} onTrustDeviceChange={h.encryptionModal.setTrustDevice} onSetError={h.encryptionModal.setError} onSetConfirming={h.encryptionModal.setConfirming} onSubmit={() => void h.encryptionModal.submit(h.handleEncryptionSubmit)} onClose={h.encryptionModal.closeModal} />
        <ImportExportErrorModal open={!!h.importExportError} error={h.importExportError ?? ""} onClose={() => h.setImportExportError(null)} />
        <TermsAcceptanceModal terms={h.termsGate.terms} open={h.termsGate.modalOpen} checked={h.termsGate.modalChecked} error={h.termsGate.modalError} accepting={h.termsGate.accepting} onCheckedChange={value => {
          h.termsGate.setModalChecked(value);
          h.termsGate.setModalError(null);
        }} onAccept={() => void h.acceptTerms()} onClose={() => {
          h.termsGate.setModalOpen(false);
          h.termsGate.setModalChecked(false);
          h.termsGate.setModalError(null);
        }} />
        <DocumentActionDialogs renameDialog={h.renameDialog} duplicateDialog={h.duplicateDialog} deleteDialog={h.deleteDialog} onCloseRenameDialog={h.closeRenameDialog} onSubmitRenameDialog={nextTitle => void h.submitRenameDialog(nextTitle)} onCloseDuplicateDialog={h.closeDuplicateDialog} onSubmitDuplicateDialog={nextTitle => void h.submitDuplicateDialog(nextTitle)} onCloseDeleteDialog={h.closeDeleteDialog} onConfirmDeleteDialog={() => void h.confirmDeleteDialog()} deleteRestoreFocusRef={deleteRestoreFocusRef} />
        </AppShell>
      </PolishBoundary>
    </FormProvider>;
}

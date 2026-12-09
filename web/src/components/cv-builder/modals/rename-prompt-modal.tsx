"use client";

import { useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";

export function RenamePromptModal({
  documentId,
  currentTitle,
  onClose,
  onSubmit,
}: {
  documentId: string | null;
  currentTitle: string;
  onClose: () => void;
  onSubmit: (nextTitle: string) => void;
}) {
  const t = useTranslations("CvDocumentActions");
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState({ documentId, value: currentTitle });
  if (input.documentId !== documentId) setInput({ documentId, value: currentTitle });
  const { value } = input;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || trimmed === currentTitle.trim()) return;
    onSubmit(trimmed);
  }

  return (
    <ModalDialog
      open={documentId !== null}
      title={t("renameTitle")}
      closeLabel={t("close")}
      initialFocusRef={inputRef}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form="rename-form" disabled={!value.trim() || value.trim() === currentTitle.trim()}>
            <Pencil />
            {t("renameSubmit")}
          </Button>
        </>
      }
    >
      <form id="rename-form" onSubmit={handleSubmit}>
        <Input
          ref={inputRef}
          value={value}
          onChange={(event) => setInput({ documentId, value: event.target.value })}
          onFocus={(event) => event.target.select()}
          placeholder={t("renamePlaceholder")}
          aria-label={t("renameTitle")}
        />
      </form>
    </ModalDialog>
  );
}

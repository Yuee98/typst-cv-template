"use client";

import { useRef, useState } from "react";
import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalDialog } from "@/components/ui/modal-dialog";

export function DuplicatePromptModal({
  documentId,
  defaultTitle,
  onClose,
  onSubmit,
}: {
  documentId: string | null;
  defaultTitle: string;
  onClose: () => void;
  onSubmit: (nextTitle: string) => void;
}) {
  const t = useTranslations("CvDocumentActions");
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState({ documentId, value: defaultTitle });
  if (input.documentId !== documentId) setInput({ documentId, value: defaultTitle });
  const { value } = input;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  }

  return (
    <ModalDialog
      open={documentId !== null}
      title={t("duplicateTitle")}
      closeLabel={t("close")}
      initialFocusRef={inputRef}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit" form="duplicate-form" disabled={!value.trim()}>
            <Copy />
            {t("duplicateSubmit")}
          </Button>
        </>
      }
    >
      <form id="duplicate-form" onSubmit={handleSubmit}>
        <Input
          ref={inputRef}
          value={value}
          onChange={(event) => setInput({ documentId, value: event.target.value })}
          onFocus={(event) => event.target.select()}
          placeholder={t("duplicatePlaceholder")}
          aria-label={t("duplicateTitle")}
        />
      </form>
    </ModalDialog>
  );
}

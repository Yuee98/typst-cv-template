"use client";

import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type RefObject } from "react";
import { useFormContext, type FieldPath } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { ModalDialog } from "@/components/ui/modal-dialog";
import type { CvData } from "@/lib/cv/schema";

function focusCancel(button: HTMLButtonElement | null) {
  button?.focus({ preventScroll: true });
}

export function RemoveItemButton({
  label,
  onRemove,
  focusAfterRemoveRef,
  iconOnly = false,
  confirmation,
}: {
  label: string;
  onRemove: () => void;
  focusAfterRemoveRef: RefObject<HTMLButtonElement | null>;
  iconOnly?: boolean;
  confirmation?: {
    nameFields: FieldPath<CvData>[];
    fallback: string;
    impact: "withBullets" | "withProjects";
  };
}) {
  const t = useTranslations("Editors.RemoveItem");
  const { getValues } = useFormContext<CvData>();
  const [inlineTriggerWidth, setInlineTriggerWidth] = useState<number | null>(null);
  const [itemName, setItemName] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const modalRestoreFocusRef = useRef<HTMLElement | null>(null);
  const restoreInlineFocus = useRef(false);

  function cancelInline() {
    restoreInlineFocus.current = true;
    setInlineTriggerWidth(null);
  }

  if (inlineTriggerWidth !== null) {
    return (
      <div
        role="group"
        aria-label={label}
        className="flex shrink-0 items-center gap-1"
        onKeyDown={event => {
          if (event.key === "Escape") {
            event.stopPropagation();
            cancelInline();
          }
        }}
      >
        {/* Cancel takes the trigger's place so a double-click cannot confirm. */}
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => {
            focusAfterRemoveRef.current?.focus();
            onRemove();
          }}
        >
          {t("confirm")}
        </Button>
        <Button
          ref={focusCancel}
          type="button"
          variant="secondary"
          size="sm"
          style={{ minWidth: inlineTriggerWidth }}
          onClick={cancelInline}
        >
          {t("cancel")}
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button
        ref={button => {
          if (button && restoreInlineFocus.current) {
            restoreInlineFocus.current = false;
            button.focus({ preventScroll: true });
          }
        }}
        type="button"
        variant="ghost"
        size={iconOnly ? "icon" : "sm"}
        className={iconOnly
          ? "text-foreground-subtle hover:bg-danger-soft hover:text-danger-foreground"
          : "text-foreground-muted hover:border-danger-border hover:bg-danger-soft hover:text-danger-foreground"}
        aria-label={iconOnly ? label : undefined}
        onClick={event => {
          if (!confirmation) {
            setInlineTriggerWidth(event.currentTarget.offsetWidth);
            return;
          }

          const name = getValues(confirmation.nameFields).find(value => typeof value === "string" && value.trim());
          modalRestoreFocusRef.current = event.currentTarget;
          setItemName(typeof name === "string" ? name.trim() : confirmation.fallback);
        }}
      >
        <Trash2 />
        {!iconOnly && label}
      </Button>
      {confirmation && (
        <ModalDialog
          open={itemName !== null}
          title={label}
          description={itemName !== null ? t(confirmation.impact, { name: itemName }) : undefined}
          className="wrap-anywhere"
          closeLabel={t("close")}
          initialFocusRef={cancelRef}
          restoreFocusRef={modalRestoreFocusRef}
          onClose={() => setItemName(null)}
          footer={(
            <>
              <Button ref={cancelRef} type="button" variant="secondary" onClick={() => setItemName(null)}>
                {t("cancel")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  modalRestoreFocusRef.current = focusAfterRemoveRef.current;
                  onRemove();
                }}
              >
                <Trash2 />
                {t("confirm")}
              </Button>
            </>
          )}
        />
      )}
    </>
  );
}

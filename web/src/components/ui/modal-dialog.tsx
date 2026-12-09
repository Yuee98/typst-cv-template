"use client";

import type { ComponentPropsWithoutRef, ReactNode, RefObject } from "react";
import { useRef } from "react";
import {
  Close,
  Content,
  Description,
  Overlay,
  Portal,
  Root,
  Title,
} from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ContentProps = ComponentPropsWithoutRef<typeof Content>;

export function ModalDialog({
  open,
  title,
  description,
  descriptionInBody = false,
  children,
  footer,
  onClose,
  className,
  closeLabel = "Close",
  initialFocusRef,
  restoreFocusRef,
  bodyClassName,
  footerClassName,
  closeDisabled = false,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onPointerDownOutside,
}: {
  open: boolean;
  title: string;
  description?: string;
  descriptionInBody?: boolean;
  children?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  className?: string;
  closeLabel?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  restoreFocusRef?: RefObject<HTMLElement | null>;
  /** Extra classes for the scrollable body region. */
  bodyClassName?: string;
  /** Extra classes for the footer row. */
  footerClassName?: string;
  /** When true, the X button, Escape key and overlay clicks cannot close the dialog. */
  closeDisabled?: boolean;
  onCloseAutoFocus?: ContentProps["onCloseAutoFocus"];
  /** Radix control points; call event.preventDefault() to veto that close path. */
  onEscapeKeyDown?: ContentProps["onEscapeKeyDown"];
  onPointerDownOutside?: ContentProps["onPointerDownOutside"];
}) {
  const triggerRef = useRef<HTMLElement | null>(null);

  const descriptionAriaProps = description ? {} : { "aria-describedby": undefined };
  const descriptionContent = description ? (
    <Description className={cn("text-sm leading-5 text-foreground-muted", !descriptionInBody && "mt-1.5")}>
      {description}
    </Description>
  ) : null;
  const hasBodyDescription = descriptionInBody && descriptionContent !== null;
  const hasBody = hasBodyDescription || (children !== undefined && children !== null && children !== false);

  return (
    <Root open={open} onOpenChange={(nextOpen) => { if (!nextOpen && !closeDisabled) onClose(); }}>
      <Portal>
        <Overlay className="modal-overlay fixed inset-0 z-50 bg-black/50 backdrop-blur-sm dark:bg-black/65 print:hidden" />
        <Content
          aria-modal="true"
          onOpenAutoFocus={(event) => {
            triggerRef.current = document.activeElement as HTMLElement;
            if (initialFocusRef?.current?.isConnected) {
              event.preventDefault();
              initialFocusRef.current.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            onCloseAutoFocus?.(event);
            if (event.defaultPrevented) return;
            const target = restoreFocusRef?.current ?? triggerRef.current;
            if (target?.isConnected) {
              event.preventDefault();
              target.focus();
            }
          }}
          onEscapeKeyDown={onEscapeKeyDown}
          onPointerDownOutside={onPointerDownOutside}
          {...descriptionAriaProps}
          className={cn(
            "modal-content fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-xl outline-none dark:border-white/[0.11] dark:bg-[#141418] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_64px_-12px_rgba(0,0,0,0.85)]",
            className,
          )}
        >
          <div className="flex shrink-0 items-start justify-between gap-4 px-5 pt-5 pb-2">
            <div className="min-w-0">
              <Title className="text-base font-semibold leading-6 text-foreground">
                {title}
              </Title>
              {!descriptionInBody && descriptionContent}
            </div>
            <Close asChild>
              <Button type="button" variant="ghost" size="icon" className="-mr-1.5 -mt-1" aria-label={closeLabel} disabled={closeDisabled}>
                <X />
              </Button>
            </Close>
          </div>
          {hasBody && (
            <div className={cn("min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-3", bodyClassName)} tabIndex={hasBodyDescription ? 0 : undefined}>
              {hasBodyDescription && descriptionContent}
              {children}
            </div>
          )}
          {footer && (
            <div className={cn("flex shrink-0 items-center justify-end gap-2 px-5 pt-3 pb-5", footerClassName)}>
              {footer}
            </div>
          )}
        </Content>
      </Portal>
    </Root>
  );
}

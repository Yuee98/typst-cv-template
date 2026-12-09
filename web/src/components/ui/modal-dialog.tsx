"use client";

import type { ComponentPropsWithRef, ComponentPropsWithoutRef, ReactNode, RefObject } from "react";
import { useRef, useState } from "react";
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

function ModalSurface({ open, className, children, ...props }: ComponentPropsWithRef<"div"> & { open: boolean }) {
  // Keep the visible surface steady during Radix's exit, even when closing
  // resets the dialog's screen or clears its title and body.
  const [lastOpenSurface, setLastOpenSurface] = useState({ className, children });
  if (open && (className !== lastOpenSurface.className || children !== lastOpenSurface.children)) {
    setLastOpenSurface({ className, children });
  }
  const surface = open ? { className, children } : lastOpenSurface;
  return <div {...props} className={surface.className}>{surface.children}</div>;
}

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
          asChild
          aria-modal="true"
          inert={!open}
          onOpenAutoFocus={(event) => {
            const focused = document.activeElement as HTMLElement | null;
            const sourceMenu = focused === document.body
              ? document.querySelector('[role="menu"][data-state="closed"]')
              : focused?.closest('[role="menu"]');
            const menuTriggerId = sourceMenu?.getAttribute("aria-labelledby");
            triggerRef.current = (menuTriggerId ? document.getElementById(menuTriggerId) : null) ?? focused;
            if (initialFocusRef?.current?.isConnected) {
              event.preventDefault();
              initialFocusRef.current.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            const target = restoreFocusRef?.current ?? triggerRef.current;
            const focusedPopup = document.activeElement?.closest('[role="dialog"][data-state="open"], [role="menu"][data-state="open"]');
            if (focusedPopup && !focusedPopup.contains(target)) {
              event.preventDefault();
              return;
            }
            onCloseAutoFocus?.(event);
            if (event.defaultPrevented) return;
            if (target?.isConnected) {
              event.preventDefault();
              target.focus({ preventScroll: true });
            }
          }}
          onEscapeKeyDown={onEscapeKeyDown}
          onPointerDownOutside={onPointerDownOutside}
          {...descriptionAriaProps}
        >
          <ModalSurface
            open={open}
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
          </ModalSurface>
        </Content>
      </Portal>
    </Root>
  );
}

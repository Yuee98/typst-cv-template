"use client";

import { useEffect, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { Content, Overlay, Portal, Root, Title } from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import styles from "./responsive-preview.module.css";

// Keep aligned with @media (min-width: 960px) and (min-height: 500px) in globals.css.
export const PREVIEW_DOCK_QUERY = "(min-width: 960px) and (min-height: 500px)";

function dockedSnapshot() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(PREVIEW_DOCK_QUERY).matches;
}

function subscribeDocked(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(PREVIEW_DOCK_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function ResponsivePreview({
  children,
  open,
  onOpenChange,
  fullscreen,
  onFullscreenChange,
  triggerRef,
  title,
  printContent,
}: {
  children: (mode: { docked: boolean; fullscreen: boolean }) => ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fullscreen: boolean;
  onFullscreenChange: (fullscreen: boolean) => void;
  triggerRef: RefObject<HTMLElement | null>;
  title: string;
  printContent?: ReactNode;
}) {
  const docked = useSyncExternalStore(subscribeDocked, dockedSnapshot, () => false);

  useEffect(() => {
    if (docked) {
      if (open) onOpenChange(false);
      if (fullscreen) onFullscreenChange(false);
    }
  }, [docked, open, onOpenChange, fullscreen, onFullscreenChange]);

  function restoreTriggerFocus(event: Event) {
    event.preventDefault();
    queueMicrotask(() => {
      if (dockedSnapshot() || document.querySelector('[role="dialog"][aria-modal="true"][data-state="open"]')) return;
      const trigger = triggerRef.current;
      if (trigger?.isConnected && !trigger.closest("[hidden], [inert]") && getComputedStyle(trigger).display !== "none") {
        trigger.focus({ preventScroll: true });
      }
    });
  }

  return (
    <div id="cv-preview" tabIndex={-1} className="preview-column min-w-0 outline-none" data-docked={docked ? "true" : "false"}>
      {docked ? (
        children({ docked: true, fullscreen: false })
      ) : (
        <>
          {printContent && (
            <div className="preview-print-mirror hidden print:block">
              {printContent}
            </div>
          )}
          <Root open={open} onOpenChange={onOpenChange}>
            <Portal>
              <Overlay data-preview-overlay className={`${styles.overlay} fixed inset-0 z-50 bg-zinc-950/25 dark:bg-black/55 print:hidden`} />
              <Content
                aria-modal="true"
                aria-describedby={undefined}
                data-fullscreen={fullscreen ? "true" : "false"}
                onCloseAutoFocus={restoreTriggerFocus}
                className={cn(
                  `${styles.drawer} preview-drawer library-drawer-surface fixed inset-y-0 right-0 z-50 flex h-dvh flex-col text-foreground outline-none transition-[width] duration-200 motion-reduce:transition-none print:hidden`,
                  fullscreen ? "w-screen border-l-0" : "w-[min(38rem,calc(100vw-2rem))] border-l border-border",
                )}
              >
                <Title className="sr-only">{title}</Title>
                <div className="min-h-0 flex-1 overflow-hidden">
                  {children({ docked: false, fullscreen })}
                </div>
              </Content>
            </Portal>
          </Root>
        </>
      )}
    </div>
  );
}

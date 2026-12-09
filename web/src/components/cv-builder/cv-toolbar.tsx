"use client";

import type { Session } from "@supabase/supabase-js";
import { Menu } from "lucide-react";
import { useLayoutEffect, useRef, type Ref } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { WorkspaceJump } from "@/components/cv-builder/workspace-jump";

import {
  AccountMenu,
  GithubMenu,
  LocaleSwitcher,
  ThemeToggle,
  Toolbar,
  ToolbarGroup,
  ToolbarTitle,
  type CloudStatus,
  type TermsStatus,
} from "@/components/layout/toolbar";

export function CvToolbar({
  session,
  cloudStatus,
  termsStatus,
  supabaseConfigured,
  onOpenAuthModal,
  onSyncCloud,
  onSignOut,
  libraryOpen,
  onOpenLibrary,
  libraryTriggerRef,
  documentId,
}: {
  session: Session | null;
  cloudStatus: CloudStatus;
  termsStatus: TermsStatus;
  supabaseConfigured: boolean;
  onOpenAuthModal: (mode: "signIn" | "signUp") => void;
  onSyncCloud: () => void;
  onSignOut: () => void;
  libraryOpen: boolean;
  onOpenLibrary: () => void;
  libraryTriggerRef: Ref<HTMLButtonElement>;
  documentId: string | null;
}) {
  const t = useTranslations("CvToolbar");
  const headerRef = useRef<HTMLElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const leadingRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const header = headerRef.current;
    const controls = controlsRef.current;
    const leading = leadingRef.current;
    if (!header || !controls || !leading) return;
    const brand = header.querySelector<HTMLElement>(".toolbar-brand");
    const logo = brand?.querySelector("img");
    const actions = header.querySelector<HTMLElement>(".toolbar-actions");
    if (!brand || !logo || !actions) return;
    let active = true;
    let frameId: number | null = null;
    // Fit the actual translated content, independently of its current row.
    // No scroll listener or alternate toolbar instance is needed.
    const measure = () => {
      if (!active) return;
      const style = getComputedStyle(header);
      const menu = header.querySelector<HTMLElement>(".library-trigger");
      const leadingWidth = leading.getBoundingClientRect().width || (menu?.getBoundingClientRect().width ?? 0);
      const textWidth = Math.max(...Array.from(brand.querySelectorAll<HTMLElement>("h1, p"), element => element.scrollWidth));
      const brandWidth = logo.getBoundingClientRect().width + parseFloat(getComputedStyle(brand).columnGap) + textWidth;
      const gap = parseFloat(style.columnGap);
      const available = header.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const wrapped = brandWidth + actions.scrollWidth + leadingWidth + gap * (leadingWidth > 0 ? 2 : 1) > available;
      const nextWrapped = String(wrapped);
      if (header.dataset.wrapped !== nextWrapped) {
        header.dataset.wrapped = nextWrapped;
      }
      const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const offset = wrapped ? Math.max(0, header.offsetHeight - controls.offsetHeight - padding - 2) : 0;
      const nextOffset = `${offset}px`;
      if (header.style.getPropertyValue("--toolbar-scroll-offset") !== nextOffset) {
        header.style.setProperty("--toolbar-scroll-offset", nextOffset);
      }
    };
    const scheduleMeasure = () => {
      if (frameId !== null) return;
      frameId = requestAnimationFrame(() => {
        frameId = null;
        measure();
      });
    };
    measure();
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(header);
    observer.observe(brand);
    observer.observe(actions);
    observer.observe(leading);
    void document.fonts.ready.then(scheduleMeasure);
    document.fonts.addEventListener("loadingdone", scheduleMeasure);
    return () => {
      active = false;
      if (frameId !== null) cancelAnimationFrame(frameId);
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", scheduleMeasure);
    };
  }, []);
  return (
    <Toolbar ref={headerRef} className="cv-toolbar app-toolbar-surface">
      <ToolbarTitle />
      <div ref={controlsRef} className="cv-toolbar-controls">
        <div ref={leadingRef} className="order-0 flex shrink-0 items-center gap-1.5 [@media(min-width:960px)_and_(min-height:500px)]:contents">
          <Button ref={libraryTriggerRef} type="button" variant="ghost" size="icon" className="library-trigger" aria-label={t("openLibrary")} title={t("openLibrary")} aria-haspopup="dialog" aria-expanded={libraryOpen} onClick={onOpenLibrary}>
            <Menu />
          </Button>
          {documentId && <WorkspaceJump key={documentId} />}
        </div>
        <ToolbarGroup>
          <ThemeToggle />
          <LocaleSwitcher />
          <GithubMenu />
          <AccountMenu
            session={session}
            cloudStatus={cloudStatus}
            termsStatus={termsStatus}
            supabaseConfigured={supabaseConfigured}
            onOpenAuthModal={onOpenAuthModal}
            onSyncCloud={onSyncCloud}
            onSignOut={onSignOut}
          />
        </ToolbarGroup>
      </div>
    </Toolbar>
  );
}

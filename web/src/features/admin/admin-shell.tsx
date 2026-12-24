"use client";

import Link from "next/link";
import { ArrowLeft, LogOut, UserRoundCheck } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { LocaleSwitcher, ThemeToggle, Toolbar, ToolbarGroup } from "@/components/layout/toolbar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { tabTriggerClassName } from "@/components/ui/tabs";
import { ADMIN_SECTIONS, type AdminSection } from "@/lib/admin/contract";
import type { AdminMessages } from "./messages";
import { adminNavigationPath } from "./navigation";

export function AdminShell({
  locale,
  t,
  section,
  environment,
  accountEmail,
  onSignOut,
  children
}: {
  locale: "zh" | "en";
  t: AdminMessages;
  section?: AdminSection;
  environment?: string | null;
  accountEmail?: string | null;
  onSignOut?: () => void;
  children: ReactNode;
}) {
  const navigationRef = useRef<HTMLElement | null>(null);
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => {
    const navigation = navigationRef.current;
    const link = activeLinkRef.current;
    if (!navigation || !link) return;
    const revealActive = () => {
      const viewport = navigation.getBoundingClientRect();
      const active = link.getBoundingClientRect();
      const style = getComputedStyle(navigation);
      const left = viewport.left + navigation.clientLeft + parseFloat(style.paddingLeft);
      const right = viewport.left + navigation.clientLeft + navigation.clientWidth - parseFloat(style.paddingRight);
      let delta = 0;
      if (active.left < left || active.width > right - left) delta = active.left - left;
      else if (active.right > right) delta = active.right - right;
      if (delta) navigation.scrollLeft = Math.max(0, Math.min(navigation.scrollWidth - navigation.clientWidth, navigation.scrollLeft + delta));
    };
    revealActive();
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(revealActive);
    observer.observe(navigation);
    observer.observe(link);
    return () => observer.disconnect();
  }, [section, locale]);
  const environmentLabel = environment ? `${t.environment}: ${environment}` : undefined;
  const environmentDisplay = environment === "PRODUCTION" ? "PROD" : environment === "PREVIEW" ? "TEST" : environment;

  return <main className="admin-shell h-dvh min-w-0 overflow-x-hidden overflow-y-auto bg-bg text-foreground">
    <div className="admin-shell-inner w-full">
      <div className="admin-header app-toolbar-surface">
        <div className="mx-auto w-full max-w-[1440px]">
          <Toolbar className="admin-toolbar border-0 bg-transparent px-3 shadow-none min-[960px]:px-4">
            <div className="toolbar-brand flex min-w-0 flex-1 items-center gap-2.5">
              {/* The same small site icon is used on the editor and Admin. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.svg" alt="" aria-hidden="true" className="size-8 shrink-0 rounded-lg shadow-xs sm:size-9" />
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-base font-semibold text-foreground">{t.brand}</h1>
                {environment && <span data-environment={environment} aria-label={environmentLabel} title={environmentLabel} className="inline-flex shrink-0 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium leading-none text-foreground-muted">{environmentDisplay}</span>}
              </div>
            </div>
            <ToolbarGroup>
              <ThemeToggle />
              <LocaleSwitcher />
              <Button asChild variant="secondary" size="icon">
                <a href={`/${locale}`} referrerPolicy="no-referrer" aria-label={t.backToEditor} title={t.backToEditor}><ArrowLeft /></a>
              </Button>
              {onSignOut && <DropdownMenu>
                <DropdownMenuTrigger asChild><Button type="button" variant="secondary" size="icon" aria-label={t.account} title={t.account}><UserRoundCheck /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-52 max-w-72">
                  <DropdownMenuLabel className="truncate px-2 py-1.5">{accountEmail || t.account}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem icon={<LogOut className="size-4" />} onSelect={onSignOut}>{t.signOut}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>}
            </ToolbarGroup>
          </Toolbar>
        </div>
        {section && <div className="border-t border-border bg-surface-hover/50 dark:bg-black/30">
          <nav ref={navigationRef} aria-label={t.navigation} className="admin-navigation mx-auto flex w-full max-w-[1440px] min-w-0 gap-1 overflow-x-auto px-3 py-2 min-[960px]:px-4">
            {ADMIN_SECTIONS.map(item => <Link key={item} ref={item === section ? activeLinkRef : undefined} href={adminNavigationPath(locale, item)!} aria-current={section === item ? "page" : undefined} data-state={section === item ? "active" : "inactive"} className={tabTriggerClassName}>{t[item]}</Link>)}
          </nav>
        </div>}
      </div>
      <div className="admin-content mx-auto w-full max-w-[1440px] min-w-0 space-y-4 px-3 py-4 min-[960px]:px-4">{children}</div>
    </div>
  </main>;
}

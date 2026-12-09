"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

export function WorkspaceJump() {
  const t = useTranslations("CvToolbar");
  const [editorAboveViewport, setEditorAboveViewport] = useState(false);
  const [returnPoint, setReturnPoint] = useState<{ top: number; focus: HTMLElement | null } | null>(null);
  const lastEditorFocus = useRef<HTMLElement | null>(null);
  const returning = returnPoint !== null || editorAboveViewport;

  useEffect(() => {
    const editor = document.getElementById("cv-editor");
    if (!editor) return;

    const trackEditorFocus = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) {
        lastEditorFocus.current = event.target;
        setReturnPoint(null);
      }
    };
    const topInset = parseFloat(getComputedStyle(editor).scrollMarginTop) || 0;
    const observer = new IntersectionObserver(([entry]) => {
      setEditorAboveViewport(!entry.isIntersecting && entry.boundingClientRect.bottom <= topInset);
    }, { rootMargin: `${-topInset}px 0px 0px` });
    observer.observe(editor);
    editor.addEventListener("focusin", trackEditorFocus);
    return () => {
      observer.disconnect();
      editor.removeEventListener("focusin", trackEditorFocus);
    };
  }, []);

  function jump() {
    const target = document.getElementById(returning ? "cv-editor" : "cv-preview");
    if (!target) return;

    if (returning) {
      const focus = returnPoint?.focus;
      (focus?.isConnected && focus.getClientRects().length ? focus : target).focus({ preventScroll: true });
      if (returnPoint) window.scrollTo({ top: returnPoint.top, behavior: "instant" });
      else target.scrollIntoView({ block: "start", behavior: "instant" });
      setReturnPoint(null);
    } else {
      setReturnPoint({ top: window.scrollY, focus: lastEditorFocus.current });
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className="px-2 [@media(min-width:960px)_and_(min-height:500px)]:hidden"
      onClick={jump}
    >
      {t(returning ? "returnToEditor" : "viewPreview")}
    </Button>
  );
}

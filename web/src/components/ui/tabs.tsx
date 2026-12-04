"use client";

import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";

import { cn } from "@/lib/utils";

export const Tabs = TabsPrimitive.Root;

// Route links and in-page tabs share their appearance while retaining their
// own navigation semantics. Active route links also set data-state="active".
export const tabTriggerClassName =
  "inline-flex h-8 shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap rounded-md px-2 text-sm font-medium text-foreground-muted outline-none transition-all duration-150 hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:bg-surface data-[state=active]:text-foreground data-[state=active]:shadow-xs data-[state=active]:ring-1 data-[state=active]:ring-border dark:hover:bg-white/[0.06] dark:data-[state=active]:bg-[#1c1c22] dark:data-[state=active]:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_2px_8px_rgba(0,0,0,0.45)] dark:data-[state=active]:ring-white/[0.1]";

export function TabsList({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
  ref?: React.Ref<React.ComponentRef<typeof TabsPrimitive.List>>;
}) {
  const localRef = React.useRef<HTMLDivElement | null>(null);
  const [fade, setFade] = React.useState({ left: false, right: false });

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [ref],
  );

  React.useEffect(() => {
    const node = localRef.current;
    if (!node) return;

    const updateFade = () => {
      const maxScroll = node.scrollWidth - node.clientWidth;
      const nextLeft = maxScroll > 2 && node.scrollLeft > 2;
      const nextRight = maxScroll > 2 && node.scrollLeft < maxScroll - 2;
      setFade((prev) =>
        prev.left === nextLeft && prev.right === nextRight
          ? prev
          : { left: nextLeft, right: nextRight },
      );
    };

    updateFade();
    node.addEventListener("scroll", updateFade, { passive: true });
    const observer =
      typeof ResizeObserver === "function" ? new ResizeObserver(updateFade) : null;
    observer?.observe(node);

    return () => {
      node.removeEventListener("scroll", updateFade);
      observer?.disconnect();
    };
  }, []);

  return (
    <TabsPrimitive.List
      ref={setRefs}
      data-fade-left={String(fade.left)}
      data-fade-right={String(fade.right)}
      className={cn(
        "tabs-scroll-strip flex w-full items-center gap-0.5 overflow-x-auto border-b border-border bg-surface-hover/60 px-2.5 py-2 dark:bg-black/25",
        className,
      )}
      {...props}
    />
  );
}

export function TabsTrigger({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
  ref?: React.Ref<React.ComponentRef<typeof TabsPrimitive.Trigger>>;
}) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        tabTriggerClassName,
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> & {
  ref?: React.Ref<React.ComponentRef<typeof TabsPrimitive.Content>>;
}) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn("p-4 outline-none", className)}
      {...props}
    />
  );
}

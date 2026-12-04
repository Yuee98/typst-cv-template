import * as React from "react";

import { cn } from "@/lib/utils";

export function Textarea({
  className,
  ref,
  ...props
}: React.ComponentProps<"textarea"> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "min-h-20 w-full resize-y rounded-md border border-border bg-surface px-3 py-2 text-sm leading-6 text-foreground shadow-2xs outline-none transition-colors placeholder:text-foreground-subtle hover:border-border-strong focus:border-border-strong focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.08] dark:bg-[#09090c] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)] dark:hover:border-white/[0.15] dark:focus:border-white/[0.24] dark:focus:bg-[#0b0b0f]",
        className,
      )}
      {...props}
    />
  );
}
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-md border px-3 text-sm font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[focus-visible-suppressed]:focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-accent bg-accent text-accent-foreground shadow-xs hover:border-accent-hover hover:bg-accent-hover",
        secondary:
          "border-border bg-surface text-foreground shadow-2xs hover:border-border-strong hover:bg-surface-hover dark:border-white/[0.09] dark:bg-white/[0.045] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] dark:hover:border-white/[0.16] dark:hover:bg-white/[0.09]",
        ghost:
          "border-transparent bg-transparent text-foreground-muted hover:bg-surface-hover hover:text-foreground dark:hover:bg-white/[0.07]",
        destructive:
          "border-danger-border bg-danger-soft text-danger-foreground hover:bg-danger/15",
      },
      size: {
        default: "h-9 px-3",
        sm: "h-8 px-2.5 text-xs",
        icon: "size-8 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ref,
  ...props
}: ButtonProps & { ref?: React.Ref<HTMLButtonElement> }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
}
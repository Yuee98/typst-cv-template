import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-md border px-3 text-sm font-medium transition-all duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[focus-visible-suppressed]:focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-accent bg-accent text-accent-foreground shadow-xs hover:border-accent-hover hover:bg-accent-hover",
        secondary:
          "border-(color:--button-secondary-border) bg-(--button-secondary-bg) text-foreground shadow-(--button-secondary-shadow) hover:border-(color:--button-secondary-hover-border) hover:bg-(--button-secondary-hover-bg)",
        ghost:
          "border-transparent bg-transparent text-foreground-muted hover:bg-(--button-ghost-hover-bg) hover:text-foreground",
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

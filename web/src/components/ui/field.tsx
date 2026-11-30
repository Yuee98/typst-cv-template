import type { ReactNode } from "react";

type FieldProps = {
  label: string;
  htmlFor?: string;
  children: ReactNode;
};

export function Field({ label, htmlFor, children }: FieldProps) {
  if (htmlFor) {
    return (
      <div className="space-y-1.5">
        <label htmlFor={htmlFor} className="block text-xs font-medium text-foreground-muted">
          {label}
        </label>
        {children}
      </div>
    );
  }
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-foreground-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 md:grid-cols-2">{children}</div>;
}
import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <main className="cv-app-shell relative bg-bg text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-48 -left-40 size-[64rem] rounded-full bg-sky-400/[0.15] blur-[128px] dark:-top-72 dark:left-1/2 dark:h-[34rem] dark:w-[76rem] dark:-translate-x-1/2 dark:bg-indigo-300/[0.075] dark:blur-[140px]" />
        <div className="absolute -bottom-56 -right-40 size-[64rem] rounded-full bg-violet-400/[0.13] blur-[128px] dark:-top-40 dark:-left-32 dark:bottom-auto dark:right-auto dark:size-[42rem] dark:bg-sky-400/[0.045] dark:blur-[130px]" />
      </div>
      <div className="cv-app-shell-inner relative flex w-full flex-col gap-3 pb-4 min-[960px]:gap-4">
        {children}
      </div>
    </main>
  );
}

export function Workspace({
  library,
  editor,
  preview,
  previewExpanded = false,
}: {
  library?: ReactNode;
  editor: ReactNode;
  preview: ReactNode;
  previewExpanded?: boolean;
}) {
  return (
    <div className="workspace flex min-w-0 gap-4" data-preview-expanded={previewExpanded}>
      {library}
      <div className="workspace-panes flex min-w-0 flex-1 flex-wrap gap-4">
        <div id="cv-editor" tabIndex={-1} className="editor-column min-w-0 outline-none">{editor}</div>
        <div id="cv-preview" tabIndex={-1} className="preview-column min-w-0 outline-none">{preview}</div>
      </div>
    </div>
  );
}

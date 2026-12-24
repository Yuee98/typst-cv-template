// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PREVIEW_DOCK_QUERY, ResponsivePreview } from "./responsive-preview";
import styles from "./responsive-preview.module.css";

const media = {
  matches: false,
  listeners: new Set<() => void>(),
  change(value: boolean) {
    this.matches = value;
    this.listeners.forEach((listener) => listener());
  },
};

beforeEach(() => {
  media.matches = false;
  media.listeners.clear();
  vi.stubGlobal("matchMedia", vi.fn((query: string) => ({
    media: query,
    get matches() { return media.matches; },
    addEventListener: (_event: string, listener: () => void) => media.listeners.add(listener),
    removeEventListener: (_event: string, listener: () => void) => media.listeners.delete(listener),
  })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function reportBrowserAnimations(reducedMotion = false) {
  const computedStyle = window.getComputedStyle.bind(window);
  vi.stubGlobal("getComputedStyle", (element: Element) => {
    const computed = computedStyle(element);
    const drawer = element.classList.contains(styles.drawer);
    if (!drawer && !element.classList.contains(styles.overlay)) return computed;
    return new Proxy(computed, {
      get(target, property) {
        if (property === "animationName") {
          return reducedMotion ? "none" : `${drawer ? "slide" : "fade"}-${element.getAttribute("data-state") === "closed" ? "out" : "in"}`;
        }
        return Reflect.get(target, property, target);
      },
    });
  });
}

function endAnimation(element: Element, animationName: string) {
  const event = new Event("animationend", { bubbles: true });
  Object.defineProperty(event, "animationName", { value: animationName });
  fireEvent(element, event);
}

function Harness({ initialOpen = false, initialFullscreen = false }: { initialOpen?: boolean; initialFullscreen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const [fullscreen, setFullscreen] = useState(initialFullscreen);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return <>
    <button ref={triggerRef} onClick={() => setOpen(true)}>Open preview</button>
    <input aria-label="Editor draft" defaultValue="Unsaved editor content" />
    <output data-testid="state">{`${open}:${fullscreen}`}</output>
    <ResponsivePreview
      open={open}
      onOpenChange={setOpen}
      fullscreen={fullscreen}
      onFullscreenChange={setFullscreen}
      triggerRef={triggerRef}
      title="Preview"
      printContent={<span>Print mirror</span>}
    >
      {({ docked, fullscreen: isFullscreen }) => (
        <section aria-label="Preview pane">
          <span>{docked ? "Docked preview" : isFullscreen ? "Fullscreen drawer preview" : "Drawer preview"}</span>
          {!docked && (
            <>
              <button onClick={() => setFullscreen((value) => !value)}>Toggle fullscreen</button>
              <button onClick={() => setOpen(false)}>Close preview</button>
            </>
          )}
        </section>
      )}
    </ResponsivePreview>
  </>;
}

describe("ResponsivePreview", () => {
  it("uses a deterministic closed drawer shell during SSR even on a docked browser", () => {
    media.matches = true;
    const html = renderToString(<Harness />);
    expect(html).toContain('data-docked="false"');
    expect(html).not.toContain("Docked preview");
    expect(html).not.toContain('role="dialog"');
    expect(window.matchMedia).not.toHaveBeenCalled();
  });

  it("switches between docked preview and right drawer without replacing the editor node", async () => {
    media.matches = true;
    const view = render(<Harness />);
    expect(window.matchMedia).toHaveBeenCalledWith(PREVIEW_DOCK_QUERY);
    expect(screen.getByText("Docked preview")).toBeTruthy();
    const editor = screen.getByLabelText("Editor draft") as HTMLInputElement;
    fireEvent.change(editor, { target: { value: "Edited value" } });

    act(() => media.change(false));
    expect(screen.queryByText("Docked preview")).toBeNull();
    expect(screen.getByText("Print mirror")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Open preview" }));
    const dialog = await screen.findByRole("dialog", { name: "Preview" });
    expect(dialog.getAttribute("data-fullscreen")).toBe("false");
    expect(screen.getByText("Drawer preview")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Toggle fullscreen" }));
    expect(dialog.getAttribute("data-fullscreen")).toBe("true");
    expect(screen.getByText("Fullscreen drawer preview")).toBeTruthy();

    expect(view.container.querySelector('input[aria-label="Editor draft"]')).toBe(editor);
    expect(editor.value).toBe("Edited value");
  });

  it("closes via Escape or close button and restores focus to the preview trigger", async () => {
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Open preview" });
    fireEvent.click(trigger);
    await screen.findByRole("dialog", { name: "Preview" });
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));

    fireEvent.click(trigger);
    await screen.findByRole("dialog", { name: "Preview" });
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("closes drawer and resets fullscreen when growing into docked layout", async () => {
    render(<Harness initialOpen initialFullscreen />);
    await screen.findByRole("dialog", { name: "Preview" });
    act(() => media.change(true));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Docked preview")).toBeTruthy();
    expect(screen.getByTestId("state").textContent).toBe("false:false");
  });

  it("retains the drawer and overlay through exit animations and unmounts immediately under reduced motion", async () => {
    reportBrowserAnimations();
    render(<Harness initialOpen />);
    const drawer = await screen.findByRole("dialog", { name: "Preview" });
    const overlay = document.querySelector("[data-preview-overlay]")!;
    expect(overlay.className).not.toContain("backdrop-blur");
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    expect(drawer.getAttribute("data-state")).toBe("closed");
    expect(drawer.isConnected).toBe(true);
    act(() => { endAnimation(drawer, "slide-out"); endAnimation(overlay, "fade-out"); });
    await waitFor(() => expect(drawer.isConnected).toBe(false));

    cleanup();
    reportBrowserAnimations(true);
    render(<Harness initialOpen />);
    const reducedDrawer = await screen.findByRole("dialog", { name: "Preview" });
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    await waitFor(() => expect(reducedDrawer.isConnected).toBe(false));
  });
});

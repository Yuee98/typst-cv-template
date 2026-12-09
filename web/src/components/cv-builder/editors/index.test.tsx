// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_SECTION_ORDER, ORDERED_SECTION_IDS, type CvData, type CvSectionId } from "@/lib/cv/schema";

import messages from "../../../../messages/en.json";
import { PolishEntryProvider } from "../polish/polish-entry-context";
import type { PolishScope } from "../polish/scope-builder";
import { CvEditor } from "./index";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

function makeCvData(): CvData {
  const bullet = (body: string) => ({ body });
  return {
    schemaVersion: 7,
    typstLang: "zh",
    sectionOrder: [...DEFAULT_SECTION_ORDER],
    header: { name: "张三", subtitle: "", email: "", phone: "", selfName: "" },
    sectionTitles: Object.fromEntries(
      ORDERED_SECTION_IDS.map((id) => [
        id,
        { title: `${id} title`, isDisplay: true, pageBreakBefore: false },
      ]),
    ) as CvData["sectionTitles"],
    profile: [bullet("五年后端开发经验，专注高并发分布式系统。")],
    skills: [{ label: "编程语言", body: "TypeScript、Go、Rust，熟悉函数式编程范式。" }],
    experience: [
      {
        org: "Example Corp",
        date: "2020-2024",
        projects: [
          {
            title: "Platform",
            detail: "Core services",
            date: "2020-2024",
            bullets: [bullet("Built and operated the core platform services at scale.")],
          },
        ],
      },
    ],
    education: [],
    research: [],
    publications: [],
    additional: [],
  };
}

function Wrapper({
  form,
  documentId,
  withPolishEntry,
  requestPolish,
}: {
  form: UseFormReturn<CvData>;
  documentId?: string;
  withPolishEntry: boolean;
  requestPolish: (scope: PolishScope) => void;
}) {
  const content = <CvEditor documentId={documentId} />;
  return (
    <NextIntlClientProvider locale="en" messages={messages}>
      <FormProvider {...form}>
        {withPolishEntry ? (
          <PolishEntryProvider value={{ requestPolish }}>{content}</PolishEntryProvider>
        ) : (
          content
        )}
      </FormProvider>
    </NextIntlClientProvider>
  );
}

function Harness({
  documentId,
  withPolishEntry,
  requestPolish = vi.fn(),
}: {
  documentId?: string;
  withPolishEntry: boolean;
  requestPolish?: (scope: PolishScope) => void;
}) {
  const form = useForm<CvData>({ defaultValues: makeCvData() });
  return <Wrapper form={form} documentId={documentId} withPolishEntry={withPolishEntry} requestPolish={requestPolish} />;
}

function openSection(section: CvSectionId): void {
  // SortableSectionTab overrides the accessible name with the drag hint.
  const tab = screen.getByRole("tab", {
    name: messages.Editors.aria.dragSection.replace("{label}", messages.Editors.tabs[section]),
  });
  fireEvent.mouseDown(tab, { button: 0 });
  fireEvent.click(tab);
}

function sectionHeaderControls() {
  return screen.getByRole("checkbox", { name: messages.Editors.Shared.show }).closest("label")?.parentElement;
}

describe("CvEditor tab navigation", () => {
  it("selects a section through the narrow-layout menu", async () => {
    render(<Harness withPolishEntry={false} />);
    fireEvent.keyDown(screen.getByRole("button", { name: messages.Editors.chooseSection }), { key: "ArrowDown" });

    const settings = await screen.findByRole("menuitem", { name: messages.Editors.tabs.settings });
    fireEvent.click(settings);

    expect(screen.getByRole("tab", { name: messages.Editors.tabs.settings }).getAttribute("aria-selected")).toBe("true");
  });

  it("restores a visited panel's position and expanded cards within the same document", () => {
    const { container, rerender } = render(<Harness documentId="first" withPolishEntry={false} />);
    const scroller = container.querySelector(".editor-scroll")!;
    openSection("experience");
    fireEvent.click(screen.getByRole("button", { name: "Example Corp" }));
    fireEvent.click(screen.getByRole("button", { name: "Core services" }));
    scroller.scrollTop = 350;

    openSection("skills");
    expect(scroller.scrollTop).toBe(0);
    expect(screen.queryByRole("button", { name: "Example Corp" })).toBeNull();

    openSection("experience");
    expect(scroller.scrollTop).toBe(350);
    expect(screen.getByRole("button", { name: "Core services" }).getAttribute("aria-expanded")).toBe("true");

    rerender(<Harness documentId="second" withPolishEntry={false} />);
    expect(scroller.scrollTop).toBe(0);
    expect(screen.getByRole("button", { name: "Example Corp" }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("CvEditor section headers and the AI entry flag", () => {
  it("flag off: the controls only contain the checkboxes", () => {
    vi.stubEnv("NEXT_PUBLIC_AI_POLISH_ENABLED", "");
    render(<Harness withPolishEntry={true} />);
    openSection("profile");

    expect(sectionHeaderControls()?.children).toHaveLength(2);
    expect(screen.queryByRole("button", { name: messages.PolishEntry.entry })).toBeNull();
  });

  it("flag on: reserves the same action space in publications without an entry button", () => {
    vi.stubEnv("NEXT_PUBLIC_AI_POLISH_ENABLED", "true");
    render(<Harness withPolishEntry={true} />);
    openSection("profile");

    expect(sectionHeaderControls()?.children).toHaveLength(3);
    const actionSlot = sectionHeaderControls()?.lastElementChild;
    expect(actionSlot).toBe(screen.getByRole("button", { name: messages.PolishEntry.entry }).parentElement);

    openSection("publications");

    expect(sectionHeaderControls()?.children).toHaveLength(3);
    const emptySlot = sectionHeaderControls()?.lastElementChild;
    expect(emptySlot?.className).toBe(actionSlot?.className);
    expect(emptySlot?.childNodes).toHaveLength(0);
    expect(screen.queryByRole("button", { name: messages.PolishEntry.entry })).toBeNull();
  });

  it("flag on: company action dispatches the explicit group scope", () => {
    vi.stubEnv("NEXT_PUBLIC_AI_POLISH_ENABLED", "true");
    const requestPolish = vi.fn();
    render(<Harness withPolishEntry={true} requestPolish={requestPolish} />);
    openSection("experience");

    fireEvent.click(screen.getByRole("button", { name: messages.PolishEntry.group }));
    expect(requestPolish).toHaveBeenCalledWith({
      sectionId: "experience",
      granularity: "group",
      groupId: "0",
    });
  });
});

describe("CvEditor deletion confirmations", () => {
  it("keeps a text item until inline confirmation and restores focus on cancel", async () => {
    render(<Harness withPolishEntry={false} />);
    openSection("profile");

    const removeLabel = messages.Editors.TextItems.removeAria;
    const removeButton = () => screen.getByRole("button", { name: removeLabel });
    fireEvent.click(removeButton());

    const group = screen.getByRole("group", { name: removeLabel });
    const cancel = within(group).getByRole("button", { name: messages.Editors.RemoveItem.cancel });
    expect(document.activeElement).toBe(cancel);
    expect(screen.getByDisplayValue("五年后端开发经验，专注高并发分布式系统。")).toBeTruthy();

    fireEvent.keyDown(cancel, { key: "Escape" });
    expect(document.activeElement).toBe(removeButton());
    expect(screen.getByDisplayValue("五年后端开发经验，专注高并发分布式系统。")).toBeTruthy();

    fireEvent.click(removeButton());
    fireEvent.click(screen.getByRole("button", { name: messages.Editors.RemoveItem.confirm }));
    expect(screen.queryByRole("textbox", { name: "" })).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: messages.Editors.TextItems.add })));
  });

  it("names the experience and its nested content before deleting it", async () => {
    render(<Harness withPolishEntry={false} />);
    openSection("experience");
    fireEvent.click(screen.getByRole("button", { name: "Example Corp" }));

    const remove = screen.getByRole("button", { name: messages.Editors.Experience.removeCompany });
    const dialog = () => screen.getByRole("dialog", { name: messages.Editors.Experience.removeCompany });
    fireEvent.click(remove);

    expect(within(dialog()).getByText("Delete “Example Corp” and all its projects and bullet points?")).toBeTruthy();
    const cancel = within(dialog()).getByRole("button", { name: messages.Editors.RemoveItem.cancel });
    await waitFor(() => expect(document.activeElement).toBe(cancel));
    fireEvent.click(cancel);
    await waitFor(() => expect(document.activeElement).toBe(remove));
    expect(screen.getByDisplayValue("Example Corp")).toBeTruthy();

    fireEvent.click(remove);
    fireEvent.click(within(dialog()).getByRole("button", { name: messages.Editors.RemoveItem.confirm }));
    expect(screen.queryByDisplayValue("Example Corp")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(
      screen.getByRole("button", { name: messages.Editors.Experience.addCompany }),
    ));
  });

  it("focuses the previous experience when deleting the last row leaves one row", async () => {
    render(<Harness withPolishEntry={false} />);
    openSection("experience");
    fireEvent.click(screen.getByRole("button", { name: messages.Editors.Experience.addCompany }));
    fireEvent.click(screen.getByRole("button", { name: "Experience 2" }));
    fireEvent.click(screen.getByRole("button", { name: messages.Editors.Experience.removeCompany }));

    const dialog = screen.getByRole("dialog", { name: messages.Editors.Experience.removeCompany });
    fireEvent.click(within(dialog).getByRole("button", { name: messages.Editors.RemoveItem.confirm }));

    expect(screen.queryByRole("button", { name: "Experience 2" })).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Example Corp" })));
  });
});

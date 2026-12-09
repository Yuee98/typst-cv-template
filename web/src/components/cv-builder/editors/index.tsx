"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import { Check, ChevronDown } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Panel } from "@/components/ui/panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DEFAULT_SECTION_ORDER,
  normalizeSectionOrder,
  type CvData,
  type CvSectionId,
} from "@/lib/cv/schema";

import { buildSectionTabs, type SectionTab } from "./section-content";
import { reorderSectionOrder, writeSectionOrder } from "./section-order";
import { SortableSectionTab } from "./sortable-section-tab";
import { HeaderEditor } from "./header-editor";
import { FontSettingsEditor } from "./settings-editor";
import { isAiPolishUiEnabled } from "../polish/polish-entry";
import styles from "./editor-tabs.module.css";

type EditorTabId = "header" | "settings" | CvSectionId;

export function CvEditor({ actions, documentId, documentName }: {
  actions?: ReactNode;
  documentId?: string;
  documentName?: string;
}) {
  const t = useTranslations("Editors");
  const polishUiEnabled = isAiPolishUiEnabled();
  const sectionTabs = buildSectionTabs(t, polishUiEnabled);
  const sectionTabById = new Map(sectionTabs.map((tab) => [tab.id, tab]));

  const { control, setValue } = useFormContext<CvData>();
  const watchedSectionOrder = useWatch({ control, name: "sectionOrder" });
  const sectionOrder = useMemo(
    () => normalizeSectionOrder(watchedSectionOrder ?? DEFAULT_SECTION_ORDER),
    [watchedSectionOrder],
  );
  const orderedSectionTabs = sectionOrder
    .map((sectionId) => sectionTabById.get(sectionId))
    .filter((tab): tab is SectionTab => Boolean(tab));
  const [activeTab, setActiveTab] = useState<EditorTabId>("header");
  const [visitedTabs, setVisitedTabs] = useState(() => new Set<EditorTabId>(["header"]));
  const [draggingSectionTabId, setDraggingSectionTabId] = useState<CvSectionId | null>(null);
  const editorScrollRef = useRef<HTMLDivElement>(null);
  const tablistRef = useRef<HTMLDivElement>(null);
  const scrollDocumentRef = useRef(documentId);
  const scrollPositions = useRef(new Map<EditorTabId, number>());
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useLayoutEffect(() => {
    if (scrollDocumentRef.current !== documentId) {
      scrollPositions.current.clear();
      scrollDocumentRef.current = documentId;
    }
    if (editorScrollRef.current) {
      editorScrollRef.current.scrollTop = scrollPositions.current.get(activeTab) ?? 0;
    }

    const tablist = tablistRef.current;
    const selected = tablist?.querySelector('[role="tab"][aria-selected="true"]');
    if (tablist && selected && tablist.scrollWidth > tablist.clientWidth) {
      const bounds = tablist.getBoundingClientRect();
      const tab = selected.getBoundingClientRect();
      // Match the tab strip's fade so the selected label lands in the readable area.
      const fadeWidth = 36;
      if (tab.left < bounds.left + fadeWidth) tablist.scrollLeft += tab.left - bounds.left - fadeWidth;
      else if (tab.right > bounds.right - fadeWidth) tablist.scrollLeft += tab.right - bounds.right + fadeWidth;
    }
  }, [activeTab, documentId]);

  function changeTab(tab: EditorTabId) {
    if (tab === activeTab) return;
    if (editorScrollRef.current) {
      scrollPositions.current.set(activeTab, editorScrollRef.current.scrollTop);
    }
    setVisitedTabs(visited => visited.has(tab) ? visited : new Set([...visited, tab]));
    setActiveTab(tab);
  }

  function moveSectionTab(activeId: string, overId: string) {
    const nextOrder = reorderSectionOrder(sectionOrder, activeId, overId);
    if (!nextOrder) return;

    writeSectionOrder(setValue, nextOrder);
  }

  function handleDragStart(event: DragStartEvent) {
    const activeId = String(event.active.id) as CvSectionId;
    if (sectionOrder.includes(activeId)) {
      setDraggingSectionTabId(activeId);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    setDraggingSectionTabId(null);

    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    moveSectionTab(String(active.id), String(over.id));
  }

  function handleDragCancel() {
    setDraggingSectionTabId(null);
  }

  const tabChoices = [
    { id: "header" as const, label: t("tabs.header") },
    ...orderedSectionTabs,
    { id: "settings" as const, label: t("tabs.settings") },
  ];

  function tabPanelProps(tab: EditorTabId) {
    return {
      value: tab,
      hidden: tab !== activeTab,
      // Use Radix's normal mount behavior until a tab has first been visited.
      forceMount: visitedTabs.has(tab) ? true as const : undefined,
      className: styles.tabPanel,
    };
  }

  return (
    <Panel title={documentName || t("title")} actions={actions} className="editor-pane flex h-full min-h-0 flex-col overflow-hidden [&>div:first-child>h2]:min-w-0 [&>div:first-child>h2]:truncate">
      <Tabs
        value={activeTab}
        onValueChange={(value) => changeTab(value as EditorTabId)}
        className="editor-tabs flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-w-0 shrink-0 items-center border-b border-border bg-surface-hover/60 dark:bg-black/25">
          <TabsList ref={tablistRef} className="min-w-0 flex-1 border-b-0 bg-transparent dark:bg-transparent">
            <TabsTrigger value="header">{t("tabs.header")}</TabsTrigger>
            <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-border" />
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
            >
              <SortableContext items={sectionOrder} strategy={horizontalListSortingStrategy}>
                {orderedSectionTabs.map((tab) => (
                  <SortableSectionTab
                    key={tab.id}
                    id={tab.id}
                    label={tab.label}
                    keyboardDragActive={draggingSectionTabId === tab.id}
                  />
                ))}
              </SortableContext>
            </DndContext>
            <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-border" />
            <TabsTrigger value="settings">{t("tabs.settings")}</TabsTrigger>
          </TabsList>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="mr-2 shrink-0 gap-1 px-2 sm:hidden [&_svg]:size-3.5">
                {t("chooseSection")}
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-[var(--radix-dropdown-menu-content-available-height)] sm:hidden">
              {tabChoices.map(tab => (
                <DropdownMenuItem
                  key={tab.id}
                  aria-current={activeTab === tab.id ? "true" : undefined}
                  icon={activeTab === tab.id ? <Check aria-hidden="true" /> : <span className="size-4" />}
                  onSelect={() => changeTab(tab.id)}
                >
                  {tab.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div ref={editorScrollRef} className="editor-scroll min-h-0 flex-1 overflow-auto [scrollbar-gutter:stable]">
          <TabsContent key={`${documentId}:header`} {...tabPanelProps("header")}>
            <HeaderEditor />
          </TabsContent>
          {sectionTabs.map((tab) => (
            <TabsContent key={`${documentId}:${tab.id}`} {...tabPanelProps(tab.id)}>
              {tab.content}
            </TabsContent>
          ))}
          <TabsContent key={`${documentId}:settings`} {...tabPanelProps("settings")}>
            <FontSettingsEditor />
          </TabsContent>
        </div>
      </Tabs>
    </Panel>
  );
}

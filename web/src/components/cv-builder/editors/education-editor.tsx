"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";

import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field, FieldGrid } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SortableAccordionList } from "@/components/ui/sortable-list";
import type { CvData, CvSectionId } from "@/lib/cv/schema";

import { PolishEntryButton } from "../polish/polish-entry-button";
import { BulletEditor } from "./text-items-editor";
import { RemoveItemButton } from "./remove-item-button";
import { fieldPath, resumeEntryItem, useCvFieldArray, WatchedTitle } from "./shared";

export function ResumeEntriesEditor({
  name,
  addLabel,
  polishSectionId,
}: {
  name: string;
  addLabel: string;
  /**
   * The section this list belongs to: enables the entry-granularity AI
   * button on each accordion row and item-granularity buttons on bullets
   * (visibility still gated by flag + matrix).
   */
  polishSectionId?: CvSectionId;
}) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors.Education");
  const { fields, append, remove, move, addButtonRef, setItemFocusTarget, focusAfterRemoval } = useCvFieldArray(name);

  return (
    <div className="space-y-3">
      <SortableAccordionList
        items={fields}
        getId={(field) => field.id}
        onMove={move}
        className="rounded-lg border border-border bg-surface px-3.5 dark:bg-white/[0.02]"
        handleLabel={t("reorder")}
        renderItem={({ item: field, index, dragHandle }) => (
          <AccordionItem value={field.id}>
            <div className="flex items-center gap-1">
              {dragHandle}
              <AccordionTrigger ref={element => setItemFocusTarget(field.id, element)}>
                <WatchedTitle name={`${name}.${index}.org`} fallback={t("fallback", { index: index + 1 })} />
              </AccordionTrigger>
              {polishSectionId && (
                <PolishEntryButton
                  scope={{ sectionId: polishSectionId, granularity: "entry", entryId: `${index}` }}
                />
              )}
            </div>
            <AccordionContent>
              <div className="space-y-3">
                <FieldGrid>
                  <Field label={t("organization")}>
                    <Input {...register(fieldPath(`${name}.${index}.org`))} />
                  </Field>
                  <Field label={t("date")}>
                    <Input {...register(fieldPath(`${name}.${index}.date`))} />
                  </Field>
                  <Field label={t("title")}>
                    <Input {...register(fieldPath(`${name}.${index}.title`))} />
                  </Field>
                  <Field label={t("detail")}>
                    <Input {...register(fieldPath(`${name}.${index}.detail`))} />
                  </Field>
                </FieldGrid>
                <BulletEditor
                  name={`${name}.${index}.bullets`}
                  polish={
                    polishSectionId
                      ? { sectionId: polishSectionId, entryId: `${index}` }
                      : undefined
                  }
                />
                <div className="flex justify-end border-t border-border/60 pt-2.5">
                  <RemoveItemButton
                    label={t("remove")}
                    onRemove={() => remove(index)}
                    focusAfterRemove={() => focusAfterRemoval(index)}
                    confirmation={{
                      nameFields: [fieldPath(`${name}.${index}.org`), fieldPath(`${name}.${index}.title`)],
                      fallback: t("fallback", { index: index + 1 }),
                      impact: "withBullets",
                    }}
                  />
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      />
      <Button
        ref={addButtonRef}
        type="button"
        variant="secondary"
        className="border-dashed border-border-strong/80 bg-transparent text-foreground-muted shadow-none hover:bg-surface-hover hover:text-foreground"
        onClick={() => append(resumeEntryItem() as never)}
      >
        <Plus />
        {addLabel}
      </Button>
    </div>
  );
}

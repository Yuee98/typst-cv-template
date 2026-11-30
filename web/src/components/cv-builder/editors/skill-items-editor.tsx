"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";

import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SortableAccordionList } from "@/components/ui/sortable-list";
import { Textarea } from "@/components/ui/textarea";
import type { CvData } from "@/lib/cv/schema";

import { polishItemId, type PolishItemScopeBase } from "../polish/polish-entry";
import { PolishItemEntryButton } from "../polish/polish-entry-button";
import { fieldPath, skillItem, useCvFieldArray, WatchedTitle } from "./shared";

export function SkillItemsEditor({
  name,
  addLabel,
  polish,
}: {
  name: string;
  addLabel: string;
  /**
   * Item-granularity polish entry: when set, every item's trigger row gets
   * an AI button scoped to that item's body (visibility still gated by
   * flag + matrix).
   */
  polish?: PolishItemScopeBase;
}) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors.Skills");
  const { fields, append, remove, move } = useCvFieldArray(name);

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
              <AccordionTrigger>
                <WatchedTitle name={`${name}.${index}.label`} fallback={t("fallback", { index: index + 1 })} />
              </AccordionTrigger>
              {polish && (
                <PolishItemEntryButton
                  textPath={`${name}.${index}.body`}
                  scope={{
                    sectionId: polish.sectionId,
                    granularity: "item",
                    itemId: polishItemId(polish.entryId, index),
                  }}
                />
              )}
            </div>
            <AccordionContent>
              <div className="space-y-3">
                <Field label={t("label")}>
                  <Input {...register(fieldPath(`${name}.${index}.label`))} />
                </Field>
                <Field label={t("body")}>
                  <Textarea {...register(fieldPath(`${name}.${index}.body`))} />
                </Field>
                <div className="flex justify-end border-t border-border/60 pt-2.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-foreground-muted hover:border-danger-border hover:bg-danger-soft hover:text-danger-foreground"
                    onClick={() => remove(index)}
                  >
                    <Trash2 />
                    {t("remove")}
                  </Button>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      />
      <Button
        type="button"
        variant="secondary"
        className="border-dashed border-border-strong/80 bg-transparent text-foreground-muted shadow-none hover:bg-surface-hover hover:text-foreground"
        onClick={() => append(skillItem() as never)}
      >
        <Plus />
        {addLabel}
      </Button>
    </div>
  );
}

"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { SortableList } from "@/components/ui/sortable-list";
import { Textarea } from "@/components/ui/textarea";
import type { CvData } from "@/lib/cv/schema";

import { polishItemId, type PolishItemScopeBase } from "../polish/polish-entry";
import { PolishItemEntryButton } from "../polish/polish-entry-button";
import { RemoveItemButton } from "./remove-item-button";
import { fieldPath, textItem, useCvFieldArray } from "./shared";

export function TextItemsEditor({
  name,
  addLabel,
  polish,
}: {
  name: string;
  addLabel: string;
  /**
   * Item-granularity polish entry: when set, every item row gets an AI
   * button scoped to that item (visibility still gated by flag + matrix).
   */
  polish?: PolishItemScopeBase;
}) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors");
  const { fields, append, remove, move, addButtonRef, setItemFocusTarget, focusAfterRemoval } = useCvFieldArray(name);

  return (
    <div className="space-y-3">
      <SortableList
        items={fields}
        getId={(field) => field.id}
        onMove={move}
        className="space-y-3"
        handleLabel={t("TextItems.reorder")}
        renderItem={({ item: field, index, dragHandle }) => (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {dragHandle}
              <span ref={element => setItemFocusTarget(field.id, element)} tabIndex={-1} className="text-xs font-medium text-foreground-muted">
                {t("TextItems.itemLabel", { index: index + 1 })}
              </span>
              <div className="ml-auto flex items-center gap-1">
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
                <RemoveItemButton
                  label={t("TextItems.removeAria")}
                  onRemove={() => remove(index)}
                  focusAfterRemove={() => focusAfterRemoval(index)}
                  iconOnly
                />
              </div>
            </div>
            <Textarea {...register(fieldPath(`${name}.${index}.body`))} />
          </div>
        )}
      />
      <Button
        ref={addButtonRef}
        type="button"
        variant="secondary"
        size="sm"
        className="border-dashed border-border-strong/80 bg-transparent text-foreground-muted shadow-none hover:bg-surface-hover hover:text-foreground"
        onClick={() => append(textItem() as never)}
      >
        <Plus />
        {addLabel}
      </Button>
    </div>
  );
}

export function BulletEditor({ name, polish }: { name: string; polish?: PolishItemScopeBase }) {
  const t = useTranslations("Editors");
  return <TextItemsEditor name={name} addLabel={t("Bullets.add")} polish={polish} />;
}

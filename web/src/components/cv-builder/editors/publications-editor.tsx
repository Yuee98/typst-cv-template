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
import { Field, FieldGrid } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SortableAccordionList } from "@/components/ui/sortable-list";
import type { CvData } from "@/lib/cv/schema";

import { fieldPath, publicationItem, useCvFieldArray, WatchedTitle } from "./shared";

export function PublicationsEditor({ name }: { name: string }) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors.Publications");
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
                <WatchedTitle
                  name={`${name}.${index}.title`}
                  fallback={t("fallback", { index: index + 1 })}
                />
              </AccordionTrigger>
            </div>
            <AccordionContent>
              <div className="space-y-3">
                <Field label={t("authors")}>
                  <Input
                    placeholder={t("authorsPlaceholder")}
                    {...register(fieldPath(`${name}.${index}.authors`))}
                  />
                </Field>
                <Field label={t("title")}>
                  <Input {...register(fieldPath(`${name}.${index}.title`))} />
                </Field>
                <FieldGrid>
                  <Field label={t("venue")}>
                    <Input
                      placeholder={t("venuePlaceholder")}
                      {...register(fieldPath(`${name}.${index}.venue`))}
                    />
                  </Field>
                  <Field label={t("year")}>
                    <Input {...register(fieldPath(`${name}.${index}.year`))} />
                  </Field>
                </FieldGrid>
                <Field label={t("url")}>
                  <Input
                    placeholder={t("urlPlaceholder")}
                    {...register(fieldPath(`${name}.${index}.url`))}
                  />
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
        onClick={() => append(publicationItem() as never)}
      >
        <Plus />
        {t("add")}
      </Button>
    </div>
  );
}

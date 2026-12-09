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
import type { CvData } from "@/lib/cv/schema";

import { PolishEntryButton } from "../polish/polish-entry-button";
import { RemoveItemButton } from "./remove-item-button";
import { BulletEditor } from "./text-items-editor";
import { companyItem, fieldPath, projectItem, useCvFieldArray, WatchedTitle } from "./shared";

function ProjectEditor({
  companyIndex,
  projectIndex,
}: {
  companyIndex: number;
  projectIndex: number;
}) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors.Experience");
  const base = `experience.${companyIndex}.projects.${projectIndex}`;

  return (
    <div className="grid gap-3 pt-1">
      <FieldGrid>
        <Field label={t("projectTitle")}>
          <Input {...register(fieldPath(`${base}.title`))} />
        </Field>
        <Field label={t("projectDetail")}>
          <Input {...register(fieldPath(`${base}.detail`))} />
        </Field>
        <Field label={t("projectDate")}>
          <Input {...register(fieldPath(`${base}.date`))} />
        </Field>
      </FieldGrid>
      <BulletEditor
        name={`${base}.bullets`}
        polish={{ sectionId: "experience", entryId: `${companyIndex}.${projectIndex}` }}
      />
    </div>
  );
}

function CompanyEditor({ companyIndex }: { companyIndex: number }) {
  const { register } = useFormContext<CvData>();
  const t = useTranslations("Editors.Experience");
  const base = `experience.${companyIndex}`;
  const { fields, append, remove, move, addButtonRef, setItemFocusTarget, focusAfterRemoval } = useCvFieldArray(`${base}.projects`);

  return (
    <div className="space-y-4">
      <FieldGrid>
        <Field label={t("company")}>
          <Input {...register(fieldPath(`${base}.org`))} />
        </Field>
        <Field label={t("companyDate")}>
          <Input {...register(fieldPath(`${base}.date`))} />
        </Field>
      </FieldGrid>
      <div className="space-y-3">
        <div className="text-xs font-medium text-foreground-muted">{t("projects")}</div>
        <SortableAccordionList
          items={fields}
          getId={(field) => field.id}
          onMove={move}
          className="rounded-lg border border-border/80 bg-surface-hover/55 px-3 dark:bg-white/[0.025]"
          handleLabel={t("reorderProject")}
          renderItem={({ item: field, index: projectIndex, dragHandle }) => (
            <AccordionItem value={field.id}>
              <div className="flex items-center gap-1">
                {dragHandle}
                <AccordionTrigger ref={element => setItemFocusTarget(field.id, element)}>
                  <WatchedTitle
                    name={`${base}.projects.${projectIndex}.detail`}
                    fallback={t("projectFallback", { index: projectIndex + 1 })}
                  />
                </AccordionTrigger>
                <PolishEntryButton
                  scope={{
                    sectionId: "experience",
                    granularity: "entry",
                    entryId: `${companyIndex}.${projectIndex}`,
                  }}
                />
              </div>
              <AccordionContent>
                <div className="space-y-3">
                  <ProjectEditor
                    companyIndex={companyIndex}
                    projectIndex={projectIndex}
                  />
                  <div className="flex justify-end border-t border-border/60 pt-2.5">
                    <RemoveItemButton
                      label={t("removeProject")}
                      onRemove={() => remove(projectIndex)}
                      focusAfterRemove={() => focusAfterRemoval(projectIndex)}
                      confirmation={{
                        nameFields: [fieldPath(`${base}.projects.${projectIndex}.detail`), fieldPath(`${base}.projects.${projectIndex}.title`)],
                        fallback: t("projectFallback", { index: projectIndex + 1 }),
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
          size="sm"
          className="border-dashed border-border-strong/80 bg-transparent text-foreground-muted shadow-none hover:bg-surface-hover hover:text-foreground"
          onClick={() => append(projectItem() as never)}
        >
          <Plus />
          {t("addProject")}
        </Button>
      </div>
    </div>
  );
}

export function ExperienceEditor() {
  const t = useTranslations("Editors.Experience");
  const name = "experience";
  const { fields, append, remove, move, addButtonRef, setItemFocusTarget, focusAfterRemoval } = useCvFieldArray(name);

  return (
    <div className="space-y-3">
      <SortableAccordionList
        items={fields}
        getId={(field) => field.id}
        onMove={move}
        className="rounded-lg border border-border bg-surface px-3.5 dark:bg-white/[0.02]"
        handleLabel={t("reorderCompany")}
        renderItem={({ item: field, index, dragHandle }) => (
          <AccordionItem value={field.id}>
            <div className="flex items-center gap-1">
              {dragHandle}
              <AccordionTrigger ref={element => setItemFocusTarget(field.id, element)}>
                <WatchedTitle name={`${name}.${index}.org`} fallback={t("companyFallback", { index: index + 1 })} />
              </AccordionTrigger>
              <PolishEntryButton
                scope={{
                  sectionId: "experience",
                  granularity: "group",
                  groupId: `${index}`,
                }}
              />
            </div>
            <AccordionContent>
              <div className="space-y-3">
                <CompanyEditor companyIndex={index} />
                <div className="flex justify-end border-t border-border/60 pt-2.5">
                  <RemoveItemButton
                    label={t("removeCompany")}
                    onRemove={() => remove(index)}
                    focusAfterRemove={() => focusAfterRemoval(index)}
                    confirmation={{
                      nameFields: [fieldPath(`${name}.${index}.org`)],
                      fallback: t("companyFallback", { index: index + 1 }),
                      impact: "withProjects",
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
        onClick={() => append(companyItem() as never)}
      >
        <Plus />
        {t("addCompany")}
      </Button>
    </div>
  );
}

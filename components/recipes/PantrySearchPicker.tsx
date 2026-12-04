
"use client";

import { useState } from "react";
import Form from "next/form";

import IngredientPicker from "./IngredientPicker";

import { pantryCopy } from "@/lib/pantry/copy";
import type { Locale } from "@/lib/i18n/config";

interface LocalizedIngredient {
  name: string;
  label: string;
}

interface PantrySearchPickerProps {
  locale: Locale;
  options: string[];
  limit: number;
  localizedIngredients?: LocalizedIngredient[];
}

export default function PantrySearchPicker({
  locale,
  options,
  limit,
  localizedIngredients,
}: PantrySearchPickerProps) {
  const [selected, setSelected] =
    useState<string[]>([]);

  const text = pantryCopy[locale];

  return (
    <details className="rounded-xl border border-[var(--border-color)] p-4">
      <summary className="cursor-pointer font-semibold">
        {text.use}
      </summary>

      <Form
        action={`/${locale}/search`}
        scroll={false}
        className="mt-3 space-y-3"
      >
        <p className="text-sm text-[var(--text-muted)]">
          {text.choose}
        </p>

        {/* Reuse the shared ingredient picker.
            Display localized ingredient names
            while submitting canonical values. */}
        <IngredientPicker
          locale={locale}
          options={options}
          localizedIngredients={localizedIngredients}
          initial={[]}
          limit={limit}
          selectedValues={selected}
          onSelectionChange={setSelected}
          label={text.title}
          prompt={text.ingredient}
          noMatches={text.empty}
        />

        <button
          disabled={selected.length === 0}
          className="btn-primary"
          type="submit"
        >
          {text.search}
        </button>
      </Form>
    </details>
  );
}

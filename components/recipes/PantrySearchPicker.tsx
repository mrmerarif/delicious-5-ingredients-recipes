"use client";

import { useState } from "react";
import Form from "next/form";
import IngredientPicker from "./IngredientPicker";
import { pantryCopy } from "@/lib/pantry/copy";
import type { Locale } from "@/lib/i18n/config";

export default function PantrySearchPicker({ locale, options, limit }: {
  locale: Locale;
  options: string[];
  limit: number;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const text = pantryCopy[locale];

  return (
    <details className="rounded-xl border border-[var(--border-color)] p-4">
      <summary className="cursor-pointer font-semibold">{text.use}</summary>
      <Form action={`/${locale}/search`} scroll={false} className="mt-3 space-y-3">
        <p className="text-sm text-[var(--text-muted)]">{text.choose}</p>
        <IngredientPicker locale={locale} options={options} initial={[]} limit={limit}
          selectedValues={selected} onSelectionChange={setSelected}
          label={text.title} prompt={text.ingredient} noMatches={text.empty} />
        <button disabled={selected.length === 0} className="btn-primary" type="submit">
          {text.search}
        </button>
      </Form>
    </details>
  );
}

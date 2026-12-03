"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { ingredientLabel, ingredientMatches } from "@/lib/recipes/vocabulary";
import type { Locale } from "@/lib/i18n/config";

const copy = {
  en: { choose: "Choose an ingredient", empty: "No matching ingredients.", pending: "Saving…" },
  es: { choose: "Elige un ingrediente", empty: "No hay ingredientes que coincidan.", pending: "Guardando…" },
  "pt-BR": { choose: "Escolha um ingrediente", empty: "Nenhum ingrediente encontrado.", pending: "Salvando…" },
};

export function PantrySubmit({ locale, label, children, disabled, className }: {
  locale: Locale;
  label?: string;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" aria-label={pending ? copy[locale].pending : label} aria-busy={pending}
      disabled={pending || disabled} className={className}>
      {pending ? copy[locale].pending : children}
    </button>
  );
}

export function PantryPicker({ locale, options, prompt, add, action }: {
  locale: Locale;
  options: { key: string; name: string }[];
  prompt: string;
  add: string;
  action: (form: FormData) => Promise<void>;
}) {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState("");
  const matches = options.filter(({ name }) => ingredientMatches(name, filter, locale));
  const selectedKey = matches.some(({ key }) => key === selected) ? selected : "";
  const text = copy[locale];

  return (
    <form action={action} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <label className="min-w-0 font-semibold">
        {prompt}
        <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)}
          maxLength={100} className="mt-2 block min-h-11 w-full rounded-lg border border-[var(--border-color)] px-3" />
      </label>
      <label className="min-w-0 font-semibold">
        {text.choose}
        <select name="ingredient" required value={selectedKey} onChange={(event) => setSelected(event.target.value)}
          className="mt-2 block min-h-11 w-full rounded-lg border border-[var(--border-color)] px-3">
          <option value="">{matches.length ? text.choose : text.empty}</option>
          {matches.map(({ key, name }) => {
            const label = ingredientLabel(name, locale);
            return <option key={key} value={key}>{label === name ? name : `${label} (${name})`}</option>;
          })}
        </select>
      </label>
      <PantrySubmit locale={locale} disabled={!selectedKey} className="btn-primary">{add}</PantrySubmit>
    </form>
  );
}

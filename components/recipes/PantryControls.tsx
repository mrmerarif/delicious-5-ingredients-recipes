"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { ingredientLabel, ingredientMatches } from "@/lib/recipes/vocabulary";
import type { Locale } from "@/lib/i18n/config";

const copy = {
  en: { choose: "Choose a match below, then select Add.", empty: "No matching ingredients to add.", pending: "Saving…", refine: "Type more to narrow the list." },
  es: { choose: "Elige un resultado y pulsa Añadir.", empty: "No hay ingredientes que coincidan para añadir.", pending: "Guardando…", refine: "Escribe más para acotar la lista." },
  "pt-BR": { choose: "Escolha um resultado e selecione Adicionar.", empty: "Nenhum ingrediente disponível corresponde à busca.", pending: "Salvando…", refine: "Digite mais para restringir a lista." },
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
  const visible = matches.slice(0, 30);
  const selectedKey = visible.some(({ key }) => key === selected) ? selected : "";
  const text = copy[locale];

  return (
    <form action={action} className="space-y-3">
      <label className="min-w-0 font-semibold">
        {prompt}
        <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)}
          maxLength={100} className="mt-2 block min-h-11 w-full rounded-lg border border-[var(--border-color)] px-3" />
      </label>
      {visible.length ? (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm">{text.choose}</legend>
          <div className="max-h-44 overflow-y-auto rounded-lg border border-[var(--border-color)]">
          {visible.map(({ key, name }) => {
            const label = ingredientLabel(name, locale);
            return (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-[var(--surface-muted)]">
                <input type="radio" name="ingredient" required value={key} checked={selectedKey === key}
                  onChange={() => setSelected(key)} />
                <span>{label === name ? name : `${label} (${name})`}</span>
              </label>
            );
          })}
          </div>
          {matches.length > visible.length && <p className="mt-2 text-sm text-[var(--text-muted)]">{text.refine}</p>}
        </fieldset>
      ) : <p role="status" className="text-sm">{text.empty}</p>}
      <PantrySubmit locale={locale} disabled={!selectedKey} className="btn-primary">{add}</PantrySubmit>
    </form>
  );
}

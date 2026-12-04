
"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";

import {
  ingredientLabel,
  ingredientMatches,
  searchKey,
} from "@/lib/recipes/vocabulary";

import {
  localizeIngredient,
  matchesIngredient,
} from "@/lib/i18n/ingredientVocabulary";

import {
  isValidLocale,
  type Locale,
} from "@/lib/i18n/config";

interface LocalizedIngredient {
  name: string;
  label: string;
}

interface IngredientPickerProps {
  locale?: Locale;
  options: string[];
  initial: string[];
  limit: number;
  label: string;
  prompt: string;
  noMatches: string;

  // Optional persistent translations supplied
  // by the server-side localization service.
  localizedIngredients?: LocalizedIngredient[];

  selectedValues?: string[];
  onSelectionChange?: (values: string[]) => void;
  filterValue?: string;
  onFilterChange?: (value: string) => void;
}

export default function IngredientPicker({
  locale: providedLocale,
  options,
  initial,
  limit,
  label,
  prompt,
  noMatches,
  localizedIngredients,
  selectedValues,
  onSelectionChange,
  filterValue,
  onFilterChange,
}: IngredientPickerProps) {
  const pathname = usePathname();

  const language =
    pathname?.split("/")[1] ?? "en";

  const locale =
    providedLocale ??
    (isValidLocale(language) ? language : "en");

  const [internalSelected, setInternalSelected] =
    useState(initial);

  const [internalFilter, setInternalFilter] =
    useState("");

  const selected =
    selectedValues ?? internalSelected;

  const filter =
    filterValue ?? internalFilter;

  // Build a lookup map from persistent
  // translations supplied by the server.
  const persistentLabels = useMemo(
    () =>
      new Map(
        (localizedIngredients ?? []).map(
          (ingredient) => [
            ingredient.name,
            ingredient.label,
          ]
        )
      ),
    [localizedIngredients]
  );

  // Preserve canonical ingredient identities.
  //
  // Translation priority:
  // 1. Persistent localized label
  // 2. Shared team vocabulary
  // 3. Additional ingredient vocabulary
  // 4. Original ingredient name
  const localizedOptions = useMemo(() => {
    const names = [
      ...new Set([...options, ...selected]),
    ];

    return names
      .map((name) => {
        const persistent =
          persistentLabels.get(name)?.trim();

        const shared =
          ingredientLabel(name, locale);

        const fallback =
          localizeIngredient(name, locale);

        const translated =
          persistent && persistent !== name
            ? persistent
            : shared !== name
              ? shared
              : fallback || name;

        return {
          name,
          label: translated,
        };
      })
      .sort(
        (a, b) =>
          a.label.localeCompare(
            b.label,
            locale
          ) ||
          a.name.localeCompare(
            b.name,
            locale
          )
      );
  }, [
    options,
    selected,
    persistentLabels,
    locale,
  ]);

  const optionsByName = useMemo(
    () =>
      new Map(
        localizedOptions.map((option) => [
          option.name,
          option,
        ])
      ),
    [localizedOptions]
  );

  // Detect identical translated labels
  // belonging to different ingredients.
  const labelCounts = useMemo(() => {
    const counts = new Map<string, number>();

    for (const option of localizedOptions) {
      const key = searchKey(option.label);

      counts.set(
        key,
        (counts.get(key) ?? 0) + 1
      );
    }

    return counts;
  }, [localizedOptions]);

  function displayIngredient(name: string) {
    const option = optionsByName.get(name);

    if (!option) {
      return ingredientLabel(name, locale);
    }

    const duplicate =
      (labelCounts.get(
        searchKey(option.label)
      ) ?? 0) > 1;

    if (
      duplicate &&
      option.label !== option.name
    ) {
      return `${option.label} (${option.name})`;
    }

    return option.label;
  }

  // Search persistent translations, original
  // ingredient names and both existing
  // multilingual vocabularies.
  const visible = useMemo(() => {
    const term = searchKey(filter);

    if (!term) {
      return localizedOptions;
    }

    return localizedOptions.filter(
      (option) =>
        searchKey(option.label).includes(term) ||
        searchKey(option.name).includes(term) ||
        ingredientMatches(
          option.name,
          filter,
          locale
        ) ||
        matchesIngredient(
          option.name,
          filter,
          locale
        )
    );
  }, [
    localizedOptions,
    filter,
    locale,
  ]);

  function toggle(option: string) {
    const next = selected.includes(option)
      ? selected.filter(
          (item) => item !== option
        )
      : selected.length < limit
        ? [...selected, option]
        : selected;

    if (onSelectionChange) {
      onSelectionChange(next);
    } else {
      setInternalSelected(next);
    }
  }

  function updateFilter(value: string) {
    if (onFilterChange) {
      onFilterChange(value);
    } else {
      setInternalFilter(value);
    }
  }

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="font-semibold">
        {label} ({selected.length}/{limit})
      </legend>

      {/* Always submit canonical ingredient
          values instead of translated labels. */}
      {selected.map((option) => (
        <input
          key={option}
          type="hidden"
          name="ingredients"
          value={option}
        />
      ))}

      {/* Selected ingredients */}
      <div className="flex flex-wrap gap-2">
        {selected.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => toggle(option)}
            className="rounded-full bg-[var(--button-accent)] px-3 py-1 text-sm"
          >
            {displayIngredient(option)}{" "}

            <span aria-hidden="true">
              ×
            </span>

            <span className="sr-only">
              {" "}({label} −)
            </span>
          </button>
        ))}
      </div>

      {/* Ingredient search */}
      <input
        type="search"
        aria-label={prompt}
        placeholder={prompt}
        value={filter}
        maxLength={100}
        onChange={(event) =>
          updateFilter(event.target.value)
        }
        className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface)] p-3"
      />

      {/* Available ingredients */}
      <div className="max-h-48 overflow-y-auto rounded-lg border border-[var(--border-color)] bg-[var(--surface)] p-2">
        {visible.length === 0 && (
          <p className="p-2 text-sm">
            {noMatches}
          </p>
        )}

        {visible.map((option) => (
          <label
            key={option.name}
            className="flex items-center gap-2 rounded p-2 text-sm hover:bg-[var(--surface-muted)]"
          >
            <input
              type="checkbox"
              checked={selected.includes(
                option.name
              )}
              disabled={
                selected.length >= limit &&
                !selected.includes(option.name)
              }
              onChange={() =>
                toggle(option.name)
              }
            />

            <span className="min-w-0 break-words">
              {displayIngredient(option.name)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}


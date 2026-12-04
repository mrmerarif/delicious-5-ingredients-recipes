
"use client";

import { useEffect, useState } from "react";
import Form from "next/form";
import Link from "next/link";

import IngredientPicker from "./IngredientPicker";

import { categoryLabel } from "@/lib/recipes/vocabulary";
import type { Locale } from "@/lib/i18n/config";

const STORAGE_KEY =
  "delicious-recipes:search-draft:v1";

interface LocalizedIngredient {
  name: string;
  label: string;
}

interface SearchDraft {
  query: string;
  ingredients: string[];
  category: string;
  ingredientFilter: string;
}

interface StoredDraft {
  searchKey: string;
  draft: SearchDraft;
}

interface SearchFormText {
  name: string;
  ingredients: string;
  picker: string;
  noIngredients: string;
  category: string;
  all: string;
  submit: string;
  clear: string;
  filtersError: string;
}

interface RecipeSearchFormProps {
  locale: Locale;
  path: string;
  query: string;
  selected: string[];
  category: string;
  options: string[];

  // Persistent ingredient translations
  // supplied by the server-side search page.
  localizedIngredients?: LocalizedIngredient[];

  categoryOptions: string[];
  limit: number;
  searchKey: string;
  filtersFailed: boolean;
  filtered: boolean;
  text: SearchFormText;
}

const inputStyle =
  "w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface)] p-3";

function removeSavedDraft() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Search remains usable without browser storage.
  }
}

export default function RecipeSearchForm({
  locale,
  path,
  query,
  selected,
  category,
  options,
  localizedIngredients,
  categoryOptions,
  limit,
  searchKey,
  filtersFailed,
  filtered,
  text,
}: RecipeSearchFormProps) {
  const [draft, setDraft] = useState<SearchDraft>({
    query,
    ingredients: selected,
    category,
    ingredientFilter: "",
  });

  const [filtersOpen, setFiltersOpen] =
    useState(false);

  // Restore the existing search draft.
  // Ingredient values remain canonical
  // regardless of the selected language.
  useEffect(() => {
    const initialDraft: SearchDraft = {
      query,
      ingredients: selected,
      category,
      ingredientFilter: "",
    };

    let restored = initialDraft;

    try {
      const saved =
        sessionStorage.getItem(STORAGE_KEY);

      if (saved) {
        const stored =
          JSON.parse(saved) as StoredDraft;

        const value = stored.draft;

        if (
          stored.searchKey === searchKey &&
          value &&
          typeof value.query === "string" &&
          typeof value.category === "string" &&
          typeof value.ingredientFilter === "string" &&
          Array.isArray(value.ingredients)
        ) {
          restored = {
            query: value.query.slice(0, 100),

            ingredients: [
              ...new Set(
                value.ingredients
                  .filter(
                    (item) =>
                      typeof item === "string"
                  )
                  .map((item) =>
                    item.slice(0, 100)
                  )
              ),
            ].slice(0, limit),

            category: value.category.slice(0, 60),

            ingredientFilter:
              value.ingredientFilter.slice(0, 100),
          };
        }
      }
    } catch {
      // Ignore invalid or unavailable saved drafts.
    }

    setDraft(restored);
  }, [
    query,
    selected,
    category,
    searchKey,
    limit,
  ]);

  function updateDraft(
    changes: Partial<SearchDraft>
  ) {
    const next = {
      ...draft,
      ...changes,
    };

    setDraft(next);

    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          searchKey,
          draft: next,
        })
      );
    } catch {
      // Search remains usable without storage.
    }
  }

  function clearDraft() {
    removeSavedDraft();

    setDraft({
      query: "",
      ingredients: [],
      category: "",
      ingredientFilter: "",
    });
  }

  const hasDraft = Boolean(
    draft.query ||
    draft.ingredients.length ||
    draft.category ||
    draft.ingredientFilter
  );

  const filterLabel = {
    en: "Filters",
    es: "Filtros",
    "pt-BR": "Filtros",
  }[locale];

  const activeFilters =
    draft.ingredients.length +
    Number(Boolean(draft.category));

  // Preserve canonical category values while
  // sorting their translated display labels.
  const localizedCategories = [
    ...new Set(
      [
        ...categoryOptions,
        category,
        draft.category,
      ].filter(Boolean)
    ),
  ].sort((a, b) =>
    categoryLabel(a, locale).localeCompare(
      categoryLabel(b, locale),
      locale
    )
  );

  return (
    <Form
      action={path}
      role="search"
      onSubmit={removeSavedDraft}
      className="space-y-5 rounded-[var(--radius-large)] border border-[var(--border-color)] bg-[var(--surface-muted)] p-5"
    >
      {/* Recipe name search */}
      <label className="block space-y-2 font-semibold">
        <span>{text.name}</span>

        <input
          type="search"
          name="q"
          value={draft.query}
          maxLength={100}
          className={inputStyle}
          onChange={(event) =>
            updateDraft({
              query: event.target.value,
            })
          }
        />
      </label>

      {/* Search and filter controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="btn-primary"
          type="submit"
        >
          {text.submit}
        </button>

        <button
          type="button"
          className="min-h-11 rounded-lg border border-[var(--border-color)] px-3 lg:hidden"
          aria-expanded={filtersOpen}
          aria-controls="recipe-optional-filters"
          onClick={() =>
            setFiltersOpen((previous) => !previous)
          }
        >
          {filterLabel}

          {activeFilters > 0
            ? ` (${activeFilters})`
            : ""}
        </button>

        {(filtered || hasDraft) && (
          <Link
            className="inline-flex min-h-11 items-center underline"
            href={path}
            onClick={clearDraft}
          >
            {text.clear}
          </Link>
        )}
      </div>

      {/* Optional filters: collapsible on mobile */}
      <div
        id="recipe-optional-filters"
        className={`${
          filtersOpen ? "block" : "hidden"
        } space-y-4 lg:block`}
      >
        {/* Shared multilingual ingredient picker.
            Display labels are localized, while
            submitted values remain canonical. */}
        <IngredientPicker
          locale={locale}
          options={options}
          localizedIngredients={localizedIngredients}
          initial={selected}
          limit={limit}
          label={text.ingredients}
          prompt={text.picker}
          noMatches={text.noIngredients}
          selectedValues={draft.ingredients}
          onSelectionChange={(ingredients) =>
            updateDraft({ ingredients })
          }
          filterValue={draft.ingredientFilter}
          onFilterChange={(ingredientFilter) =>
            updateDraft({ ingredientFilter })
          }
        />

        {/* Localized category selection */}
        <label className="block space-y-2 font-semibold">
          <span>{text.category}</span>

          <select
            name="category"
            value={draft.category}
            className={inputStyle}
            onChange={(event) =>
              updateDraft({
                category: event.target.value,
              })
            }
          >
            <option value="">
              {text.all}
            </option>

            {localizedCategories.map((option) => (
              <option
                key={option}
                value={option}
              >
                {categoryLabel(option, locale)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filtersFailed && (
        <p
          role="status"
          className="text-sm"
        >
          {text.filtersError}
        </p>
      )}
    </Form>
  );
}

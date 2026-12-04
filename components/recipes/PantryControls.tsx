
"use client";

import {
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useFormStatus } from "react-dom";

import {
  ingredientLabel,
  ingredientMatches,
  searchKey,
} from "@/lib/recipes/vocabulary";

import type { Locale } from "@/lib/i18n/config";

const MAX_SELECTED_INGREDIENTS = 100;

const copy = {
  en: {
    choose: "Choose an ingredient",
    empty: "No ingredients available",
    pending: "Saving...",
    find: "Find",
    clearSearch: "Clear search",
    clearSelection: "Clear selection",
    select: "Select an ingredient",
    results: "Search results",
    matches: "matching ingredients",
    noMatches: "No matching ingredients found.",
    searchHelp:
      "Search and select one or more ingredients to add to your pantry.",
    selectHelp:
      "Choose and add an individual ingredient from the dropdown.",
    selected: "Selected",
    selectedIngredients: "Selected ingredients",
    addSelected: "Add selected ingredients",
    removeSelection: "Remove from selection",
    tryAgain:
      "Try another ingredient name or a shorter search.",
    limit:
      "You can add up to 100 ingredients at a time.",
  },

  es: {
    choose: "Selecciona un ingrediente",
    empty: "No hay ingredientes disponibles",
    pending: "Guardando...",
    find: "Buscar",
    clearSearch: "Limpiar búsqueda",
    clearSelection: "Limpiar selección",
    select: "Selecciona un ingrediente",
    results: "Resultados de búsqueda",
    matches: "ingredientes encontrados",
    noMatches: "No se encontraron ingredientes.",
    searchHelp:
      "Busca y selecciona uno o más ingredientes para añadir a tu despensa.",
    selectHelp:
      "Elige y añade un ingrediente de la lista desplegable.",
    selected: "Seleccionado",
    selectedIngredients: "Ingredientes seleccionados",
    addSelected: "Añadir ingredientes seleccionados",
    removeSelection: "Quitar de la selección",
    tryAgain:
      "Prueba con otro ingrediente o una búsqueda más corta.",
    limit:
      "Puedes añadir hasta 100 ingredientes a la vez.",
  },

  "pt-BR": {
    choose: "Escolha um ingrediente",
    empty: "Nenhum ingrediente disponível",
    pending: "Salvando...",
    find: "Buscar",
    clearSearch: "Limpar busca",
    clearSelection: "Limpar seleção",
    select: "Selecione um ingrediente",
    results: "Resultados da busca",
    matches: "ingredientes encontrados",
    noMatches:
      "Nenhum ingrediente correspondente encontrado.",
    searchHelp:
      "Busque e selecione um ou mais ingredientes para adicionar à sua despensa.",
    selectHelp:
      "Escolha e adicione um ingrediente da lista suspensa.",
    selected: "Selecionado",
    selectedIngredients: "Ingredientes selecionados",
    addSelected: "Adicionar ingredientes selecionados",
    removeSelection: "Remover da seleção",
    tryAgain:
      "Tente outro ingrediente ou uma busca mais curta.",
    limit:
      "Você pode adicionar até 100 ingredientes por vez.",
  },
} as const;

interface PantrySubmitProps {
  locale: Locale;
  label?: string;
  children?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function PantrySubmit({
  locale,
  label,
  children,
  disabled = false,
  className,
}: PantrySubmitProps) {
  const { pending } = useFormStatus();

  const t = copy[locale];

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      aria-label={pending ? t.pending : label}
      className={`${className ?? "btn-primary"} disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {pending ? t.pending : children ?? label}
    </button>
  );
}

interface PantryOption {
  key: string;
  name: string;

  // Optional localized label supplied
  // by the server-side translation service.
  label?: string;
}

interface LocalizedPantryOption
  extends PantryOption {
  label: string;
}

interface PantryPickerProps {
  locale: Locale;
  options: PantryOption[];
  prompt: string;
  add: string;
  action: (form: FormData) => Promise<void>;
}

const inputStyle =
  "min-h-11 w-full min-w-0 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fsm-accent)]";

export function PantryPicker({
  locale,
  options,
  prompt,
  add,
  action,
}: PantryPickerProps) {
  const t = copy[locale];

  const searchId = useId();
  const selectId = useId();
  const resultsId = useId();

  const [filter, setFilter] =
    useState("");

  const [submittedQuery, setSubmittedQuery] =
    useState<string | null>(null);

  // Independent multiple-selection state.
  const [selectedKeys, setSelectedKeys] =
    useState<string[]>([]);

  // Independent single-selection state.
  const [singleSelected, setSingleSelected] =
    useState("");

  // Use persistent translations supplied by
  // the server whenever they are available.
  //
  // Fall back to the existing shared vocabulary.
  //
  // Canonical names and keys remain unchanged.
  const localizedOptions = useMemo(
    () =>
      options
        .map((option): LocalizedPantryOption => ({
          ...option,

          label:
            option.label?.trim() ||
            ingredientLabel(option.name, locale),
        }))
        .sort(
          (a, b) =>
            a.label.localeCompare(b.label, locale) ||
            a.name.localeCompare(b.name, locale)
        ),
    [options, locale]
  );

  const optionsByKey = useMemo(
    () =>
      new Map(
        localizedOptions.map((option) => [
          option.key,
          option,
        ])
      ),
    [localizedOptions]
  );

  // Distinguish different canonical ingredients
  // that have identical translated labels.
  const labelCounts = useMemo(() => {
    const counts = new Map<string, number>();

    for (const option of localizedOptions) {
      const label = searchKey(option.label);

      counts.set(
        label,
        (counts.get(label) ?? 0) + 1
      );
    }

    return counts;
  }, [localizedOptions]);

  function displayLabel(
    option: LocalizedPantryOption
  ): string {
    const label = searchKey(option.label);

    const duplicate =
      (labelCounts.get(label) ?? 0) > 1;

    if (
      duplicate &&
      option.label !== option.name
    ) {
      return `${option.label} (${option.name})`;
    }

    return option.label;
  }

  // Search persistent translated labels,
  // canonical English names and existing
  // multilingual vocabulary aliases.
  const matches = useMemo(() => {
    if (submittedQuery === null) {
      return [];
    }

    const term = searchKey(submittedQuery);

    if (!term) {
      return [];
    }

    return localizedOptions.filter(
      (option) =>
        searchKey(option.label).includes(term) ||
        ingredientMatches(
          option.name,
          submittedQuery,
          locale
        )
    );
  }, [
    localizedOptions,
    submittedQuery,
    locale,
  ]);

  // Ignore selections that are no longer
  // available in the ingredient catalog.
  const selectedOptions = useMemo(
    () =>
      selectedKeys
        .map((key) =>
          optionsByKey.get(key)
        )
        .filter(
          (
            option
          ): option is LocalizedPantryOption =>
            option !== undefined
        ),
    [selectedKeys, optionsByKey]
  );

  const validSelectedKeys = useMemo(
    () =>
      new Set(
        selectedOptions.map(
          (option) => option.key
        )
      ),
    [selectedOptions]
  );

  const selectedCount =
    selectedOptions.length;

  const selectionLimitReached =
    selectedCount >= MAX_SELECTED_INGREDIENTS;

  const singleOption =
    optionsByKey.get(singleSelected);

  const singleKey =
    singleOption?.key ?? "";

  function toggleIngredient(key: string) {
    setSelectedKeys((current) => {
      const validCurrent = current.filter(
        (item) => optionsByKey.has(item)
      );

      if (validCurrent.includes(key)) {
        return validCurrent.filter(
          (item) => item !== key
        );
      }

      if (
        validCurrent.length >=
        MAX_SELECTED_INGREDIENTS
      ) {
        return validCurrent;
      }

      return [...validCurrent, key];
    });
  }

  function removeSelection(key: string) {
    setSelectedKeys((current) =>
      current.filter(
        (item) => item !== key
      )
    );
  }

  function clearSearch() {
    setFilter("");
    setSubmittedQuery(null);

    // Preserve previously selected ingredients.
  }

  function clearSelection() {
    setSelectedKeys([]);
  }

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 lg:grid-cols-2">

        {/* LEFT SIDE:
            Search and add multiple ingredients. */}
        <section className="min-w-0 space-y-3">

          <form
            onSubmit={(event) => {
              event.preventDefault();

              const query = filter.trim();

              setSubmittedQuery(
                query || null
              );
            }}
            className="space-y-2"
          >
            <label
              htmlFor={searchId}
              className="block text-sm font-semibold text-[var(--foreground)]"
            >
              {prompt}
            </label>

            <div className="flex items-stretch gap-2">
              <input
                id={searchId}
                type="search"
                value={filter}
                maxLength={100}
                placeholder={prompt}
                aria-controls={resultsId}
                aria-describedby={`${searchId}-help`}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setSubmittedQuery(null);
                }}
                className={inputStyle}
              />

              <button
                type="submit"
                disabled={!filter.trim()}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--fsm-accent)] px-4 py-2 text-sm font-semibold text-[var(--fsm-accent)] transition-colors hover:bg-[var(--surface-muted)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <circle cx="11" cy="11" r="7" />

                  <path d="m20 20-4-4" />
                </svg>

                {t.find}
              </button>
            </div>

            <p
              id={`${searchId}-help`}
              className="text-xs leading-relaxed text-[var(--text-muted)]"
            >
              {t.searchHelp}
            </p>
          </form>

          {/* Localized search results */}
          <div id={resultsId}>
            {(
              submittedQuery !== null ||
              selectedCount > 0
            ) && (
              <section
                aria-labelledby={`${resultsId}-heading`}
                className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--surface)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--surface-muted)] px-3 py-3">
                  <div>
                    <h3
                      id={`${resultsId}-heading`}
                      className="text-sm font-semibold text-[var(--foreground)]"
                    >
                      {submittedQuery !== null
                        ? t.results
                        : t.selectedIngredients}
                    </h3>

                    {submittedQuery !== null && (
                      <p
                        role="status"
                        className="mt-1 text-xs text-[var(--text-muted)]"
                      >
                        {matches.length}{" "}
                        {t.matches}
                      </p>
                    )}
                  </div>

                  {submittedQuery !== null && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="text-xs font-semibold text-[var(--fsm-accent)] hover:underline"
                    >
                      {t.clearSearch}
                    </button>
                  )}
                </div>

                {/* Multiple ingredient checkboxes */}
                {submittedQuery !== null && (
                  <>
                    {matches.length === 0 ? (
                      <div className="p-4">
                        <p className="text-sm font-medium text-[var(--foreground)]">
                          {t.noMatches}
                        </p>

                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {t.tryAgain}
                        </p>
                      </div>
                    ) : (
                      <ul className="max-h-64 space-y-1 overflow-y-auto p-2">
                        {matches.map((option) => {
                          const isSelected =
                            validSelectedKeys.has(
                              option.key
                            );

                          const disabled =
                            selectionLimitReached &&
                            !isSelected;

                          return (
                            <li key={option.key}>
                              <label
                                className={`flex items-center gap-3 rounded-lg border px-3 py-3 text-sm transition-colors ${
                                  disabled
                                    ? "cursor-not-allowed opacity-50"
                                    : "cursor-pointer"
                                } ${
                                  isSelected
                                    ? "border-[var(--fsm-accent)] bg-[var(--surface-muted)]"
                                    : "border-transparent hover:bg-[var(--surface-muted)]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={disabled}
                                  onChange={() =>
                                    toggleIngredient(
                                      option.key
                                    )
                                  }
                                  className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--fsm-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fsm-accent)] disabled:cursor-not-allowed"
                                />

                                <span className="min-w-0 flex-1 break-words font-medium text-[var(--foreground)]">
                                  {displayLabel(option)}
                                </span>

                                {isSelected && (
                                  <span className="shrink-0 text-xs font-semibold text-[var(--fsm-accent)]">
                                    {t.selected}
                                  </span>
                                )}
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </>
                )}

                {/* Localized selected ingredient summary */}
                <div className="space-y-3 border-t border-[var(--border-color)] bg-[var(--surface-muted)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      role="status"
                      aria-live="polite"
                      className="text-sm font-semibold text-[var(--foreground)]"
                    >
                      {t.selectedIngredients}
                      {" "}
                      ({selectedCount})
                    </p>

                    {selectedCount > 0 && (
                      <button
                        type="button"
                        onClick={clearSelection}
                        className="text-xs font-semibold text-[var(--fsm-accent)] hover:underline"
                      >
                        {t.clearSelection}
                      </button>
                    )}
                  </div>

                  {selectedCount > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {selectedOptions.map(
                        (option) => (
                          <li
                            key={option.key}
                            className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--foreground)]"
                          >
                            <span className="min-w-0 break-words">
                              {displayLabel(option)}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                removeSelection(
                                  option.key
                                )
                              }
                              aria-label={`${t.removeSelection}: ${displayLabel(option)}`}
                              className="shrink-0 rounded-full px-1 text-sm font-semibold text-[var(--fsm-accent)] hover:bg-[var(--surface-muted)]"
                            >
                              ×
                            </button>
                          </li>
                        )
                      )}
                    </ul>
                  )}

                  {selectionLimitReached && (
                    <p
                      role="status"
                      className="text-xs text-[var(--text-muted)]"
                    >
                      {t.limit}
                    </p>
                  )}

                  {/* Submit canonical ingredient keys,
                      never translated display labels. */}
                  <form
                    action={action}
                    className="w-full"
                  >
                    {selectedOptions.map(
                      (option) => (
                        <input
                          key={option.key}
                          type="hidden"
                          name="ingredient"
                          value={option.key}
                        />
                      )
                    )}

                    <PantrySubmit
                      locale={locale}
                      label={`${t.addSelected} (${selectedCount})`}
                      disabled={selectedCount === 0}
                      className="btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 text-center"
                    >
                      <span aria-hidden="true">
                        +
                      </span>

                      <span>
                        {t.addSelected}
                        {" "}
                        ({selectedCount})
                      </span>
                    </PantrySubmit>
                  </form>
                </div>
              </section>
            )}
          </div>
        </section>

        {/* RIGHT SIDE:
            Independent localized dropdown. */}
        <section className="min-w-0">
          <form
            action={action}
            className="space-y-2"
          >
            <label
              htmlFor={selectId}
              className="block text-sm font-semibold text-[var(--foreground)]"
            >
              {t.select}
            </label>

            <div className="flex flex-wrap items-stretch gap-2 sm:flex-nowrap">
              <select
                id={selectId}
                name="ingredient"
                required
                value={singleKey}
                disabled={
                  localizedOptions.length === 0
                }
                aria-describedby={`${selectId}-help`}
                onChange={(event) =>
                  setSingleSelected(
                    event.target.value
                  )
                }
                className={`${inputStyle} flex-1`}
              >
                <option value="">
                  {localizedOptions.length > 0
                    ? t.choose
                    : t.empty}
                </option>

                {localizedOptions.map(
                  (option) => (
                    <option
                      key={option.key}
                      value={option.key}
                    >
                      {displayLabel(option)}
                    </option>
                  )
                )}
              </select>

              <PantrySubmit
                locale={locale}
                label={add}
                disabled={!singleKey}
                className="btn-primary inline-flex min-h-11 shrink-0 items-center justify-center gap-2 px-5"
              >
                <span aria-hidden="true">
                  +
                </span>

                {add}
              </PantrySubmit>
            </div>

            <p
              id={`${selectId}-help`}
              className="text-xs leading-relaxed text-[var(--text-muted)]"
            >
              {t.selectHelp}
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}

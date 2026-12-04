
"use client";

import { useState } from "react";

import {
  getPlannedMeals,
  updatePlannedMeal,
  updatePlannedMealIngredient,
  readRecipeIngredientChecks,
  type PlannedMeal,
  type PlannedIngredient,
} from "@/lib/meal-planner/storage";

import type {
  RecipeIngredient,
} from "@/types/recipe";

interface Props {
  meal: PlannedMeal;
  locale: string;
  localizedIngredients?: RecipeIngredient[] | null;
}

const translations = {
  en: {
    title: "Manage ingredients",
    available: "available",
    needed: "still needed",
    have: "I have this ingredient",
    instructions:
      "Check the ingredients you already have for this meal.",
    note:
      "Changes apply only to this scheduled meal, not your pantry or the original recipe.",
    ready: "You have all the ingredients!",
    remove: "Remove ingredient",
    removed: "Ingredient removed from this meal.",
    undo: "Undo",
    empty: "There are no ingredients in this checklist.",
    loading: "Loading ingredients...",
    unavailable: "Recipe ingredients are currently unavailable.",
    initialize: "Create ingredient checklist",
    initialized: "Ingredient checklist created.",
    error: "Unable to save ingredient changes. Please try again.",
  },

  es: {
    title: "Administrar ingredientes",
    available: "disponibles",
    needed: "por conseguir",
    have: "Tengo este ingrediente",
    instructions:
      "Marca los ingredientes que ya tienes para esta comida.",
    note:
      "Los cambios solo se aplican a esta comida programada, no a tu despensa ni a la receta original.",
    ready: "¡Tienes todos los ingredientes!",
    remove: "Eliminar ingrediente",
    removed: "Ingrediente eliminado de esta comida.",
    undo: "Deshacer",
    empty: "No hay ingredientes en esta lista.",
    loading: "Cargando ingredientes...",
    unavailable: "Los ingredientes de la receta no están disponibles.",
    initialize: "Crear lista de ingredientes",
    initialized: "Lista de ingredientes creada.",
    error: "No se pudieron guardar los cambios. Inténtalo de nuevo.",
  },

  "pt-BR": {
    title: "Gerenciar ingredientes",
    available: "disponíveis",
    needed: "ainda necessários",
    have: "Tenho este ingrediente",
    instructions:
      "Marque os ingredientes que você já tem para esta refeição.",
    note:
      "As alterações se aplicam apenas a esta refeição planejada, não à sua despensa ou à receita original.",
    ready: "Você tem todos os ingredientes!",
    remove: "Remover ingrediente",
    removed: "Ingrediente removido desta refeição.",
    undo: "Desfazer",
    empty: "Não há ingredientes nesta lista.",
    loading: "Carregando ingredientes...",
    unavailable: "Os ingredientes da receita não estão disponíveis.",
    initialize: "Criar lista de ingredientes",
    initialized: "Lista de ingredientes criada.",
    error: "Não foi possível salvar as alterações. Tente novamente.",
  },
} as const;

interface RemovedIngredient {
  item: PlannedIngredient;
  index: number;
}

function normalizeIdentity(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/_/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function formatIngredient(
  ingredient: RecipeIngredient
): string {
  if (ingredient.originalText?.trim()) {
    return ingredient.originalText;
  }

  if (ingredient.measurement?.trim()) {
    return `${ingredient.measurement} ${ingredient.name}`;
  }

  return [
    ingredient.quantity,
    ingredient.unit,
    ingredient.name,
  ]
    .filter(
      (value) =>
        value !== undefined &&
        value !== null &&
        value !== ""
    )
    .join(" ");
}

function resolveLocalizedIngredient(
  item: PlannedIngredient,
  localizedIngredients?: RecipeIngredient[] | null
): RecipeIngredient {
  if (!localizedIngredients?.length) {
    return item.ingredient;
  }

  const identity = normalizeIdentity(
    item.ingredient.sourceName ??
      item.ingredient.name
  );

  // Prefer the original ingredient position.
  // This also handles repeated ingredient names.
  const keyParts = item.key.split(":");
  const originalIndex = Number(
    keyParts[keyParts.length - 1]
  );

  if (
    Number.isInteger(originalIndex) &&
    originalIndex >= 0
  ) {
    const candidate =
      localizedIngredients[originalIndex];

    if (candidate) {
      const candidateIdentity =
        normalizeIdentity(
          candidate.sourceName ??
            candidate.name
        );

      if (candidateIdentity === identity) {
        return candidate;
      }
    }
  }

  // Fall back to a canonical ingredient match.
  const matches = localizedIngredients.filter(
    (ingredient) =>
      normalizeIdentity(
        ingredient.sourceName ??
          ingredient.name
      ) === identity
  );

  const measurementMatch = matches.find(
    (ingredient) =>
      ingredient.measurement ===
      item.ingredient.measurement
  );

  if (measurementMatch) {
    return measurementMatch;
  }

  if (matches.length === 1) {
    return matches[0];
  }

  // Preserve the saved ingredient if no
  // reliable localized match is available.
  return item.ingredient;
}

export default function MealIngredientChecklist({
  meal,
  locale,
  localizedIngredients,
}: Props) {
  const language =
    locale === "es" || locale === "pt-BR"
      ? locale
      : "en";

  const t = translations[language];

  const [message, setMessage] = useState("");
  const [hasError, setHasError] = useState(false);

  const [removedIngredient, setRemovedIngredient] =
    useState<RemovedIngredient | null>(null);

  const ingredients = meal.ingredients;

  const totalCount = ingredients?.length ?? 0;

  const availableCount =
    ingredients?.filter(
      (item) => item.available
    ).length ?? 0;

  const neededCount =
    totalCount - availableCount;

  const percentage =
    totalCount > 0
      ? Math.round(
          (availableCount / totalCount) * 100
        )
      : 0;

  function showError() {
    setHasError(true);
    setMessage(t.error);
  }

  function clearMessage() {
    setHasError(false);
    setMessage("");
  }

  function initializeChecklist() {
    if (!localizedIngredients?.length) return;

    try {
      const currentMeal = getPlannedMeals().find(
        (item) => item.id === meal.id
      );

      if (!currentMeal) {
        showError();
        return;
      }

      // Do not overwrite an existing checklist,
      // including a deliberately emptied one.
      if (currentMeal.ingredients !== undefined) {
        return;
      }

      const source =
        currentMeal.source === "supabase"
          ? "supabase"
          : "api";

      const previousChecks =
        readRecipeIngredientChecks({
          id: currentMeal.recipeId,
          source,
        });

      const initialIngredients: PlannedIngredient[] =
        localizedIngredients.map(
          (ingredient, index) => ({
            key:
              `${source}:${currentMeal.recipeId}:${index}`,

            ingredient: {
              ...ingredient,
            },

            available:
              previousChecks[index] ?? false,
          })
        );

      const updated = updatePlannedMeal(
        currentMeal.id,
        {
          ingredients: initialIngredients,
        }
      );

      if (!updated) {
        showError();
        return;
      }

      setHasError(false);
      setMessage(t.initialized);
    } catch {
      showError();
    }
  }

  function toggleIngredient(
    ingredientKey: string,
    available: boolean
  ) {
    try {
      const updated =
        updatePlannedMealIngredient(
          meal.id,
          ingredientKey,
          available
        );

      if (!updated) {
        showError();
        return;
      }

      clearMessage();
    } catch {
      showError();
    }
  }

  function removeIngredient(
    ingredientKey: string
  ) {
    try {
      const currentMeal = getPlannedMeals().find(
        (item) => item.id === meal.id
      );

      if (!currentMeal?.ingredients) {
        showError();
        return;
      }

      const index =
        currentMeal.ingredients.findIndex(
          (item) => item.key === ingredientKey
        );

      if (index === -1) return;

      const removed =
        currentMeal.ingredients[index];

      const updatedIngredients =
        currentMeal.ingredients.filter(
          (item) => item.key !== ingredientKey
        );

      const updated = updatePlannedMeal(
        meal.id,
        {
          ingredients: updatedIngredients,
        }
      );

      if (!updated) {
        showError();
        return;
      }

      setRemovedIngredient({
        item: removed,
        index,
      });

      setHasError(false);
      setMessage(t.removed);
    } catch {
      showError();
    }
  }

  function undoRemoveIngredient() {
    if (!removedIngredient) return;

    try {
      const currentMeal = getPlannedMeals().find(
        (item) => item.id === meal.id
      );

      if (!currentMeal?.ingredients) {
        showError();
        return;
      }

      const updatedIngredients = [
        ...currentMeal.ingredients,
      ];

      if (
        !updatedIngredients.some(
          (item) =>
            item.key === removedIngredient.item.key
        )
      ) {
        updatedIngredients.splice(
          Math.min(
            removedIngredient.index,
            updatedIngredients.length
          ),
          0,
          removedIngredient.item
        );
      }

      const updated = updatePlannedMeal(
        meal.id,
        {
          ingredients: updatedIngredients,
        }
      );

      if (!updated) {
        showError();
        return;
      }

      setRemovedIngredient(null);
      clearMessage();
    } catch {
      showError();
    }
  }

  return (
    <section
      className="mt-4 rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-3"
      aria-label={`${t.title}: ${meal.title}`}
    >
      {ingredients !== undefined && (
        <div className="mb-3">
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium"
            aria-live="polite"
          >
            <span className="text-[var(--foreground)]">
              {availableCount} / {totalCount}{" "}
              {t.available}
            </span>

            <span className="text-[var(--text-muted)]">
              {neededCount} {t.needed}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={t.available}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
            className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border-color)]"
          >
            <div
              className="h-full rounded-full bg-[var(--fsm-accent)] transition-all duration-300"
              style={{
                width: `${percentage}%`,
              }}
            />
          </div>

          {totalCount > 0 &&
            neededCount === 0 && (
              <p className="mt-2 text-xs font-semibold text-green-700">
                {t.ready}
              </p>
            )}
        </div>
      )}

      <details className="group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg py-2 text-sm font-semibold text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fsm-accent)] [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <span aria-hidden="true">
              🛒
            </span>

            {t.title}

            {ingredients !== undefined && (
              <span className="text-xs font-normal text-[var(--text-muted)]">
                ({totalCount})
              </span>
            )}
          </span>

          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>

        <div className="mt-2 border-t border-[var(--border-color)] pt-3">
          {ingredients === undefined ? (
            <div className="space-y-3">
              {localizedIngredients === undefined ? (
                <p
                  role="status"
                  className="text-sm text-[var(--text-muted)]"
                >
                  {t.loading}
                </p>
              ) : !localizedIngredients?.length ? (
                <p className="text-sm text-[var(--text-muted)]">
                  {t.unavailable}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={initializeChecklist}
                  className="btn-primary text-sm"
                >
                  {t.initialize}
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-3 text-xs leading-relaxed text-[var(--text-muted)]">
                {t.instructions}
              </p>

              {ingredients.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  {t.empty}
                </p>
              ) : (
                <ul className="space-y-2">
                  {ingredients.map((item) => {
                    const displayIngredient =
                      resolveLocalizedIngredient(
                        item,
                        localizedIngredients
                      );

                    const displayText =
                      formatIngredient(
                        displayIngredient
                      );

                    return (
                      <li
                        key={item.key}
                        className="flex items-center gap-2 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] p-2"
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={item.available}
                            onChange={(event) =>
                              toggleIngredient(
                                item.key,
                                event.target.checked
                              )
                            }
                            aria-label={`${t.have}: ${displayText}`}
                            className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--fsm-accent)]"
                          />

                          <span
                            className={`min-w-0 break-words text-sm leading-relaxed ${
                              item.available
                                ? "text-[var(--text-muted)] line-through"
                                : "text-[var(--foreground)]"
                            }`}
                          >
                            {displayText}
                          </span>
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            removeIngredient(
                              item.key
                            )
                          }
                          aria-label={`${t.remove}: ${displayText}`}
                          title={t.remove}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fsm-accent)]"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                          >
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="m19 6-1 14H6L5 6" />
                            <path d="M10 10v6" />
                            <path d="M14 10v6" />
                          </svg>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                {t.note}
              </p>
            </>
          )}

          {message && (
            <p
              role="status"
              className={`mt-3 text-xs font-medium ${
                hasError
                  ? "text-red-700"
                  : "text-[var(--foreground)]"
              }`}
            >
              {message}
            </p>
          )}

          {removedIngredient && (
            <button
              type="button"
              onClick={undoRemoveIngredient}
              className="mt-2 text-xs font-semibold text-[var(--fsm-accent)] hover:underline"
            >
              {t.undo}
            </button>
          )}
        </div>
      </details>
    </section>
  );
}

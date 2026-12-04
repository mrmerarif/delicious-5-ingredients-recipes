
"use client";

import { useSyncExternalStore } from "react";

import type {
  Recipe,
  RecipeIngredient,
} from "../../types/recipe";

import type { Dictionary } from "../../lib/i18n/dictionaries";

import {
  getRecipeIngredientStorageKey,
  readRecipeIngredientChecks,
  saveRecipeIngredientChecks,
  RECIPE_INGREDIENTS_UPDATED,
} from "../../lib/meal-planner/storage";

interface RecipeIngredientsProps {
  recipe: Recipe;
  dictionary: Dictionary;
  pantryLabels?: string[];
}

function formatIngredient(
  ingredient: RecipeIngredient
): string {
  if (ingredient.originalText) {
    return ingredient.originalText;
  }

  return [
    ingredient.quantity,
    ingredient.unit,
    ingredient.name,
  ]
    .filter(
      (part) =>
        part !== undefined &&
        part !== null &&
        part !== ""
    )
    .join(" ");
}

// Listen for changes from the recipe checklist,
// Cooking Dashboard, and other browser tabs.
function subscribeToStorage(
  callback: () => void
): () => void {
  window.addEventListener(
    "storage",
    callback
  );

  window.addEventListener(
    RECIPE_INGREDIENTS_UPDATED,
    callback
  );

  return () => {
    window.removeEventListener(
      "storage",
      callback
    );

    window.removeEventListener(
      RECIPE_INGREDIENTS_UPDATED,
      callback
    );
  };
}

function readStoredIngredients(
  storageKey: string
): string {
  try {
    return (
      window.localStorage.getItem(storageKey) ??
      "[]"
    );
  } catch {
    return "[]";
  }
}

export default function RecipeIngredients({
  recipe,
  dictionary,
  pantryLabels,
}: RecipeIngredientsProps) {
  const storageKey =
    getRecipeIngredientStorageKey(recipe);

  const storedValue = useSyncExternalStore(
    subscribeToStorage,
    () => readStoredIngredients(storageKey),
    () => "[]"
  );

  let savedChecks: boolean[] = [];

  try {
    const parsed: unknown =
      JSON.parse(storedValue);

    if (
      Array.isArray(parsed) &&
      parsed.every(
        (item) => typeof item === "boolean"
      )
    ) {
      savedChecks = parsed;
    }
  } catch {
    savedChecks = [];
  }

  // Preserve selections when switching languages.
  // Ingredient positions remain consistent across
  // localized versions of the same recipe.
  const checkedIngredients =
    recipe.ingredients.map(
      (_, index) => savedChecks[index] ?? false
    );

  function toggleIngredient(index: number) {
    // Read the latest selections before updating
    // to avoid overwriting another recent change.
    const current =
      readRecipeIngredientChecks(recipe);

    const updated = recipe.ingredients.map(
      (_, ingredientIndex) =>
        ingredientIndex === index
          ? !(current[ingredientIndex] ?? false)
          : current[ingredientIndex] ?? false
    );

    try {
      saveRecipeIngredientChecks(
        recipe,
        updated
      );
    } catch (error) {
      console.error(
        "Unable to save ingredient selections:",
        error
      );
    }
  }

  function clearAllIngredients() {
    const cleared =
      recipe.ingredients.map(() => false);

    try {
      saveRecipeIngredientChecks(
        recipe,
        cleared
      );
    } catch (error) {
      console.error(
        "Unable to clear ingredient selections:",
        error
      );
    }
  }

  const availableCount =
    checkedIngredients.filter(Boolean).length;

  const missingCount =
    recipe.ingredients.length - availableCount;

  return (
    <section
      aria-labelledby="recipe-ingredients-title"
    >
      <div className="mb-6 flex flex-col items-start gap-1">
        <h2
          id="recipe-ingredients-title"
          className="text-2xl font-bold text-[var(--foreground)]"
        >
          {dictionary.recipes.ingredients}
        </h2>

        <span className="text-xs font-medium text-[var(--text-muted)]">
          {dictionary.recipes.haveIngredient}
        </span>
      </div>

      <ul className="space-y-3">
        {recipe.ingredients.map(
          (ingredient, index) => {
            const checked =
              checkedIngredients[index];

            return (
              <li
                key={`${recipe.source}:${recipe.id}:${index}`}
                className="rounded-lg bg-[var(--surface-muted)] p-3 text-[var(--foreground)]"
              >
                <label className="flex cursor-pointer items-center gap-3">
                  <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleIngredient(index)
                      }
                      aria-label={`${dictionary.recipes.haveIngredient}: ${ingredient.name}`}
                      className="peer h-4 w-4 cursor-pointer appearance-none rounded-full border border-gray-400 bg-white transition-colors checked:border-[var(--fsm-accent)] checked:bg-[var(--fsm-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fsm-accent)]"
                    />

                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="pointer-events-none absolute h-3 w-3 text-white opacity-0 peer-checked:opacity-100"
                    >
                      <path
                        d="M3.5 8L6.5 11L12.5 5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>

                  <span className="text-sm leading-relaxed">
                    {formatIngredient(ingredient)}
                  </span>
                </label>

                {/* Pantry inventory and personal
                    recipe selections are separate.

                    When an ingredient is manually
                    checked, prioritize the user's
                    personal recipe selection. */}
                {!checked &&
                  pantryLabels?.[index] && (
                    <span className="mt-1 block pl-7 text-xs font-semibold text-[var(--text-muted)]">
                      {pantryLabels[index]}
                    </span>
                  )}
              </li>
            );
          }
        )}
      </ul>

      <div
        className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--text-muted)]"
        aria-live="polite"
      >
        <span>
          <strong className="text-[var(--foreground)]">
            {availableCount}
          </strong>{" "}
          {dictionary.recipes.availableCount}
        </span>

        <span>
          <strong className="text-[var(--foreground)]">
            {missingCount}
          </strong>{" "}
          {dictionary.recipes.missingCount}
        </span>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={clearAllIngredients}
          disabled={availableCount === 0}
          className="text-sm font-medium text-[var(--fsm-accent)] hover:underline disabled:cursor-not-allowed disabled:opacity-40"
        >
          {dictionary.search.clearAll}
        </button>
      </div>
    </section>
  );
}

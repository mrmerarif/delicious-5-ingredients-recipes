
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  combineIngredients,
} from "@/lib/meal-planner/shopping-list";

import {
  ingredientLabel,
  ingredientIdentity,
} from "@/lib/recipes/vocabulary";

import {
  getPlannedMeals,
  MEAL_PLANNER_UPDATED,
  readRecipeIngredientChecks,
  type PlannedMeal,
  type PlannedIngredient,
} from "@/lib/meal-planner/storage";

import type { Locale } from "@/lib/i18n/config";

import type {
  RecipeIngredient,
} from "@/types/recipe";

export interface ShoppingRecipe {
  id: string;
  title: string | null;
  ingredients: RecipeIngredient[] | null;
}

interface Props {
  locale: Locale;

  // Retained for compatibility with the
  // existing MealPlannerContent component.
  recipeIds?: string[];

  pantryKeys?: string[] | null;

  // Shared data supplied by MealPlannerContent
  // after the next integration step.
  meals?: PlannedMeal[];
  recipes?: ShoppingRecipe[] | null;
}

const copy = {
  en: {
    title: "Combined Shopping List",
    description:
      "Ingredients still needed for your scheduled meals.",
    loading: "Loading ingredients...",
    incomplete:
      "Some recipe ingredients could not be loaded. The shopping list may be incomplete.",
    empty: "No ingredients left to buy.",
    needed: "still needed",
    byRecipe: "Shopping list by recipe",
    combined: "Combined ingredient quantities",
    breakfast: "Breakfast",
    lunch: "Lunch",
    dinner: "Dinner",
    snack: "Snack",
    view: "View Recipe",
    pantry: "In your pantry — check quantity",
    pantryUnavailable:
      "Pantry information is currently unavailable.",
    note:
      "Ingredients marked as available or removed from a scheduled meal are excluded.",
    quantityNote:
      "Compatible measurements are combined. Other measurements are listed separately.",
    legacy:
      "Based on your current recipe checklist. Open the scheduled meal to create its own checklist.",
  },

  es: {
    title: "Lista de compras combinada",
    description:
      "Ingredientes que todavía necesitas para tus comidas programadas.",
    loading: "Cargando ingredientes...",
    incomplete:
      "No se pudieron cargar algunos ingredientes. La lista de compras puede estar incompleta.",
    empty: "No quedan ingredientes por comprar.",
    needed: "por conseguir",
    byRecipe: "Lista de compras por receta",
    combined: "Cantidades combinadas de ingredientes",
    breakfast: "Desayuno",
    lunch: "Almuerzo",
    dinner: "Cena",
    snack: "Merienda",
    view: "Ver receta",
    pantry: "En tu despensa — verifica la cantidad",
    pantryUnavailable:
      "La información de tu despensa no está disponible.",
    note:
      "Los ingredientes marcados como disponibles o eliminados de una comida no se incluyen.",
    quantityNote:
      "Las medidas compatibles se combinan. Las demás se muestran por separado.",
    legacy:
      "Basado en tu lista actual de la receta. Abre la comida programada para crear su propia lista.",
  },

  "pt-BR": {
    title: "Lista de compras combinada",
    description:
      "Ingredientes que ainda faltam para suas refeições planejadas.",
    loading: "Carregando ingredientes...",
    incomplete:
      "Não foi possível carregar alguns ingredientes. A lista de compras pode estar incompleta.",
    empty: "Não há mais ingredientes para comprar.",
    needed: "ainda necessários",
    byRecipe: "Lista de compras por receita",
    combined: "Quantidades combinadas de ingredientes",
    breakfast: "Café da manhã",
    lunch: "Almoço",
    dinner: "Jantar",
    snack: "Lanche",
    view: "Ver receita",
    pantry: "Na sua despensa — confira a quantidade",
    pantryUnavailable:
      "As informações da sua despensa não estão disponíveis.",
    note:
      "Ingredientes marcados como disponíveis ou removidos de uma refeição não são incluídos.",
    quantityNote:
      "Medidas compatíveis são combinadas. As demais são exibidas separadamente.",
    legacy:
      "Baseado na lista atual da receita. Abra a refeição planejada para criar sua própria lista.",
  },
} as const;

const unitLabels: Record<
  Locale,
  Record<string, string>
> = {
  en: {
    cup: "cup",
    tbsp: "tbsp",
    tsp: "tsp",
    g: "g",
    ml: "ml",
    oz: "oz",
    lb: "lb",
  },

  es: {
    cup: "taza(s)",
    tbsp: "cda.",
    tsp: "cdta.",
    g: "g",
    ml: "ml",
    oz: "oz",
    lb: "lb",
  },

  "pt-BR": {
    cup: "xícara(s)",
    tbsp: "colher(es) de sopa",
    tsp: "colher(es) de chá",
    g: "g",
    ml: "ml",
    oz: "oz",
    lb: "lb",
  },
};

function formatDate(
  date: string,
  locale: Locale
): string {
  const [year, month, day] =
    date.split("-").map(Number);

  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(
    new Date(year, month - 1, day)
  );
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

function resolveIngredient(
  item: PlannedIngredient,
  localizedIngredients?: RecipeIngredient[] | null
): RecipeIngredient {
  if (!localizedIngredients?.length) {
    return item.ingredient;
  }

  const identity = ingredientIdentity(
    item.ingredient.sourceName ??
      item.ingredient.name
  );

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

    if (
      candidate &&
      ingredientIdentity(
        candidate.sourceName ??
          candidate.name
      ) === identity
    ) {
      return candidate;
    }
  }

  const matches =
    localizedIngredients.filter(
      (ingredient) =>
        ingredientIdentity(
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

  return item.ingredient;
}

function getMealIngredients(
  meal: PlannedMeal,
  recipe?: ShoppingRecipe
): PlannedIngredient[] | null {
  // Existing independent checklist takes priority.
  // An empty checklist must remain empty.
  if (meal.ingredients !== undefined) {
    return meal.ingredients;
  }

  if (!recipe?.ingredients) {
    return null;
  }

  // Backward compatibility for older meals
  // that do not have an ingredient snapshot.
  const source =
    meal.source === "supabase"
      ? "supabase"
      : "api";

  const previousChecks =
    readRecipeIngredientChecks({
      id: meal.recipeId,
      source,
    });

  return recipe.ingredients.map(
    (ingredient, index) => ({
      key:
        `${source}:${meal.recipeId}:${index}`,

      ingredient: {
        ...ingredient,
      },

      available:
        previousChecks[index] ?? false,
    })
  );
}

export default function ShoppingList({
  locale,
  recipeIds,
  pantryKeys,
  meals: suppliedMeals,
  recipes: suppliedRecipes,
}: Props) {
  const t = copy[locale];

  const [storedMeals, setStoredMeals] =
    useState<PlannedMeal[]>([]);

  const [storageReady, setStorageReady] =
    useState(false);

  const [loadedRecipes, setLoadedRecipes] =
    useState<{
      key: string;
      recipes: ShoppingRecipe[];
    } | null>(null);

  // The parent component will supply meals
  // after Step 7. Until then, retain support
  // for the current Meal Planner interface.
  useEffect(() => {
    if (suppliedMeals !== undefined) return;

    const refresh = () => {
      setStoredMeals(getPlannedMeals());
      setStorageReady(true);
    };

    refresh();

    window.addEventListener(
      MEAL_PLANNER_UPDATED,
      refresh
    );

    window.addEventListener(
      "storage",
      refresh
    );

    return () => {
      window.removeEventListener(
        MEAL_PLANNER_UPDATED,
        refresh
      );

      window.removeEventListener(
        "storage",
        refresh
      );
    };
  }, [suppliedMeals]);

  const meals =
    suppliedMeals ??
    storedMeals.filter(
      (meal) =>
        !recipeIds ||
        recipeIds.includes(meal.recipeId)
    );

  const ready =
    suppliedMeals !== undefined ||
    storageReady;

  const idsKey = JSON.stringify(
    [
      ...new Set(
        meals
          .filter(
            (meal) =>
              meal.source !== "supabase" &&
              /^\d{1,20}$/.test(meal.recipeId)
          )
          .map((meal) => meal.recipeId)
      ),
    ].sort()
  );

  const requestKey =
    `${locale}:${idsKey}`;

  // Temporary compatibility loader.
  // Step 7 will supply shared API results
  // to both the checklist and shopping list.
  useEffect(() => {
    if (suppliedRecipes !== undefined) {
      return;
    }

    const controller =
      new AbortController();

    async function load() {
      const ids: string[] =
        JSON.parse(idsKey);

      const results: ShoppingRecipe[] = [];

      for (
        let offset = 0;
        offset < ids.length;
        offset += 10
      ) {
        const batch = ids.slice(
          offset,
          offset + 10
        );

        const params =
          new URLSearchParams();

        params.set("locale", locale);

        for (const id of batch) {
          params.append("id", id);
        }

        try {
          const response = await fetch(
            `/api/recipes/ingredients?${params}`,
            {
              signal: controller.signal,
              cache: "no-store",
            }
          );

          if (!response.ok) {
            throw new Error(
              "Ingredient lookup failed"
            );
          }

          const body: {
            recipes: ShoppingRecipe[];
          } = await response.json();

          results.push(...body.recipes);
        } catch {
          if (controller.signal.aborted) {
            return;
          }

          results.push(
            ...batch.map((id) => ({
              id,
              title: null,
              ingredients: null,
            }))
          );
        }
      }

      if (!controller.signal.aborted) {
        setLoadedRecipes({
          key: requestKey,
          recipes: results,
        });
      }
    }

    void load();

    return () => controller.abort();
  }, [
    idsKey,
    locale,
    requestKey,
    suppliedRecipes,
  ]);

  const recipes =
    suppliedRecipes !== undefined
      ? suppliedRecipes
      : loadedRecipes?.key === requestKey
        ? loadedRecipes.recipes
        : null;

  const recipeMap = new Map(
    recipes?.map(
      (recipe) => [recipe.id, recipe]
    )
  );

  const pantry = new Set(
    (pantryKeys ?? []).map(
      (key) => ingredientIdentity(key)
    )
  );

  const sortedMeals = [...meals].sort(
    (a, b) => {
      const dateOrder =
        a.date.localeCompare(b.date);

      if (dateOrder !== 0) {
        return dateOrder;
      }

      const mealTypes = [
        "breakfast",
        "lunch",
        "dinner",
        "snack",
      ];

      return (
        mealTypes.indexOf(a.mealType) -
        mealTypes.indexOf(b.mealType)
      );
    }
  );

  const mealGroups = sortedMeals.map(
    (meal) => {
      const recipe =
        meal.source === "supabase"
          ? undefined
          : recipeMap.get(meal.recipeId);

      const ingredients =
        getMealIngredients(meal, recipe);

      const needed =
        ingredients
          ?.filter(
            (item) => !item.available
          )
          .map((item) => ({
            key: item.key,

            ingredient: resolveIngredient(
              item,
              recipe?.ingredients
            ),

            // Preserve the saved quantities
            // for combined calculations.
            savedIngredient: item.ingredient,
          })) ?? [];

      return {
        meal,

        title:
          recipe?.title ?? meal.title,

        missingData:
          ingredients === null,

        legacy:
          meal.ingredients === undefined,

        needed,
      };
    }
  );

  const neededGroups = mealGroups.filter(
    (group) => group.needed.length > 0
  );

  const neededCount =
    neededGroups.reduce(
      (total, group) =>
        total + group.needed.length,
      0
    );

  const incomplete =
    mealGroups.some(
      (group) => group.missingData
    );

  // Preserve Samuel's quantity aggregation
  // while including only needed ingredients.
  const combined = combineIngredients(
    neededGroups.flatMap(
      (group) =>
        group.needed.map((item) => ({
          ...item.savedIngredient,

          name: item.ingredient.name,

          sourceName:
            item.savedIngredient.sourceName ??
            item.ingredient.sourceName ??
            item.savedIngredient.name,
        }))
    )
  );

  const number = new Intl.NumberFormat(
    locale,
    {
      maximumFractionDigits: 3,
    }
  );

  const loading =
    !ready || recipes === null;

  return (
    <details className="group/shopping my-6 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fsm-accent)] [&::-webkit-details-marker]:hidden">
        <div className="min-w-0">
          <span className="flex items-center gap-2 text-lg font-bold text-[var(--foreground)] sm:text-xl">
            <span aria-hidden="true">
              🛒
            </span>

            {t.title}
          </span>

          {!loading && (
            <span className="mt-1 block text-sm font-medium text-[var(--text-muted)]">
              {neededCount} {t.needed}
            </span>
          )}
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5 shrink-0 transition-transform group-open/shopping:rotate-180"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>

      <div className="mt-4 border-t border-[var(--border-color)] pt-4">
        <p className="text-sm text-[var(--text-muted)]">
          {t.description}
        </p>

        {pantryKeys === null && (
          <p
            role="status"
            className="mt-3 text-sm text-[var(--text-muted)]"
          >
            {t.pantryUnavailable}
          </p>
        )}

        {loading ? (
          <p
            role="status"
            className="mt-4 text-sm text-[var(--text-muted)]"
          >
            {t.loading}
          </p>
        ) : (
          <>
            {incomplete && (
              <p
                role="status"
                className="mt-3 rounded-lg border border-[var(--border-color)] p-3 text-sm"
              >
                {t.incomplete}
              </p>
            )}

            {neededCount === 0 &&
              !incomplete && (
                <p className="mt-4 font-medium text-green-700">
                  {t.empty}
                </p>
              )}

            {neededGroups.length > 0 && (
              <>
                <h3 className="mt-5 text-base font-bold text-[var(--foreground)]">
                  {t.byRecipe}
                </h3>

                <div className="mt-3 grid gap-4 lg:grid-cols-2">
                  {neededGroups.map(
                    (group) => (
                      <section
                        key={group.meal.id}
                        className="min-w-0 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-4"
                      >
                        <p className="text-xs font-medium text-[var(--text-muted)]">
                          {formatDate(
                            group.meal.date,
                            locale
                          )}
                          {" · "}
                          {t[group.meal.mealType]}
                        </p>

                        <h4 className="mt-2 text-base font-bold">
                          <Link
                            href={`/${locale}/recipes/${encodeURIComponent(
                              group.meal.recipeId
                            )}`}
                            className="text-[var(--foreground)] transition-colors hover:text-[var(--fsm-accent)] hover:underline"
                          >
                            {group.title}
                          </Link>
                        </h4>

                        <p className="mt-1 text-xs font-medium text-[var(--text-muted)]">
                          {group.needed.length}{" "}
                          {t.needed}
                        </p>

                        {group.legacy && (
                          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                            {t.legacy}
                          </p>
                        )}

                        <ul className="mt-3 space-y-2">
                          {group.needed.map(
                            (item) => {
                              const identity =
                                ingredientIdentity(
                                  item.ingredient.sourceName ??
                                    item.ingredient.name
                                );

                              const inPantry =
                                pantry.has(
                                  identity
                                );

                              return (
                                <li
                                  key={item.key}
                                  className="rounded-lg bg-[var(--surface-muted)] p-2"
                                >
                                  <div className="flex items-start gap-2">
                                    <span
                                      aria-hidden="true"
                                      className="mt-0.5 text-[var(--fsm-accent)]"
                                    >
                                      •
                                    </span>

                                    <div className="min-w-0">
                                      <span className="break-words text-sm leading-relaxed text-[var(--foreground)]">
                                        {formatIngredient(
                                          item.ingredient
                                        )}
                                      </span>

                                      {inPantry && (
                                        <span className="mt-1 block text-xs font-medium text-[var(--text-muted)]">
                                          {t.pantry}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </li>
                              );
                            }
                          )}
                        </ul>

                        <Link
                          href={`/${locale}/recipes/${encodeURIComponent(
                            group.meal.recipeId
                          )}`}
                          className="mt-3 inline-block text-sm font-semibold text-[var(--fsm-accent)] hover:underline"
                        >
                          {t.view}
                        </Link>
                      </section>
                    )
                  )}
                </div>

                {combined.length > 0 && (
                  <details className="mt-5 rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-4">
                    <summary className="cursor-pointer text-sm font-bold text-[var(--foreground)]">
                      {t.combined}
                    </summary>

                    <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                      {t.quantityNote}
                    </p>

                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {combined.map(
                        ({
                          key,
                          name,
                          totals,
                          separate,
                        }) => {
                          const amounts = [
                            ...[...totals].map(
                              ([unit, value]) =>
                                [
                                  number.format(
                                    value
                                  ),

                                  unitLabels[
                                    locale
                                  ][unit] ??
                                    unit,
                                ]
                                  .filter(Boolean)
                                  .join(" ")
                            ),

                            ...[...separate].map(
                              ([amount, count]) =>
                                count > 1
                                  ? `${count} × ${amount}`
                                  : amount
                            ),
                          ];

                          return (
                            <li
                              key={key}
                              className="rounded-lg bg-[var(--surface-muted)] p-3"
                            >
                              <span className="text-sm font-semibold text-[var(--foreground)]">
                                {ingredientLabel(
                                  name,
                                  locale
                                )}
                              </span>

                              {amounts.length > 0 && (
                                <span className="mt-1 block text-xs text-[var(--text-muted)]">
                                  {amounts.join(
                                    " + "
                                  )}
                                </span>
                              )}
                            </li>
                          );
                        }
                      )}
                    </ul>
                  </details>
                )}

                <p className="mt-4 text-xs leading-relaxed text-[var(--text-muted)]">
                  {t.note}
                </p>
              </>
            )}
          </>
        )}
      </div>
    </details>
  );
}

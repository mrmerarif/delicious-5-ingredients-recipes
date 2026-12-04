
import "server-only";

import {
  normalizeIngredient,
  type RecipeSummary,
} from "./searchByIngredient";

import {
  titleQueries,
  searchKey,
} from "./vocabulary";

type Meal = {
  idMeal: string;
  strMeal: string;
  strMealThumb?: string;
  strCategory?: string;
};

const base = (
  process.env.RECIPE_API_BASE_URL ??
  "https://www.themealdb.com/api/json/v1/1"
).replace(/\/$/, "");

async function meals<T>(
  endpoint: string,
  key: string,
  value: string
): Promise<T[]> {
  const response = await fetch(
    `${base}/${endpoint}.php?${new URLSearchParams({
      [key]: value,
    })}`,
    {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!response.ok) {
    throw new Error(
      `TheMealDB returned ${response.status}`
    );
  }

  const data = await response.json();

  if (data.meals === null) {
    return [];
  }

  if (!Array.isArray(data.meals)) {
    throw new Error(
      "Unexpected TheMealDB response"
    );
  }

  return data.meals;
}

export async function getIngredients() {
  const rows = await meals<{
    strIngredient: string;
  }>("list", "i", "list");

  return [
    ...new Set(
      rows
        .map((row) => row.strIngredient)
        .filter(Boolean)
    ),
  ].sort((a, b) => a.localeCompare(b));
}

export async function getCategories() {
  const rows = await meals<{
    strCategory: string;
  }>("list", "c", "list");

  return rows
    .map((row) => row.strCategory)
    .filter(Boolean)
    .sort();
}

export const maxIngredients = 5;

function summarize(meal: Meal): RecipeSummary {
  return {
    id: meal.idMeal,
    title: meal.strMeal,
    image: meal.strMealThumb ?? "",
    source: "themealdb",
  };
}

export async function lookupRecipeSummary(
  id: string
) {
  const [meal] = await meals<Meal>(
    "lookup",
    "i",
    id
  );

  return meal ? summarize(meal) : null;
}

// Search the original recipe name and known
// multilingual aliases without losing original matches.
async function findByName(
  query: string
): Promise<Meal[]> {
  const original = query.trim().slice(0, 100);

  if (!original) {
    return [];
  }

  const uniqueQueries = new Map<string, string>();

  for (const value of [
    original,
    ...titleQueries(original),
  ]) {
    const candidate = value.trim().slice(0, 100);
    const key = searchKey(candidate);

    if (key && !uniqueQueries.has(key)) {
      uniqueQueries.set(key, candidate);
    }
  }

  // Bound external API requests for each name search.
  const queries = [
    ...uniqueQueries.values(),
  ].slice(0, 4);

  const responses = await Promise.allSettled(
    queries.map((value) =>
      meals<Meal>("search", "s", value)
    )
  );

  const successful = responses.filter(
    (response) => response.status === "fulfilled"
  );

  if (!successful.length) {
    throw new Error("Recipe name search unavailable");
  }

  // Deduplicate by canonical recipe ID while
  // preserving the original search result order.
  const uniqueMeals = new Map<string, Meal>();

  for (const response of responses) {
    if (response.status !== "fulfilled") {
      continue;
    }

    for (const meal of response.value) {
      if (!uniqueMeals.has(meal.idMeal)) {
        uniqueMeals.set(meal.idMeal, meal);
      }
    }
  }

  return [...uniqueMeals.values()];
}

export async function rankSearch(
  query: string,
  ingredients: string[],
  category: string,
  minimum = 0
) {
  // Default recipes when no filters are selected.
  if (!query && !ingredients.length && !category) {
    const defaults = await Promise.allSettled(
      [
        "52772",
        "52771",
        "52977",
        "52854",
        "52874",
        "53013",
      ].map((id) =>
        meals<Meal>("lookup", "i", id)
      )
    );

    const matches = defaults.flatMap((result) =>
      result.status === "fulfilled"
        ? result.value
        : []
    );

    if (!matches.length) {
      throw new Error(
        "Default recipes unavailable"
      );
    }

    return {
      exact: matches.map(summarize),
      related: [],
    };
  }

  // Preserve canonical ingredient and category
  // filters for the external recipe provider.
  const [
    names,
    categories,
    ...ingredientLists
  ] = await Promise.all([
    query ? findByName(query) : [],

    category
      ? meals<Meal>("filter", "c", category)
      : [],

    ...ingredients.map((ingredient) =>
      meals<Meal>(
        "filter",
        "i",
        normalizeIngredient(ingredient)
      )
    ),
  ]);

  const nameIds = new Set(
    names.map((meal) => meal.idMeal)
  );

  const categoryIds = new Set(
    categories.map((meal) => meal.idMeal)
  );

  const ingredientIds = ingredientLists.map(
    (list) =>
      new Set(
        list.map((meal) => meal.idMeal)
      )
  );

  const candidates = new Map<string, Meal>();

  for (const list of [
    names,
    ...ingredientLists,
    categories,
  ]) {
    for (const meal of list) {
      if (!candidates.has(meal.idMeal)) {
        candidates.set(meal.idMeal, meal);
      }
    }
  }

  const exact: RecipeSummary[] = [];

  const alternatives: {
    recipe: RecipeSummary;
    nameMatched: boolean;
    matchedIngredients: number;
    sharedCategory?: string;
  }[] = [];

  for (const meal of candidates.values()) {
    if (
      category &&
      !categoryIds.has(meal.idMeal)
    ) {
      continue;
    }

    const nameMatched = nameIds.has(
      meal.idMeal
    );

    const matchedIngredients =
      ingredientIds.filter((ids) =>
        ids.has(meal.idMeal)
      ).length;

    if (
      (!query || nameMatched) &&
      matchedIngredients === ingredients.length
    ) {
      exact.push(summarize(meal));
    } else if (minimum > 0) {
      alternatives.push({
        recipe: summarize(meal),
        nameMatched,
        matchedIngredients,
      });
    }
  }

  const slots = Math.max(
    0,
    minimum - exact.length
  );

  // Preserve related recipe recommendations
  // using categories from exact matches.
  if (
    !category &&
    alternatives.length < slots &&
    exact.length
  ) {
    const details = await Promise.all(
      exact.slice(0, 2).map(async ({ id }) => {
        const knownCategory =
          candidates.get(id)?.strCategory;

        if (knownCategory) {
          return knownCategory;
        }

        const [meal] = await meals<Meal>(
          "lookup",
          "i",
          id
        ).catch(() => []);

        return meal?.strCategory;
      })
    );

    const sharedCategories = [
      ...new Set(
        details.filter(
          (value): value is string =>
            Boolean(value?.trim())
        )
      ),
    ];

    const suggestions = await Promise.all(
      sharedCategories.map(
        async (sharedCategory) => ({
          sharedCategory,

          recipes: await meals<Meal>(
            "filter",
            "c",
            sharedCategory
          ).catch(() => []),
        })
      )
    );

    for (const {
      sharedCategory,
      recipes,
    } of suggestions) {
      for (const meal of recipes) {
        if (alternatives.length >= slots) {
          break;
        }

        if (candidates.has(meal.idMeal)) {
          continue;
        }

        candidates.set(meal.idMeal, meal);

        alternatives.push({
          recipe: summarize(meal),
          nameMatched: false,
          matchedIngredients: 0,
          sharedCategory,
        });
      }
    }
  }

  const related = alternatives
    .sort(
      (a, b) =>
        Number(b.nameMatched) -
          Number(a.nameMatched) ||
        b.matchedIngredients -
          a.matchedIngredients
    )
    .slice(0, slots);

  return {
    exact,
    related,
  };
}

export async function findRecipes(
  query: string,
  ingredients: string[],
  category: string
): Promise<RecipeSummary[]> {
  return (
    await rankSearch(
      query,
      ingredients,
      category
    )
  ).exact;
}

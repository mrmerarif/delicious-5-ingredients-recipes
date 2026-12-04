
import {
  getLocalizedRecipe,
} from "@/lib/recipes/getLocalizedRecipe";

import {
  isValidLocale,
  type Locale,
} from "@/lib/i18n/config";

import type {
  RecipeIngredient,
} from "@/types/recipe";

const MAX_RECIPE_IDS = 10;
const BATCH_SIZE = 4;

interface RecipeIngredientsResult {
  id: string;
  title: string | null;
  ingredients: RecipeIngredient[] | null;
}

/**
 * Load localized recipe information using
 * the centralized recipe localization service.
 *
 * The Meal Planner must never trigger new
 * automatic Google Translation requests.
 */
async function loadRecipe(
  id: string,
  locale: Locale
): Promise<RecipeIngredientsResult> {
  try {
    const recipe = await getLocalizedRecipe(
      id,
      locale,
      {
        allowAutomatic: false,
      }
    );

    if (!recipe) {
      return {
        id,
        title: null,
        ingredients: null,
      };
    }

    return {
      id,
      title: recipe.title,
      ingredients: recipe.ingredients,
    };
  } catch (error) {
    console.error(
      "Unable to load recipe ingredients:",
      id,
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return {
      id,
      title: null,
      ingredients: null,
    };
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);

  // Remove duplicate recipe IDs.
  const ids = [
    ...new Set(
      url.searchParams.getAll("id")
    ),
  ];

  const requestedLocale =
    url.searchParams.get("locale") ?? "en";

  // Validate the requested language.
  if (!isValidLocale(requestedLocale)) {
    return Response.json(
      {
        error: "Unsupported language",
      },
      {
        status: 400,
      }
    );
  }

  const locale: Locale = requestedLocale;

  // Preserve existing request validation
  // and maximum batch size.
  if (
    !ids.length ||
    ids.length > MAX_RECIPE_IDS ||
    ids.some(
      (id) => !/^\d{1,20}$/.test(id)
    )
  ) {
    return Response.json(
      {
        error: "Expected 1 to 10 recipe IDs",
      },
      {
        status: 400,
      }
    );
  }

  const recipes: RecipeIngredientsResult[] = [];

  // Limit simultaneous provider and database
  // requests when loading multiple saved meals.
  for (
    let offset = 0;
    offset < ids.length;
    offset += BATCH_SIZE
  ) {
    const batch = ids.slice(
      offset,
      offset + BATCH_SIZE
    );

    const results = await Promise.all(
      batch.map(
        (id) => loadRecipe(id, locale)
      )
    );

    recipes.push(...results);
  }

  return Response.json(
    {
      locale,
      recipes,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

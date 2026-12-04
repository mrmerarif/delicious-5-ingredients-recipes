
/**
 * Delicious 5 Ingredients Recipes
 * Localized recipe coordinator.
 *
 * Retrieves recipes, checks stored translations,
 * and optionally requests and saves translations.
 *
 * Reuses persistent recipe title and ingredient
 * translations when a complete translation
 * is not available.
 */

import "server-only";

import { createHash } from "node:crypto";

import type { Locale } from "../i18n/config";

import type {
  Recipe,
  RecipeIngredient,
} from "../../types/recipe";

import { getRecipeById } from "./getRecipeById";

import {
  getLocalizedIngredients,
} from "./getLocalizedIngredients";

import {
  getCachedTranslation,
  saveTranslation,
} from "../translation/cache";

import {
  getSharedTranslation,
} from "../translation/shared";

import {
  googleTranslationProvider,
} from "../translation/google";

interface LocalizationOptions {
  allowAutomatic?: boolean;
}

/**
 * Preserve existing recipe translation cache keys.
 */
export function createRecipeHash(
  recipe: Recipe
): string {
  const sourceContent = JSON.stringify({
    title: recipe.title,

    description: recipe.description ?? "",

    // Keep enrichment fields out of existing
    // translation cache keys.
    ingredients: recipe.ingredients.map(
      ({
        name,
        originalText,
        quantity,
        unit,
      }) => ({
        name,
        originalText,
        quantity,
        unit,
      })
    ),

    instructions: recipe.instructions,
  });

  return createHash("sha256")
    .update(sourceContent)
    .digest("hex");
}

/**
 * Preserve the original ingredient identity
 * and measurement information.
 */
function preserveIngredientIdentity(
  original: RecipeIngredient,
  translated: RecipeIngredient
): RecipeIngredient {
  return {
    ...original,
    ...translated,

    sourceName:
      original.sourceName ?? original.name,

    measurement: original.measurement,
    quantity: original.quantity,
    unit: original.unit,
  };
}

/**
 * Apply a complete cached translation without
 * losing canonical ingredient information.
 */
function preserveRecipeIngredients(
  original: Recipe,
  translated: Recipe
): Recipe {
  if (
    original.ingredients.length !==
    translated.ingredients.length
  ) {
    return {
      ...translated,
      ingredients: original.ingredients,
    };
  }

  return {
    ...translated,

    ingredients: original.ingredients.map(
      (ingredient, index) =>
        preserveIngredientIdentity(
          ingredient,
          translated.ingredients[index]
        )
    ),
  };
}

/**
 * Localize an ingredient's display name
 * without changing its original identity,
 * quantity or measurement.
 */
function localizeIngredientText(
  ingredient: RecipeIngredient,
  name: string
): RecipeIngredient {
  const sourceName =
    ingredient.sourceName ?? ingredient.name;

  if (name === ingredient.name) {
    return {
      ...ingredient,
      sourceName,
    };
  }

  const measurement =
    ingredient.measurement ??
    [
      ingredient.quantity,
      ingredient.unit,
    ]
      .filter(
        (value) =>
          value !== undefined &&
          value !== null &&
          value !== ""
      )
      .join(" ");

  let originalText: string;

  if (measurement) {
    originalText = `${measurement} ${name}`;
  } else if (ingredient.originalText) {
    // Preserve additional ingredient text
    // when no separate measurement exists.
    const text = ingredient.originalText;

    const position = text
      .toLowerCase()
      .lastIndexOf(
        ingredient.name.toLowerCase()
      );

    originalText =
      position >= 0
        ? text.slice(0, position) +
          name +
          text.slice(
            position + ingredient.name.length
          )
        : text === name
          ? text
          : `${text} (${name})`;
  } else {
    originalText = name;
  }

  return {
    ...ingredient,
    sourceName,
    name,
    originalText,
  };
}

/**
 * Cache-only fallback localization.
 *
 * Retrieves shared recipe titles and ingredient
 * labels without making Google API requests.
 *
 * Descriptions and instructions remain original
 * until a complete translation is available.
 */
async function localizeFromSharedCache(
  recipe: Recipe,
  locale: Locale
): Promise<Recipe> {
  const ingredientNames =
    recipe.ingredients.map(
      (ingredient) =>
        ingredient.sourceName ??
        ingredient.name
    );

  const [title, localizedIngredients] =
    await Promise.all([
      getSharedTranslation({
        text: recipe.title,
        contentType: "recipe_title",
        sourceLocale: "en",
        targetLocale: locale,
        allowAutomatic: false,
      }).catch(() => recipe.title),

      getLocalizedIngredients(
        ingredientNames,
        locale
      ).catch(() =>
        ingredientNames.map((name) => ({
          name,
          label: name,
        }))
      ),
    ]);

  const labels = new Map(
    localizedIngredients.map(
      (ingredient) => [
        ingredient.name,
        ingredient.label,
      ]
    )
  );

  return {
    ...recipe,

    title,
    imageAlt: title,

    ingredients: recipe.ingredients.map(
      (ingredient) => {
        const sourceName =
          ingredient.sourceName ??
          ingredient.name;

        const name =
          labels.get(sourceName) ??
          ingredient.name;

        return localizeIngredientText(
          ingredient,
          name
        );
      }
    ),
  };
}

/**
 * Request a complete recipe translation.
 *
 * Existing translation usage limits and
 * environment restrictions remain in effect.
 */
async function translateRecipe(
  recipe: Recipe,
  locale: Locale
): Promise<Recipe> {
  const texts = [
    recipe.title,
    recipe.description ?? "",

    ...recipe.ingredients.map(
      (ingredient) => ingredient.name
    ),

    ...recipe.ingredients.map(
      (ingredient) =>
        ingredient.originalText ?? ""
    ),

    ...recipe.instructions,
  ];

  // Avoid sending empty strings for translation.
  const nonEmptyTexts = texts.filter(
    (text) => text.trim().length > 0
  );

  const result =
    await googleTranslationProvider.translate({
      texts: nonEmptyTexts,
      sourceLocale: "en",
      targetLocale: locale,
    });

  let translatedIndex = 0;

  const translatedTexts = texts.map((text) =>
    text.trim().length > 0
      ? result.texts[translatedIndex++]
      : text
  );

  let index = 0;

  const title = translatedTexts[index++];

  const description = translatedTexts[index++];

  const ingredientNames = recipe.ingredients.map(
    () => translatedTexts[index++]
  );

  const ingredientTexts = recipe.ingredients.map(
    () => translatedTexts[index++]
  );

  const instructions = recipe.instructions.map(
    () => translatedTexts[index++]
  );

  return {
    ...recipe,

    title,

    description: description || undefined,

    imageAlt: title,

    ingredients: recipe.ingredients.map(
      (ingredient, ingredientIndex) => ({
        ...ingredient,

        sourceName:
          ingredient.sourceName ??
          ingredient.name,

        name: ingredientNames[ingredientIndex],

        originalText:
          ingredientTexts[ingredientIndex] ||
          undefined,
      })
    ),

    instructions,
  };
}

/**
 * Central recipe localization service.
 *
 * Translation priority:
 *
 * 1. Original recipe for English.
 * 2. Existing complete cached translation.
 * 3. Complete automatic translation, if allowed.
 * 4. Shared persistent title and ingredient cache.
 * 5. Existing ingredient vocabulary.
 * 6. Original content when unavailable.
 */
export async function getLocalizedRecipe(
  id: string,
  locale: Locale,
  options: LocalizationOptions = {}
): Promise<Recipe | null> {
  const recipe = await getRecipeById(id);

  if (!recipe) {
    return null;
  }

  if (locale === "en") {
    return recipe;
  }

  const sourceHash = createRecipeHash(recipe);

  const cached = await getCachedTranslation(
    recipe,
    locale,
    sourceHash
  ).catch(() => null);

  if (cached) {
    return preserveRecipeIngredients(
      recipe,
      cached
    );
  }

  const allowAutomatic =
    options.allowAutomatic !== false &&
    process.env.ENABLE_AUTOMATIC_RECIPE_TRANSLATION ===
      "true";

  if (!allowAutomatic) {
    return localizeFromSharedCache(
      recipe,
      locale
    );
  }

  try {
    const translatedRecipe =
      await translateRecipe(recipe, locale);

    await saveTranslation({
      recipe: translatedRecipe,
      locale,
      sourceHash,
      method: "automatic",
    });

    return translatedRecipe;
  } catch (error) {
    console.error(
      "Unable to translate recipe:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    // Continue displaying available cached
    // translations if automatic translation fails.
    return localizeFromSharedCache(
      recipe,
      locale
    );
  }
}

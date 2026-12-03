
/**
 * Delicious 5 Ingredients Recipes
 * Shared persistent recipe title localization.
 */

import "server-only";

import type { Locale } from "../i18n/config";
import type { SuggestedRecipe } from "../../types/recipe";

import { getRecipeById } from "./getRecipeById";

import {
  createRecipeHash,
} from "./getLocalizedRecipe";

import {
  getCachedTranslation,
} from "../translation/cache";

import {
  getSharedTranslation,
} from "../translation/shared";

export async function getLocalizedRecipeTitles<
  T extends Pick<
    SuggestedRecipe,
    "id" | "title" | "imageAlt"
  >
>(
  recipes: T[],
  locale: Locale,
  allowAutomatic = false
): Promise<T[]> {
  if (locale === "en" || !recipes.length) {
    return recipes;
  }

  const localizedRecipes: T[] = [];

  // Small batches prevent excessive simultaneous
  // database and recipe provider requests.
  const batchSize = 4;

  for (
    let index = 0;
    index < recipes.length;
    index += batchSize
  ) {
    const batch = recipes.slice(
      index,
      index + batchSize
    );

    const localizedBatch = await Promise.all(
      batch.map(async (recipe): Promise<T> => {
        try {
          const originalRecipe =
            await getRecipeById(recipe.id);

          if (originalRecipe) {
            const cached =
              await getCachedTranslation(
                originalRecipe,
                locale,
                createRecipeHash(originalRecipe)
              );

            // Complete recipe translations take
            // priority over lightweight title translations.
            if (cached?.title) {
              return {
                ...recipe,
                title: cached.title,
                imageAlt: cached.title,
              };
            }
          }

          const title =
            await getSharedTranslation({
              text:
                originalRecipe?.title ??
                recipe.title,
              contentType: "recipe_title",
              sourceLocale: "en",
              targetLocale: locale,
              allowAutomatic,
            });

          return {
            ...recipe,
            title,
            imageAlt: title,
          };
        } catch {
          return recipe;
        }
      })
    );

    localizedRecipes.push(...localizedBatch);
  }

  return localizedRecipes;
}

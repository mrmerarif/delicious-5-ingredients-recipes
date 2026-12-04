
/**
 * Delicious 5 Ingredients Recipes
 * Lightweight recipe title localization.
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

import { getSharedTitleTranslations } from "../translation/shared-titles";

export async function getLocalizedRecipeTitles<
  T extends Pick<
    SuggestedRecipe,
    "id" | "title" | "imageAlt"
  >
>(
  recipes: T[],
  locale: Locale
): Promise<T[]> {
  if (locale === "en" || !recipes.length) {
    return recipes;
  }

  const localizedRecipes = await Promise.all(
    recipes.map(async (recipe) => {
      try {
        const originalRecipe =
          await getRecipeById(recipe.id);

        if (!originalRecipe) {
          return {
            recipe,
            translated: false,
          };
        }

        const cached =
          await getCachedTranslation(
            originalRecipe,
            locale,
            createRecipeHash(originalRecipe)
          );

        if (cached?.title) {
          return {
            recipe: {
              ...recipe,
              title: cached.title,
              imageAlt: cached.title,
            },
            translated: true,
          };
        }
      } catch {
        // Continue using the original title.
      }

      return {
        recipe,
        translated: false,
      };
    })
  );

  const missing = localizedRecipes.filter(
    (item) => !item.translated
  );

  if (!missing.length) {
    return localizedRecipes.map(
      (item) => item.recipe
    );
  }

  const titles = await getSharedTitleTranslations(missing.map(({ recipe }) => recipe.title), locale);
  return localizedRecipes.map(({ recipe, translated }) => {
    const title = translated ? undefined : titles.get(recipe.title);
    return title ? { ...recipe, title, imageAlt: title } : recipe;
  });
}

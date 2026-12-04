
import Link from "next/link";

import RecipeCard from "../recipes/RecipeCard";

import {
  getRecipeById,
} from "../../lib/recipes/getRecipeById";

import {
  getLocalizedRecipeTitles,
} from "../../lib/recipes/getLocalizedRecipeTitles";

import type { Recipe } from "../../types/recipe";
import type { Locale } from "../../lib/i18n/config";
import type { Dictionary } from "../../lib/i18n/dictionaries";

interface FeaturedRecipesProps {
  locale: Locale;
  dictionary: Dictionary;
}

const FEATURED_RECIPE_IDS = [
  "53011",
  "52777",
  "53008",
  "53058",
  "52839",
  "53255",
] as const;

export default async function FeaturedRecipes({
  locale,
  dictionary,
}: FeaturedRecipesProps) {
  const results = await Promise.allSettled(
    FEATURED_RECIPE_IDS.map((id) =>
      getRecipeById(id)
    )
  );

  const originalRecipes: Recipe[] =
    results.flatMap((result) => {
      if (
        result.status !== "fulfilled" ||
        !result.value
      ) {
        return [];
      }

      return [
        {
          ...result.value,
          isFeatured: true,
        },
      ];
    });

  const recipes =
    await getLocalizedRecipeTitles(
      originalRecipes,
      locale,
      true
    );

  return (
    <section
      id="featured-recipes"
      aria-labelledby="featured-recipes-title"
      className="section-spacing bg-[var(--surface-muted)]"
    >
      <div className="site-container">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2
              id="featured-recipes-title"
              className="mb-3 text-3xl font-bold text-[var(--foreground)] sm:text-4xl"
            >
              {dictionary.recipes.featuredTitle}
            </h2>

            <p className="text-lg text-[var(--text-muted)]">
              {dictionary.recipes.featuredDescription}
            </p>
          </div>

          <Link
            href={`/${locale}/search`}
            className="btn-primary self-start"
          >
            {dictionary.recipes.viewAll}
          </Link>
        </div>

        {recipes.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={{
                  ...recipe,
                  description:
                    locale === "en"
                      ? recipe.description
                      : undefined,
                }}
                locale={locale}
                dictionary={dictionary}
              />
            ))}
          </div>
        ) : (
          <div
            role="status"
            className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-8 text-center text-[var(--text-muted)]"
          >
            {dictionary.search.error}
          </div>
        )}
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";

import SearchAnotherRecipe from "./SearchAnotherRecipe";
import AddToMealPlanner from "./AddToMealPlanner";

import {
  getLocalizedPath,
  type Locale,
} from "../../lib/i18n/config";

import type { Recipe } from "../../types/recipe";

interface RecipeActionsProps {
  recipe: Recipe;
  locale: Locale;
  viewAllLabel: string;
}

type ActivePanel = "search" | "planner" | null;

const actionClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[var(--fsm-accent)] px-4 py-2 text-center text-sm font-semibold text-[var(--fsm-accent)] transition-colors hover:bg-[var(--surface-muted)]";

function RecipeActionControls({
  recipe,
  locale,
  viewAllLabel,
}: RecipeActionsProps) {
  const [activePanel, setActivePanel] =
    useState<ActivePanel>(null);

  return (
    <div className="mb-8 grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
      <div className="flex justify-start">
        <Link
          href={getLocalizedPath(locale, "/search")}
          className={actionClass}
          onClick={() => setActivePanel(null)}
        >
          <span aria-hidden="true">←</span>
          {viewAllLabel}
        </Link>
      </div>

      <div className="flex justify-start sm:justify-center">
        <SearchAnotherRecipe
          locale={locale}
          isOpen={activePanel === "search"}
          onOpenChange={(open) =>
            setActivePanel(
              open ? "search" : null
            )
          }
        />
      </div>

      <div className="flex justify-start sm:justify-end">
        <AddToMealPlanner
          recipe={recipe}
          locale={locale}
          isOpen={activePanel === "planner"}
          onOpenChange={(open) =>
            setActivePanel(
              open ? "planner" : null
            )
          }
        />
      </div>
    </div>
  );
}

export default function RecipeActions(
  props: RecipeActionsProps
) {
  return (
    <RecipeActionControls
      key={`${props.locale}:${props.recipe.source}:${props.recipe.id}`}
      {...props}
    />
  );
}

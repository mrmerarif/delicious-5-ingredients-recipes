"use client";

import { useEffect, useState } from "react";
import { combineIngredients } from "@/lib/meal-planner/shopping-list";
import { ingredientLabel } from "@/lib/recipes/vocabulary";
import { pantryCopy } from "@/lib/pantry/copy";
import type { Locale } from "@/lib/i18n/config";
import type { RecipeIngredient } from "@/types/recipe";

type RecipeIngredients = { id: string; ingredients: RecipeIngredient[] | null };

const copy = {
  en: { title: "Combined shopping list", loading: "Loading ingredients…", incomplete: "Some recipe ingredients could not be loaded.", empty: "No ingredients available.", needed: "To shop for", note: "Check that you have enough of each pantry ingredient." },
  es: { title: "Lista de compras combinada", loading: "Cargando ingredientes…", incomplete: "No se pudieron cargar algunos ingredientes.", empty: "No hay ingredientes disponibles.", needed: "Por comprar", note: "Comprueba que tienes suficiente de cada ingrediente de la despensa." },
  "pt-BR": { title: "Lista de compras combinada", loading: "Carregando ingredientes…", incomplete: "Não foi possível carregar alguns ingredientes.", empty: "Nenhum ingrediente disponível.", needed: "Para comprar", note: "Confira se você tem o suficiente de cada ingrediente da despensa." },
};

export default function ShoppingList({ locale, recipeIds, pantryKeys }: {
  locale: Locale;
  recipeIds: string[];
  pantryKeys?: string[] | null;
}) {
  const [recipes, setRecipes] = useState<RecipeIngredients[] | null>(null);
  const idsKey = JSON.stringify([...new Set(recipeIds)].sort());

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const ids: string[] = JSON.parse(idsKey);
      const loaded: RecipeIngredients[] = [];
      for (let offset = 0; offset < ids.length; offset += 10) {
        const batch = ids.slice(offset, offset + 10);
        const params = new URLSearchParams(batch.map((id) => ["id", id]));
        try {
          const response = await fetch(`/api/recipes/ingredients?${params}`, { signal: controller.signal });
          if (!response.ok) throw new Error("Ingredient lookup failed");
          const body: { recipes: RecipeIngredients[] } = await response.json();
          loaded.push(...body.recipes);
        } catch {
          if (controller.signal.aborted) return;
          loaded.push(...batch.map((id) => ({ id, ingredients: null })));
        }
      }
      if (!controller.signal.aborted) setRecipes(loaded);
    }

    void load();
    return () => controller.abort();
  }, [idsKey]);

  const t = copy[locale];
  const pantryText = pantryCopy[locale];
  const pantryUnavailable = pantryKeys === null;
  const requiredLabel = {
    en: "Recipe requirements",
    es: "Ingredientes necesarios",
    "pt-BR": "Ingredientes necessários",
  }[locale];
  const pantry = new Set(pantryKeys);
  const byId = new Map(recipes?.map((recipe) => [recipe.id, recipe.ingredients]));
  const groups = combineIngredients(recipeIds.flatMap((id) => byId.get(id) ?? []));
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });

  return (
    <details open className="my-6 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-5">
      <summary className="cursor-pointer text-xl font-bold">{t.title}</summary>
      {pantryUnavailable && <p role="status" className="mt-3">{pantryText.unavailable}</p>}
      {recipes === null ? <p role="status" className="mt-3">{t.loading}</p> : (
        <>
          {recipes.some((recipe) => recipe.ingredients === null) && <p role="status" className="mt-3">{t.incomplete}</p>}
          {groups.length === 0 && <p className="mt-3">{t.empty}</p>}
          {pantryKeys && groups.some((group) => pantry.has(group.key)) &&
            <p className="mt-3 text-sm text-[var(--text-muted)]">{t.note}</p>}
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {[false, true].map((onHand) => {
              const items = groups.filter((group) => pantry.has(group.key) === onHand);
              if (!items.length) return null;
              return (
                <section key={String(onHand)}>
                  <h3 className="font-semibold">
                    {pantryUnavailable ? requiredLabel : onHand ? pantryText.onHand : t.needed}
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {items.map(({ key, name, totals, separate }) => {
                      const amounts = [
                        ...[...totals].map(([unit, value]) => [number.format(value), unit].filter(Boolean).join(" ")),
                        ...[...separate].map(([amount, count]) => count > 1 ? `${count} × ${amount}` : amount),
                      ];
                      return <li key={key} className="rounded-lg bg-[var(--surface)] p-2">
                        <span className="font-medium">{ingredientLabel(name, locale)}</span>
                        {amounts.length > 0 && <span className="block text-sm text-[var(--text-muted)]">{amounts.join(" + ")}</span>}
                      </li>;
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </details>
  );
}

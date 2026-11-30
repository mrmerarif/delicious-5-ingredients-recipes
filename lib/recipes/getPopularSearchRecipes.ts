import "server-only";
import { getSupabase } from "@/lib/supabase/server";
import { lookupRecipeSummary } from "./search";

export async function getPopularSearchRecipes(excluded: Set<string>, limit: number) {
  if (limit <= 0) return [];
  const { data, error } = await getSupabase().rpc("get_top_recipes");
  if (error) throw error;

  const ids = new Set<string>();
  for (const row of data ?? []) {
    if (row.provider === "themealdb" && typeof row.recipe_id === "string" && !excluded.has(row.recipe_id)) {
      ids.add(row.recipe_id);
    }
  }
  const recipes = await Promise.allSettled([...ids].map(lookupRecipeSummary));
  return recipes.flatMap((result) =>
    result.status === "fulfilled" && result.value ? [result.value] : []
  ).slice(0, limit);
}

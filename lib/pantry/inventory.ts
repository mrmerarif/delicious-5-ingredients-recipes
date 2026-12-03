import "server-only";
import { getCurrentUser, getUserSupabase } from "@/lib/auth/session";
import { ingredientIdentity } from "@/lib/recipes/vocabulary";

export async function getPantryKeys() {
  const user = await getCurrentUser();
  if (!user) return undefined;
  const rows = await getPantry(user.id).catch(() => null);
  return rows?.map((row) => ingredientIdentity(row.ingredient_name)) ?? null;
}

export async function getPantry(userId: string) {
  const client = await getUserSupabase();
  if (!client) throw new Error("Missing pantry session");

  const inventory: { ingredient_key: string; ingredient_name: string }[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from("pantry_ingredients")
      .select("ingredient_key,ingredient_name")
      .eq("user_id", userId)
      .order("ingredient_key")
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    inventory.push(...data);
    if (data.length < pageSize) return inventory;
  }
}

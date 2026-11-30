import "server-only";
import { getUserSupabase } from "@/lib/auth/session";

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

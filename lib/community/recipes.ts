import "server-only";

import { getUserSupabase } from "@/lib/auth/session";
import type { CommunityStatus } from "./copy";

export type CommunityRecipe = {
  id: string;
  title: string;
  ingredients: string[];
  instructions: string;
  status: CommunityStatus;
  created_at: string;
};

/** The signed-in user's own submissions, newest first (RLS limits rows to the owner). */
export async function getMyCommunityRecipes(userId: string): Promise<CommunityRecipe[]> {
  const client = await getUserSupabase();
  if (!client) throw new Error("Missing community session");

  const { data, error } = await client
    .from("community_recipes")
    .select("id,title,ingredients,instructions,status,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  return data as CommunityRecipe[];
}

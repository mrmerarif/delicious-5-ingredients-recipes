import "server-only";
import type { User } from "@supabase/supabase-js";
import { getUserSupabase } from "@/lib/auth/session";

export async function getDisplayName(user: User): Promise<string | null> {
  try {
    const client = await getUserSupabase();
    if (!client) return null;

    const { data, error } = await client.from("profiles")
      .select("display_name").eq("id", user.id).maybeSingle();
    if (error) return null;
    if (data) return data.display_name;

    // Older accounts can still display their original name before backfill.
    const legacyName = user.user_metadata?.display_name;
    return typeof legacyName === "string" ? legacyName : null;
  } catch {
    return null;
  }
}

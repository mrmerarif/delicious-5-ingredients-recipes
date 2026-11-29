
/**
 * Delicious 5 Ingredients Recipes
 
 *
 * Reserves translation characters through Supabase
 * before contacting the translation provider.
 *
 * Database errors must never allow unrestricted
 * translation requests.
 */

import "server-only";

import { getSupabase } from "../supabase/server";

export async function reserveTranslationUsage(
  characters: number
): Promise<boolean> {
  if (
    !Number.isSafeInteger(characters) ||
    characters <= 0 ||
    characters > 5000
  ) {
    return false;
  }

  try {
    const supabase = getSupabase();

    const { data, error } = await supabase.rpc(
      "reserve_translation_usage",
      {
        p_characters: characters,
      }
    );

    if (error) {
      console.error(
        "Unable to reserve translation usage:",
        error.message
      );

      return false;
    }

    return data === true;
  } catch (error) {
    console.error(
      "Translation usage protection failed:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return false;
  }
}

/**
 * Delicious 5 Ingredients Recipes
 * Shared ingredient localization service.
 *
 * Retrieves persistent ingredient translations
 * without changing canonical ingredient identities.
 *
 * Uses existing vocabulary as a safe fallback.
 * Does not request automatic Google translations.
 */

import "server-only";

import { createHash } from "node:crypto";

import type { Locale } from "@/lib/i18n/config";

import { getSupabase } from "@/lib/supabase/server";

import { ingredientLabel } from "./vocabulary";

export interface LocalizedIngredientOption {
  name: string;
  label: string;
}

interface CachedIngredientTranslation {
  source_hash: string;
  translated_text: string | null;
}

function createIngredientHash(value: string): string {
  return createHash("sha256")
    .update(value.trim())
    .digest("hex");
}

export async function getLocalizedIngredients(
  ingredients: string[],
  locale: Locale
): Promise<LocalizedIngredientOption[]> {
  const names = [...new Set(ingredients)];

  // Preserve the original English catalog.
  if (locale === "en") {
    return names.map((name) => ({
      name,
      label: name,
    }));
  }

  // Existing vocabulary provides an immediate fallback.
  const labels = new Map<string, string>(
    names.map((name) => [
      name,
      ingredientLabel(name, locale),
    ])
  );

  if (!names.length) {
    return [];
  }

  try {
    const supabase = getSupabase();

    const namesByHash = new Map<string, string[]>();

    for (const name of names) {
      if (!name.trim()) continue;

      const hash = createIngredientHash(name);

      const existing = namesByHash.get(hash) ?? [];

      namesByHash.set(hash, [...existing, name]);
    }

    const hashes = [...namesByHash.keys()];

    // Limit database query sizes.
    const batchSize = 50;

    for (
      let index = 0;
      index < hashes.length;
      index += batchSize
    ) {
      const batch = hashes.slice(
        index,
        index + batchSize
      );

      const { data, error } = await supabase
        .from("shared_translation_cache")
        .select("source_hash, translated_text")
        .eq("content_type", "ingredient")
        .eq("source_locale", "en")
        .eq("target_locale", locale)
        .eq("status", "ready")
        .neq("review_status", "rejected")
        .in("source_hash", batch);

      // Keep existing labels if the shared cache
      // is unavailable or has not been created.
      if (error) {
        break;
      }

      const translations =
        (data ?? []) as CachedIngredientTranslation[];

      for (const translation of translations) {
        const translatedText =
          translation.translated_text?.trim();

        if (!translatedText) continue;

        const matchingNames =
          namesByHash.get(translation.source_hash) ?? [];

        for (const name of matchingNames) {
          labels.set(name, translatedText);
        }
      }
    }
  } catch {
    // Translation failures must never prevent
    // users from accessing their ingredients.
  }

  return names.map((name) => ({
    name,
    label: labels.get(name) ?? name,
  }));
}
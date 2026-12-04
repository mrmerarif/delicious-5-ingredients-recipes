
/**
 * Delicious 5 Ingredients Recipes
 * Persistent shared translation service.
 *
 * All automatic translations use the existing
 * Google provider and translation usage limits.
 */

import "server-only";

import {
  createHash,
  randomUUID,
} from "node:crypto";

import { getSupabase } from "../supabase/server";
import type { Locale } from "../i18n/config";

import { googleTranslationProvider } from "./google";

export type SharedContentType =
  | "recipe_title"
  | "ingredient"
  | "community_recipe_title"
  | "community_recipe_content";

interface SharedTranslationInput {
  text: string;
  contentType: SharedContentType;
  sourceLocale: Locale;
  targetLocale: Locale;
  allowAutomatic?: boolean;
}

function createTextHash(text: string): string {
  return createHash("sha256")
    .update(text.trim())
    .digest("hex");
}

export async function getSharedTranslation({
  text,
  contentType,
  sourceLocale,
  targetLocale,
  allowAutomatic = false,
}: SharedTranslationInput): Promise<string> {
  const sourceText = text.trim();

  if (
    !sourceText ||
    sourceLocale === targetLocale ||
    Array.from(sourceText).length > 5000
  ) {
    return text;
  }

  const sourceHash = createTextHash(sourceText);

  try {
    const supabase = getSupabase();

    const { data, error } = await supabase
      .from("shared_translation_cache")
      .select(
        "translated_text, status, review_status"
      )
      .eq("content_type", contentType)
      .eq("source_locale", sourceLocale)
      .eq("target_locale", targetLocale)
      .eq("source_hash", sourceHash)
      .maybeSingle();

    // Fail safely if the database is unavailable
    // or the migration has not been applied.
    if (error) {
      return text;
    }

    if (
      data?.status === "ready" &&
      data.review_status !== "rejected" &&
      data.translated_text
    ) {
      return data.translated_text;
    }

    // Never automatically replace rejected content.
    if (data?.review_status === "rejected") {
      return text;
    }

    if (
      !allowAutomatic ||
      process.env.ENABLE_AUTOMATIC_RECIPE_TRANSLATION !==
        "true"
    ) {
      return text;
    }

    const token = randomUUID();

    const {
      data: claimed,
      error: claimError,
    } = await supabase.rpc(
      "claim_shared_translation",
      {
        p_content_type: contentType,
        p_source_locale: sourceLocale,
        p_target_locale: targetLocale,
        p_source_hash: sourceHash,
        p_source_text: sourceText,
        p_token: token,
      }
    );

    // Another request may already be translating it.
    if (claimError || claimed !== true) {
      return text;
    }

    const result =
      await googleTranslationProvider.translate({
        texts: [sourceText],
        sourceLocale,
        targetLocale,
      });

    const translatedText =
      result.texts[0]?.trim();

    if (!translatedText) {
      return text;
    }

    const {
      data: saved,
      error: saveError,
    } = await supabase.rpc(
      "complete_shared_translation",
      {
        p_content_type: contentType,
        p_source_locale: sourceLocale,
        p_target_locale: targetLocale,
        p_source_hash: sourceHash,
        p_token: token,
        p_translated_text: translatedText,
      }
    );

    if (saveError || saved !== true) {
      return text;
    }

    return translatedText;
  } catch (error) {
    console.error(
      "Shared translation unavailable:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return text;
  }
}


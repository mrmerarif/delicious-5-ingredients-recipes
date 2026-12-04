import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { getSupabase } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n/config";
import { googleTranslationProvider } from "./google";

const batchSize = 40;
const maxNewTitles = 12;

export async function getSharedTitleTranslations(titles: string[], locale: Locale, fillMissing = true) {
  const translations = new Map<string, string>();
  if (locale === "en" || !titles.length) return translations;

  const sources = [...new Set(titles)].filter((title) => title.trim() && title.length <= 300)
    .map((title) => ({ title, hash: createHash("sha256").update(title).digest("hex") }));
  const sourceByHash = new Map(sources.map(({ hash, title }) => [hash, title]));
  const blocked = new Set<string>();

  try {
    const supabase = getSupabase();
    for (let offset = 0; offset < sources.length; offset += batchSize) {
      const batch = sources.slice(offset, offset + batchSize);
      const { data, error } = await supabase.from("shared_translation_cache")
        .select("source_hash,translated_text,status,review_status,translation_method,reserved_until")
        .eq("content_type", "recipe_title").eq("source_locale", "en").eq("target_locale", locale)
        .in("source_hash", batch.map(({ hash }) => hash));
      if (error) return translations;

      for (const row of data ?? []) {
        const title = sourceByHash.get(row.source_hash);
        if (!title || row.review_status === "rejected") {
          blocked.add(row.source_hash);
          continue;
        }
        if (row.status === "ready" && row.translated_text) translations.set(title, row.translated_text);
        if (row.status === "ready" || row.translation_method === "manual" ||
          row.review_status !== "pending" || Date.parse(row.reserved_until ?? "") > Date.now()) {
          blocked.add(row.source_hash);
        }
      }
    }

    if (!fillMissing || process.env.ENABLE_AUTOMATIC_RECIPE_TRANSLATION !== "true" ||
      !process.env.GOOGLE_TRANSLATE_API_KEY) return translations;

    const missing = sources.filter(({ title, hash }) => !translations.has(title) && !blocked.has(hash))
      .slice(0, maxNewTitles);
    const token = randomUUID();
    const args = (hash: string) => ({
      p_content_type: "recipe_title", p_source_locale: "en", p_target_locale: locale,
      p_source_hash: hash, p_token: token,
    });

    const claims = await Promise.all(missing.map(async (source) => {
      const { data, error } = await supabase.rpc("claim_shared_translation", {
        ...args(source.hash), p_source_text: source.title,
      });
      return !error && data === true ? source : null;
    }));
    const claimed = claims.filter((source) => source !== null);
    if (!claimed.length) return translations;

    const { texts } = await googleTranslationProvider.translate({
      texts: claimed.map(({ title }) => title), sourceLocale: "en", targetLocale: locale,
    });
    await Promise.allSettled(claimed.map(async ({ hash, title }, index) => {
      const translation = texts[index]?.trim();
      if (!translation) return;
      const { data, error } = await supabase.rpc("complete_shared_translation", {
        ...args(hash), p_translated_text: translation,
      });
      if (!error && data === true) translations.set(title, translation);
    }));
  } catch {
    // Render provider titles when Supabase, quota, or Google is unavailable.
  }
  return translations;
}

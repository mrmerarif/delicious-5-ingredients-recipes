
/**
 * Delicious 5 Ingredients Recipes
 *
 * Seed the persistent ingredient translation cache
 * using the existing multilingual vocabulary.
 *
 * Default: preview only.
 * Use --apply to save translations.
 *
 * No Google Translation API requests are made.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createRequire } from "node:module";
import { createClient } from "@supabase/supabase-js";
import ts from "typescript";

const applyChanges = process.argv.includes("--apply");
const projectRoot = process.cwd();

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!url || !secretKey) {
  console.error("Missing Supabase server credentials.");
  process.exit(1);
}

const supabase = createClient(url, secretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

/**
 * Load existing TypeScript vocabulary without
 * installing another TypeScript execution package.
 */
const loadedModules = new Map();

function loadTypeScriptModule(filePath) {
  const absolutePath = resolve(filePath);

  if (loadedModules.has(absolutePath)) {
    return loadedModules.get(absolutePath).exports;
  }

  const source = readFileSync(absolutePath, "utf8");

  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
    fileName: absolutePath,
  }).outputText;

  const module = { exports: {} };

  loadedModules.set(absolutePath, module);

  const nativeRequire = createRequire(absolutePath);

  function localRequire(request) {
    if (request.startsWith("@/")) {
      const target = resolve(
        projectRoot,
        request.slice(2)
      );

      return loadTypeScriptModule(
        target.endsWith(".ts")
          ? target
          : `${target}.ts`
      );
    }

    if (request.startsWith(".")) {
      const target = resolve(
        dirname(absolutePath),
        request
      );

      return loadTypeScriptModule(
        target.endsWith(".ts")
          ? target
          : `${target}.ts`
      );
    }

    return nativeRequire(request);
  }

  const execute = new Function(
    "require",
    "module",
    "exports",
    compiled
  );

  execute(localRequire, module, module.exports);

  return module.exports;
}

const { ingredientLabel } = loadTypeScriptModule(
  resolve(projectRoot, "lib/recipes/vocabulary.ts")
);

if (typeof ingredientLabel !== "function") {
  throw new Error(
    "Could not load the existing ingredient vocabulary."
  );
}

const targetLocales = ["es", "pt-BR"];

function createSourceHash(value) {
  return createHash("sha256")
    .update(value.trim())
    .digest("hex");
}

function createTranslationKey(row) {
  return [
    row.content_type,
    row.source_locale,
    row.target_locale,
    row.source_hash,
  ].join(":");
}

async function getIngredientCatalog() {
  const response = await fetch(
    "https://www.themealdb.com/api/json/v1/1/list.php?i=list",
    {
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Ingredient catalog request failed: ${response.status}`
    );
  }

  const result = await response.json();

  if (!Array.isArray(result.meals)) {
    throw new Error("Invalid ingredient catalog response.");
  }

  return [
    ...new Set(
      result.meals
        .map((item) => item.strIngredient)
        .filter(
          (name) =>
            typeof name === "string" &&
            name.trim().length > 0
        )
        .map((name) => name.trim())
    ),
  ].sort((a, b) => a.localeCompare(b, "en"));
}

async function getExistingTranslationKeys() {
  const keys = new Set();
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("shared_translation_cache")
      .select(
        "content_type,source_locale,target_locale,source_hash"
      )
      .eq("content_type", "ingredient")
      .eq("source_locale", "en")
      .order("target_locale")
      .order("source_hash")
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(error.message);
    }

    for (const row of data ?? []) {
      keys.add(createTranslationKey(row));
    }

    if (!data || data.length < pageSize) {
      break;
    }
  }

  return keys;
}

async function main() {
  console.log("\nSHARED TRANSLATION CACHE SEED\n");

  console.log(
    "Mode:",
    applyChanges ? "APPLY" : "PREVIEW"
  );

  console.log("Google Translation requests: 0");

  const catalog = await getIngredientCatalog();
  const existingKeys = await getExistingTranslationKeys();

  const candidates = new Map();

  const statistics = targetLocales.map((locale) => ({
    locale,
    catalog: catalog.length,
    known: 0,
    missing: 0,
    existing: 0,
    new: 0,
  }));

  for (const ingredient of catalog) {
    for (const stats of statistics) {
      const translated = ingredientLabel(
        ingredient,
        stats.locale
      );

      if (
        typeof translated !== "string" ||
        !translated.trim() ||
        translated.trim().toLowerCase() ===
          ingredient.toLowerCase()
      ) {
        stats.missing++;
        continue;
      }

      stats.known++;

      const row = {
        content_type: "ingredient",
        source_locale: "en",
        target_locale: stats.locale,
        source_hash: createSourceHash(ingredient),
        source_text: ingredient,
        translated_text: translated.trim(),
        status: "ready",
        translation_method: "manual",
        review_status: "pending",
      };

      const key = createTranslationKey(row);

      if (existingKeys.has(key)) {
        stats.existing++;
        continue;
      }

      if (!candidates.has(key)) {
        candidates.set(key, row);
        stats.new++;
      }
    }
  }

  const rows = [...candidates.values()];

  console.log("\nINGREDIENT TRANSLATION SUMMARY\n");
  console.table(statistics);

  console.log("\nSAMPLE TRANSLATIONS\n");

  console.table(
    rows.slice(0, 20).map((row) => ({
      original: row.source_text,
      language: row.target_locale,
      translation: row.translated_text,
    }))
  );

  console.log(
    "\nNew translation records:",
    rows.length
  );

  if (!applyChanges) {
    console.log("\nPREVIEW COMPLETED.");
    console.log("No database records were modified.");
    console.log("No Google Translation requests were made.");
    return;
  }

  if (rows.length === 0) {
    console.log("\nNo new translations to save.");
    return;
  }

  const batchSize = 100;
  let inserted = 0;

  for (
    let index = 0;
    index < rows.length;
    index += batchSize
  ) {
    const batch = rows.slice(index, index + batchSize);

    const { data, error } = await supabase
      .from("shared_translation_cache")
      .upsert(batch, {
        onConflict:
          "content_type,source_locale,target_locale,source_hash",
        ignoreDuplicates: true,
      })
      .select("source_hash");

    if (error) {
      throw new Error(
        `Batch ${index / batchSize + 1} failed: ${error.message}`
      );
    }

    inserted += data?.length ?? 0;

    console.log(
      `Processed ${Math.min(
        index + batchSize,
        rows.length
      )} of ${rows.length} records.`
    );
  }

  console.log("\nCACHE POPULATION COMPLETED.");
  console.log("New records inserted:", inserted);
  console.log("Existing records preserved.");
  console.log("No Google Translation requests were made.");
}

main().catch((error) => {
  console.error("\nCache population failed:");
  console.error(error.message);
  process.exitCode = 1;
});


"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  getUserSupabase,
  requireUser,
} from "@/lib/auth/session";

import {
  getValidLocale,
} from "@/lib/i18n/config";

import {
  getIngredients,
} from "@/lib/recipes/search";

import {
  normalizeIngredient,
} from "@/lib/recipes/searchByIngredient";

// Limit the number of ingredients accepted
// in a single pantry submission.
const MAX_INGREDIENTS_PER_SUBMISSION = 100;

const MAX_INGREDIENT_LENGTH = 100;

async function mutate(
  localeInput: string,
  form: FormData,
  operation: "add" | "remove"
) {
  const locale = getValidLocale(localeInput);

  const path = `/${locale}/pantry`;

  // Always authenticate the current user
  // before accessing pantry data.
  const user = await requireUser(
    locale,
    path
  );

  // Support both individual ingredients
  // and multiple ingredients submitted
  // using the same form field name.
  const values = form.getAll("ingredient");

  // Validate the submitted values.
  if (
    values.length === 0 ||
    values.length > MAX_INGREDIENTS_PER_SUBMISSION
  ) {
    redirect(path + "?error=1");
  }

  const keys = new Set<string>();

  for (const value of values) {
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > MAX_INGREDIENT_LENGTH
    ) {
      redirect(path + "?error=1");
    }

    const key = normalizeIngredient(value);

    if (
      !key ||
      key.length > MAX_INGREDIENT_LENGTH
    ) {
      redirect(path + "?error=1");
    }

    keys.add(key);
  }

  const ingredientKeys = Array.from(keys);

  // Removal remains an individual operation.
  // This preserves the existing pantry controls.
  if (
    operation === "remove" &&
    values.length !== 1
  ) {
    redirect(path + "?error=1");
  }

  try {
    const client = await getUserSupabase();

    if (!client) {
      throw new Error(
        "Missing pantry session"
      );
    }

    if (operation === "add") {
      // Retrieve the canonical ingredient catalog.
      const catalog = await getIngredients();

      // Create a lookup map once instead of
      // searching the complete catalog repeatedly.
      const catalogByKey =
        new Map<string, string>();

      for (const ingredient of catalog) {
        const key =
          normalizeIngredient(ingredient);

        if (!catalogByKey.has(key)) {
          catalogByKey.set(
            key,
            ingredient
          );
        }
      }

      // Validate every selected ingredient
      // before performing any database writes.
      const rows = ingredientKeys.map(
        (key) => {
          const name = catalogByKey.get(key);

          if (!name) {
            throw new Error(
              "Unknown ingredient"
            );
          }

          return {
            user_id: user.id,
            ingredient_key:
              normalizeIngredient(name),
            ingredient_name: name,
          };
        }
      );

      // Save all selected ingredients in
      // a single database operation.
      //
      // Existing ingredients are ignored,
      // preventing duplicate pantry entries.
      const { error } = await client
        .from("pantry_ingredients")
        .upsert(rows, {
          onConflict:
            "user_id,ingredient_key",
          ignoreDuplicates: true,
        });

      if (error) {
        throw error;
      }
    } else {
      // Preserve the existing individual
      // ingredient removal functionality.
      const { error } = await client
        .from("pantry_ingredients")
        .delete()
        .eq("user_id", user.id)
        .eq(
          "ingredient_key",
          ingredientKeys[0]
        );

      if (error) {
        throw error;
      }
    }
  } catch {
    redirect(path + "?error=1");
  }

  // Refresh all pages that depend
  // on the user's pantry inventory.
  revalidatePath(
    "/[locale]/pantry",
    "page"
  );

  revalidatePath(
    "/[locale]/search",
    "page"
  );

  revalidatePath(
    "/[locale]/recipes/[id]",
    "page"
  );

  revalidatePath(
    "/[locale]/meal-planner",
    "page"
  );

  // Preserve the existing success messages
  // and localized redirect behavior.
  redirect(
    path +
      (operation === "add"
        ? "?saved=added"
        : "?saved=removed")
  );
}

// Supports both individual and multiple
// ingredient additions.
export async function addIngredient(
  locale: string,
  form: FormData
) {
  await mutate(
    locale,
    form,
    "add"
  );
}

// Preserves individual ingredient removal.
export async function removeIngredient(
  locale: string,
  form: FormData
) {
  await mutate(
    locale,
    form,
    "remove"
  );
}

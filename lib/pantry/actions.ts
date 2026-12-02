"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUserSupabase, requireUser } from "@/lib/auth/session";
import { getValidLocale } from "@/lib/i18n/config";
import { getIngredients } from "@/lib/recipes/search";
import { normalizeIngredient } from "@/lib/recipes/searchByIngredient";

async function mutate(localeInput: string, form: FormData, operation: "add" | "remove") {
  const locale = getValidLocale(localeInput);
  const path = `/${locale}/pantry`;
  const user = await requireUser(locale, path);
  const value = form.get("ingredient");
  if (typeof value !== "string" || !value.trim() || value.length > 100) redirect(path + "?error=1");
  const key = normalizeIngredient(value);

  try {
    const client = await getUserSupabase();
    if (!client) throw new Error("Missing pantry session");

    if (operation === "add") {
      const name = (await getIngredients()).find((ingredient) => normalizeIngredient(ingredient) === key);
      if (!name) throw new Error("Unknown ingredient");
      const { error } = await client.from("pantry_ingredients").upsert(
        { user_id: user.id, ingredient_key: normalizeIngredient(name), ingredient_name: name },
        { onConflict: "user_id,ingredient_key", ignoreDuplicates: true },
      );
      if (error) throw error;
    } else {
      const { error } = await client.from("pantry_ingredients").delete()
        .eq("user_id", user.id).eq("ingredient_key", key);
      if (error) throw error;
    }
  } catch {
    redirect(path + "?error=1");
  }

  revalidatePath("/[locale]/pantry", "page");
  revalidatePath("/[locale]/search", "page");
  revalidatePath("/[locale]/recipes/[id]", "page");
  revalidatePath("/[locale]/meal-planner", "page");
  redirect(path + (operation === "add" ? "?saved=added" : "?saved=removed"));
}

export async function addIngredient(locale: string, form: FormData) {
  await mutate(locale, form, "add");
}

export async function removeIngredient(locale: string, form: FormData) {
  await mutate(locale, form, "remove");
}

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getUserSupabase, requireUser } from "@/lib/auth/session";
import { getValidLocale } from "@/lib/i18n/config";
import { maxCommunityIngredients, type CommunityErrorCode } from "./copy";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function submitCommunityRecipe(localeInput: string, form: FormData) {
  const locale = getValidLocale(localeInput);
  const path = `/${locale}/community`;
  const user = await requireUser(locale, path);
  const fail = (code: CommunityErrorCode): never => redirect(`${path}?error=${code}#submit-recipe`);

  const title = text(form, "title").replace(/\s+/g, " ");
  const instructions = text(form, "instructions");
  const ingredients = form
    .getAll("ingredient")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim().replace(/\s+/g, " "))
    .filter(Boolean);

  if (title.length < 3 || title.length > 80) fail("titleLength");
  if (
    ingredients.length < 1 ||
    ingredients.length > maxCommunityIngredients ||
    ingredients.some((item) => item.length > 60)
  ) {
    fail("ingredientsCount");
  }
  if (instructions.length < 10 || instructions.length > 2000) fail("instructionsLength");

  try {
    const client = await getUserSupabase();
    if (!client) throw new Error("Missing community session");

    const { error } = await client.from("community_recipes").insert({
      user_id: user.id,
      title,
      ingredients,
      instructions,
      locale,
    });
    if (error) throw error;
  } catch {
    fail("saveFailed");
  }

  revalidatePath("/[locale]/community", "page");
  redirect(`${path}?saved=submitted#my-recipes`);
}

export async function withdrawCommunityRecipe(localeInput: string, form: FormData) {
  const locale = getValidLocale(localeInput);
  const path = `/${locale}/community`;
  const user = await requireUser(locale, path);
  const id = text(form, "id");

  if (!uuidPattern.test(id)) redirect(`${path}?error=saveFailed#my-recipes`);

  try {
    const client = await getUserSupabase();
    if (!client) throw new Error("Missing community session");

    const { error } = await client
      .from("community_recipes")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("status", "pending");
    if (error) throw error;
  } catch {
    redirect(`${path}?error=saveFailed#my-recipes`);
  }

  revalidatePath("/[locale]/community", "page");
  redirect(`${path}?saved=withdrawn#my-recipes`);
}

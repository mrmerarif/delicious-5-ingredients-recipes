"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getUserSupabase, requireUser } from "@/lib/auth/session";
import { getValidLocale } from "@/lib/i18n/config";

export async function updateDisplayName(localeInput: string, form: FormData) {
  const locale = getValidLocale(localeInput);
  const path = `/${locale}/account`;
  const user = await requireUser(locale, path);

  const raw = form.get("displayName");
  const displayName = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";

  if (Array.from(displayName).length > 60) redirect(`${path}?error=nameLength`);

  try {
    const client = await getUserSupabase();
    if (!client) throw new Error("Missing account session");

    const { error: profileError } = await client
      .from("profiles")
      .update({ display_name: displayName || null })
      .eq("id", user.id)
      .select("id")
      .single();
    if (profileError) throw profileError;
  } catch {
    redirect(`${path}?error=saveFailed`);
  }

  revalidatePath("/[locale]/account", "page");
  redirect(`${path}?saved=${Date.now()}`);
}

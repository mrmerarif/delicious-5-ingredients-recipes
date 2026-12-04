"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getUserSupabase, requireUser } from "@/lib/auth/session";
import { getValidLocale } from "@/lib/i18n/config";
import { getSupabase } from "@/lib/supabase/server";

export async function updateDisplayName(localeInput: string, form: FormData) {
  const locale = getValidLocale(localeInput);
  const path = `/${locale}/account`;
  const user = await requireUser(locale, path);

  const raw = form.get("displayName");
  const displayName = typeof raw === "string" ? raw.trim().replace(/\s+/g, " ") : "";

  if (displayName.length > 60) redirect(`${path}?error=nameLength`);

  try {
    // 1. Profile row, as the user (RLS: users can only update their own profile).
    const client = await getUserSupabase();
    if (!client) throw new Error("Missing account session");

    const { error: profileError } = await client
      .from("profiles")
      .update({ display_name: displayName || null })
      .eq("id", user.id);
    if (profileError) throw profileError;

    // 2. Auth metadata, so the header shows the new name. The user id comes
    //    from the verified session above, never from the form.
    const { error: metadataError } = await getSupabase().auth.admin.updateUserById(user.id, {
      user_metadata: { ...user.user_metadata, display_name: displayName || null },
    });
    if (metadataError) throw metadataError;
  } catch {
    redirect(`${path}?error=saveFailed`);
  }

  revalidatePath("/[locale]/account", "page");
  redirect(`${path}?saved=1`);
}

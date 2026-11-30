import Form from "next/form";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getPantry } from "@/lib/pantry/inventory";
import { pantryCopy } from "@/lib/pantry/copy";
import { maxIngredients } from "@/lib/recipes/search";
import type { Locale } from "@/lib/i18n/config";
import PantrySearchPicker from "./PantrySearchPicker";

export default async function PantrySearch({ locale }: { locale: Locale }) {
  const user = await getCurrentUser();
  if (!user) return null;

  const text = pantryCopy[locale];
  const inventory = await getPantry(user.id).catch(() => null);
  if (!inventory) return <p role="status" className="text-sm">{text.unavailable}</p>;
  if (!inventory.length) {
    return <Link href={`/${locale}/pantry`} className="block underline">{text.title}</Link>;
  }

  const options = inventory.map((item) => item.ingredient_name);
  if (options.length > maxIngredients) {
    return <PantrySearchPicker key={JSON.stringify(options)} locale={locale} options={options} limit={maxIngredients} />;
  }

  return (
    <Form action={`/${locale}/search`} scroll={false}>
      {options.map((name) => <input key={name} type="hidden" name="ingredients" value={name} />)}
      <button type="submit" className="btn-accent">{text.use}</button>
    </Form>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { requireUser } from "@/lib/auth/session";
import { isValidLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { addIngredient, removeIngredient } from "@/lib/pantry/actions";
import { ingredientGroup, pantryCopy } from "@/lib/pantry/copy";
import { getPantry } from "@/lib/pantry/inventory";
import { getIngredients } from "@/lib/recipes/search";
import { normalizeIngredient } from "@/lib/recipes/searchByIngredient";
import { ingredientLabel } from "@/lib/recipes/vocabulary";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string | string[] }>;
};

async function Inventory({ locale, userId, searchParams }: {
  locale: Locale;
  userId: string;
  searchParams: Props["searchParams"];
}) {
  const text = pantryCopy[locale];
  const [inventory, catalog] = await Promise.allSettled([getPantry(userId), getIngredients()]);
  const { error } = await searchParams;
  if (inventory.status === "rejected") return <p role="alert">{text.unavailable}</p>;

  const storedKeys = new Set(inventory.value.map((item) => item.ingredient_key));
  const options = catalog.status === "fulfilled"
    ? catalog.value.filter((name) => !storedKeys.has(normalizeIngredient(name)))
    : [];

  return (
    <div className="space-y-5">
      {error && <p role="alert">{text.saveError}</p>}
      {catalog.status === "rejected" ? <p role="status">{text.optionsError}</p> : (
        <form action={addIngredient.bind(null, locale)} className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 font-semibold">
            {text.ingredient}
            <input name="ingredient" list="pantry-catalog" required maxLength={100}
              className="mt-2 block w-full rounded-lg border border-[var(--border-color)] p-3" />
          </label>
          <datalist id="pantry-catalog">
            {options.map((name) => <option key={name} value={ingredientLabel(name, locale)} label={name} />)}
          </datalist>
          <button className="btn-primary" type="submit">{text.add}</button>
        </form>
      )}

      {inventory.value.length === 0 ? <p>{text.empty}</p> : (
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {text.groups.map((label, index) => {
            const items = inventory.value.filter((item) => ingredientGroup(item.ingredient_name) === index);
            if (!items.length) return null;
            return (
              <details key={label} open className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4">
                <summary className="cursor-pointer font-semibold">{label} ({items.length})</summary>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {items.map((item) => (
                    <li key={item.ingredient_key}>
                      <form action={removeIngredient.bind(null, locale)}>
                        <input type="hidden" name="ingredient" value={item.ingredient_key} />
                        <button type="submit" aria-label={`${text.remove} ${ingredientLabel(item.ingredient_name, locale)}`}
                          className="min-h-10 rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 text-sm hover:border-[var(--brand-accent)]">
                          {ingredientLabel(item.ingredient_name, locale)} <span aria-hidden="true">×</span>
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      )}
      <Link href={`/${locale}/search`} className="inline-block underline">{text.search}</Link>
    </div>
  );
}

async function LocalizedPantry({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const user = await requireUser(locale, `/${locale}/pantry`);
  const dictionary = await getDictionary(locale);
  const text = pantryCopy[locale];

  return (
    <>
      <Header locale={locale} dictionary={dictionary} />
      <main id="main-content" className="site-container space-y-6 py-10 sm:py-14">
        <div className="border-b border-[var(--border-color)] pb-5">
          <h1 className="text-3xl font-bold">{text.title}</h1>
          <p className="mt-2 text-[var(--text-muted)]">{text.intro}</p>
        </div>
        <Inventory locale={locale} userId={user.id} searchParams={searchParams} />
      </main>
      <Footer locale={locale} dictionary={dictionary} />
    </>
  );
}

export default function PantryPage(props: Props) {
  return <Suspense><LocalizedPantry {...props} /></Suspense>;
}

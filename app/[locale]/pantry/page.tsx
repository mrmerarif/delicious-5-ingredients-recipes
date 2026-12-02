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
import { PantryPicker, PantrySubmit } from "@/components/recipes/PantryControls";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string | string[]; saved?: string | string[] }>;
};

const feedback = {
  en: { added: "Ingredient added.", removed: "Ingredient removed.", retry: "Reload pantry", start: "Search for an ingredient above and add it to get started." },
  es: { added: "Ingrediente añadido.", removed: "Ingrediente eliminado.", retry: "Recargar despensa", start: "Busca un ingrediente arriba y añádelo para empezar." },
  "pt-BR": { added: "Ingrediente adicionado.", removed: "Ingrediente removido.", retry: "Recarregar despensa", start: "Busque um ingrediente acima e adicione-o para começar." },
};

async function Inventory({ locale, userId, searchParams }: {
  locale: Locale;
  userId: string;
  searchParams: Props["searchParams"];
}) {
  const text = pantryCopy[locale];
  const [inventory, catalog] = await Promise.allSettled([getPantry(userId), getIngredients()]);
  const { error, saved } = await searchParams;
  const status = feedback[locale];
  if (inventory.status === "rejected") return <p role="alert">{text.unavailable}</p>;

  const storedKeys = new Set(inventory.value.map((item) => item.ingredient_key));
  const options = catalog.status === "fulfilled"
    ? catalog.value.filter((name) => !storedKeys.has(normalizeIngredient(name)))
    : [];

  return (
    <div className="space-y-5">
      {error && <p role="alert">{text.saveError}</p>}
      {(saved === "added" || saved === "removed") && <p role="status">{status[saved]}</p>}
      {catalog.status === "rejected" ? (
        <p role="status">{text.optionsError}{" "}
          <Link className="underline" href={`/${locale}/pantry`}>{status.retry}</Link>
        </p>
      ) : (
        <PantryPicker key={storedKeys.size} locale={locale} prompt={text.ingredient} add={text.add}
          options={options.map((name) => ({ key: normalizeIngredient(name), name }))}
          action={addIngredient.bind(null, locale)} />
      )}

      {inventory.value.length === 0 ? <p>{text.empty} {catalog.status === "fulfilled" && status.start}</p> : (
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
                        <PantrySubmit locale={locale} label={`${text.remove} ${ingredientLabel(item.ingredient_name, locale)}`}
                          className="min-h-11 rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 text-sm hover:border-[var(--brand-accent)]">
                          {ingredientLabel(item.ingredient_name, locale)} <span aria-hidden="true">×</span>
                        </PantrySubmit>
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

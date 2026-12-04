
import { Suspense } from "react";

import Link from "next/link";

import { notFound } from "next/navigation";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

import { requireUser } from "@/lib/auth/session";

import {
  isValidLocale,
  type Locale,
} from "@/lib/i18n/config";

import {
  getDictionary,
} from "@/lib/i18n/dictionaries";

import {
  addIngredient,
  removeIngredient,
} from "@/lib/pantry/actions";

import {
  ingredientGroup,
  pantryCopy,
} from "@/lib/pantry/copy";

import {
  getPantry,
} from "@/lib/pantry/inventory";

import {
  getIngredients,
} from "@/lib/recipes/search";

import {
  normalizeIngredient,
} from "@/lib/recipes/searchByIngredient";

import {
  ingredientLabel,
} from "@/lib/recipes/vocabulary";

import {
  getLocalizedIngredients,
} from "@/lib/recipes/getLocalizedIngredients";

import {
  PantryPicker,
  PantrySubmit,
} from "@/components/recipes/PantryControls";

type Props = {
  params: Promise<{
    locale: string;
  }>;

  searchParams: Promise<{
    error?: string | string[];
    saved?: string | string[];
  }>;
};

// Localized feedback supports both individual
// and multiple ingredient additions.
const feedback = {
  en: {
    added: "Pantry ingredients saved successfully.",
    removed: "Ingredient removed.",
    retry: "Reload pantry",
    start:
      "Search for an ingredient above and add it to get started.",
  },

  es: {
    added:
      "Los ingredientes se guardaron correctamente en tu despensa.",
    removed: "Ingrediente eliminado.",
    retry: "Recargar despensa",
    start:
      "Busca un ingrediente arriba y añádelo para empezar.",
  },

  "pt-BR": {
    added:
      "Ingredientes salvos com sucesso na sua despensa.",
    removed: "Ingrediente removido.",
    retry: "Recarregar despensa",
    start:
      "Busque um ingrediente acima e adicione-o para começar.",
  },
};

async function Inventory({
  locale,
  userId,
  searchParams,
}: {
  locale: Locale;
  userId: string;
  searchParams: Props["searchParams"];
}) {
  const text = pantryCopy[locale];

  const status = feedback[locale];

  // Retrieve the user's pantry and the
  // canonical ingredient catalog independently.
  const [inventory, catalog] =
    await Promise.allSettled([
      getPantry(userId),
      getIngredients(),
    ]);

  const { error, saved } =
    await searchParams;

  if (inventory.status === "rejected") {
    return (
      <p role="alert">
        {text.unavailable}
      </p>
    );
  }

  // Preserve canonical ingredient keys.
  const storedKeys = new Set(
    inventory.value.map(
      (item) => item.ingredient_key
    )
  );

  // Exclude ingredients that are already
  // saved in the user's pantry.
  const options =
    catalog.status === "fulfilled"
      ? catalog.value.filter(
          (name) =>
            !storedKeys.has(
              normalizeIngredient(name)
            )
        )
      : [];

  // Retrieve translations for both available
  // ingredients and previously saved ingredients.
  //
  // This uses the shared persistent cache.
  // No automatic Google translation requests
  // are made by this service.
  const ingredientNames = [
    ...new Set([
      ...options,

      ...inventory.value.map(
        (item) => item.ingredient_name
      ),
    ]),
  ];

  const localizedIngredients =
    await getLocalizedIngredients(
      ingredientNames,
      locale
    );

  // Keep translated labels separate from
  // canonical names and database identities.
  const labelsByName = new Map(
    localizedIngredients.map(
      (ingredient) => [
        ingredient.name,
        ingredient.label,
      ]
    )
  );

  function getIngredientLabel(
    name: string
  ): string {
    return (
      labelsByName.get(name) ??
      ingredientLabel(name, locale)
    );
  }

  // Provide both canonical names and
  // localized labels to the client component.
  const localizedOptions = options.map(
    (name) => ({
      key: normalizeIngredient(name),
      name,
      label: getIngredientLabel(name),
    })
  );

  return (
    <div className="space-y-5">
      {/* Localized feedback messages */}
      {error && (
        <p role="alert">
          {text.saveError}
        </p>
      )}

      {(saved === "added" ||
        saved === "removed") && (
        <p role="status">
          {status[saved]}
        </p>
      )}

      {/* Ingredient search and selection */}
      {catalog.status === "rejected" ? (
        <p role="status">
          {text.optionsError}
          {" "}

          <Link
            className="underline"
            href={`/${locale}/pantry`}
          >
            {status.retry}
          </Link>
        </p>
      ) : (
        <PantryPicker
          key={`${locale}:${storedKeys.size}`}
          locale={locale}
          prompt={text.ingredient}
          add={text.add}
          options={localizedOptions}
          action={addIngredient.bind(
            null,
            locale
          )}
        />
      )}

      {/* Saved pantry inventory */}
      {inventory.value.length === 0 ? (
        <p>
          {text.empty}
          {" "}

          {catalog.status === "fulfilled" &&
            status.start}
        </p>
      ) : (
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {text.groups.map(
            (label, index) => {
              // Group ingredients using their
              // original canonical names.
              const items =
                inventory.value.filter(
                  (item) =>
                    ingredientGroup(
                      item.ingredient_name
                    ) === index
                );

              if (!items.length) {
                return null;
              }

              // Sort saved ingredients by
              // their localized display labels.
              const sortedItems = [
                ...items,
              ].sort((a, b) =>
                getIngredientLabel(
                  a.ingredient_name
                ).localeCompare(
                  getIngredientLabel(
                    b.ingredient_name
                  ),
                  locale
                )
              );

              return (
                <details
                  key={label}
                  open
                  className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-4"
                >
                  <summary className="cursor-pointer font-semibold">
                    {label}
                    {" "}
                    ({items.length})
                  </summary>

                  <ul className="mt-3 flex flex-wrap gap-2">
                    {sortedItems.map(
                      (item) => {
                        const displayName =
                          getIngredientLabel(
                            item.ingredient_name
                          );

                        return (
                          <li
                            key={
                              item.ingredient_key
                            }
                          >
                            <form
                              action={removeIngredient.bind(
                                null,
                                locale
                              )}
                            >
                              {/* Always submit the
                                  original database key. */}
                              <input
                                type="hidden"
                                name="ingredient"
                                value={
                                  item.ingredient_key
                                }
                              />

                              <PantrySubmit
                                locale={locale}
                                label={`${text.remove} ${displayName}`}
                                className="min-h-11 rounded-full border border-[var(--border-color)] bg-[var(--surface)] px-3 text-sm hover:border-[var(--brand-accent)]"
                              >
                                {displayName}
                                {" "}

                                <span aria-hidden="true">
                                  ×
                                </span>
                              </PantrySubmit>
                            </form>
                          </li>
                        );
                      }
                    )}
                  </ul>
                </details>
              );
            }
          )}
        </div>
      )}

      {/* Continue to recipe search */}
      <Link
        href={`/${locale}/search`}
        className="inline-block underline"
      >
        {text.search}
      </Link>
    </div>
  );
}

async function LocalizedPantry({
  params,
  searchParams,
}: Props) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  // Preserve the existing authentication
  // requirement for accessing My Pantry.
  const user = await requireUser(
    locale,
    `/${locale}/pantry`
  );

  const dictionary =
    await getDictionary(locale);

  const text = pantryCopy[locale];

  return (
    <>
      <Header
        locale={locale}
        dictionary={dictionary}
      />

      <main
        id="main-content"
        className="site-container space-y-6 py-10 sm:py-14"
      >
        <div className="border-b border-[var(--border-color)] pb-5">
          <h1 className="text-3xl font-bold">
            {text.title}
          </h1>

          <p className="mt-2 text-[var(--text-muted)]">
            {text.intro}
          </p>
        </div>

        <Inventory
          locale={locale}
          userId={user.id}
          searchParams={searchParams}
        />
      </main>

      <Footer
        locale={locale}
        dictionary={dictionary}
      />
    </>
  );
}

export default function PantryPage(
  props: Props
) {
  return (
    <Suspense>
      <LocalizedPantry {...props} />
    </Suspense>
  );
}

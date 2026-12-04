
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RecipeSearchForm from "@/components/recipes/RecipeSearchForm";
import PantrySearch from "@/components/recipes/PantrySearch";
import AdvertisementPlaceholder from "@/components/shared/AdvertisementPlaceholder";

import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

import {
  getLocalizedRecipeTitles,
} from "@/lib/recipes/getLocalizedRecipeTitles";

import {
  getLocalizedIngredients,
} from "@/lib/recipes/getLocalizedIngredients";

import {
  categoryLabel,
  resolveCategory,
  resolveCatalogIngredient,
  searchKey as normalizeSearchText,
} from "@/lib/recipes/vocabulary";

import {
  normalizeIngredient,
  type RecipeSummary,
} from "@/lib/recipes/searchByIngredient";

import {
  rankSearch,
  getCategories,
  getIngredients,
  maxIngredients,
} from "@/lib/recipes/search";

import {
  getPopularSearchRecipes,
} from "@/lib/recipes/getPopularSearchRecipes";

const fallbackCopy = {
  en: {
    sameCategory: "Same category",
    related: "Similar recipes",
    popular: "Popular on this site",
    nameMiss: "Name filter not matched",
    overlap: (matched: number, total: number) =>
      `Matches ${matched} of ${total} selected ingredients`,
  },

  es: {
    sameCategory: "Misma categoría",
    related: "Recetas similares",
    popular: "Populares en este sitio",
    nameMiss: "No coincide con el nombre buscado",
    overlap: (matched: number, total: number) =>
      `Coincide con ${matched} de ${total} ingredientes seleccionados`,
  },

  "pt-BR": {
    sameCategory: "Mesma categoria",
    related: "Receitas semelhantes",
    popular: "Populares neste site",
    nameMiss: "Não corresponde ao nome pesquisado",
    overlap: (matched: number, total: number) =>
      `Corresponde a ${matched} de ${total} ingredientes selecionados`,
  },
};

const copy = {
  en: {
    title: "Search recipes",
    intro: "Find a recipe by name, ingredients, or category.",
    name: "Recipe name",
    ingredients: "Ingredients",
    picker: "Find an ingredient",
    noIngredients: "No ingredients found.",
    category: "Recipe category",
    all: "All categories",
    submit: "Search",
    clear: "Clear filters",
    defaults: "Recipes to try",
    results: "Search results",
    empty: "No recipes match. Try removing a filter.",
    error: "Recipes are unavailable right now. Please try again.",
    filtersError: "Some filter options could not be loaded.",
    loading: "Loading recipes…",
  },

  es: {
    title: "Buscar recetas",
    intro: "Encuentra recetas por nombre, ingredientes o categoría.",
    name: "Nombre de la receta",
    ingredients: "Ingredientes",
    picker: "Buscar un ingrediente",
    noIngredients: "No se encontraron ingredientes.",
    category: "Categoría",
    all: "Todas las categorías",
    submit: "Buscar",
    clear: "Limpiar filtros",
    defaults: "Recetas para probar",
    results: "Resultados",
    empty: "No hay recetas que coincidan. Prueba quitar un filtro.",
    error: "Las recetas no están disponibles. Inténtalo de nuevo.",
    filtersError: "No se pudieron cargar algunas opciones.",
    loading: "Cargando recetas…",
  },

  "pt-BR": {
    title: "Buscar receitas",
    intro: "Encontre receitas por nome, ingredientes ou categoria.",
    name: "Nome da receita",
    ingredients: "Ingredientes",
    picker: "Buscar um ingrediente",
    noIngredients: "Nenhum ingrediente encontrado.",
    category: "Categoria",
    all: "Todas as categorias",
    submit: "Buscar",
    clear: "Limpar filtros",
    defaults: "Receitas para experimentar",
    results: "Resultados",
    empty: "Nenhuma receita encontrada. Tente remover um filtro.",
    error: "As receitas estão indisponíveis. Tente novamente.",
    filtersError: "Não foi possível carregar algumas opções.",
    loading: "Carregando receitas…",
  },
};

type Props = {
  params: Promise<{
    locale: string;
  }>;

  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

function first(
  value: string | string[] | undefined
) {
  return (
    (Array.isArray(value) ? value[0] : value)
      ?.trim() ?? ""
  );
}

function mealImage(value: string) {
  try {
    const url = new URL(value);

    return url.protocol === "https:" &&
      url.hostname === "www.themealdb.com" &&
      url.pathname.startsWith("/images/media/meals/")
      ? url.href
      : null;
  } catch {
    return null;
  }
}

async function SearchContent({
  searchParams,
  locale,
}: {
  searchParams: Props["searchParams"];
  locale: keyof typeof copy;
}) {
  const text = copy[locale];

  const params = await searchParams;

  // Preserve the original recipe name query.
  const query = first(params.q).slice(0, 100);

  // Resolve localized category names to
  // their original canonical category.
  const category = resolveCategory(
    first(params.category).slice(0, 60)
  );

  const inputs = [params.ingredients ?? []]
    .flat()
    .flatMap((value) => value.split(","));

  // Load the original ingredient catalog
  // and recipe categories independently.
  const [ingredients, categories] =
    await Promise.allSettled([
      getIngredients(),
      getCategories(),
    ]);

  const ingredientOptions =
    ingredients.status === "fulfilled"
      ? ingredients.value
      : [];

  // Retrieve persistent ingredient translations
  // through our shared server-side service.
  //
  // This is a cache-only operation.
  // It does not call Google Translation.
  const localizedCatalog =
    await getLocalizedIngredients(
      ingredientOptions,
      locale
    );

  // Build an index for resolving exact
  // translated ingredient names.
  //
  // Multiple canonical ingredients can have
  // the same translated label, so preserve
  // every matching canonical name.
  const namesByLocalizedLabel =
    new Map<string, string[]>();

  for (const ingredient of localizedCatalog) {
    const key = normalizeSearchText(
      ingredient.label
    );

    if (!key) continue;

    const names =
      namesByLocalizedLabel.get(key) ?? [];

    if (!names.includes(ingredient.name)) {
      namesByLocalizedLabel.set(
        key,
        [...names, ingredient.name]
      );
    }
  }

  function resolveLocalizedIngredient(
    value: string
  ): string | undefined {
    const key = normalizeSearchText(value);

    const matches =
      namesByLocalizedLabel.get(key) ?? [];

    // Never guess when multiple ingredients
    // share the same translated label.
    return matches.length === 1
      ? matches[0]
      : undefined;
  }

  // Preserve canonical ingredient identities,
  // eliminate duplicates and enforce the
  // existing five-ingredient search limit.
  const unique = new Map<string, string>();

  for (const value of inputs) {
    const name = value.trim().slice(0, 100);

    if (!name) continue;

    const canonical =
      resolveCatalogIngredient(
        name,
        ingredientOptions
      ) ??
      resolveLocalizedIngredient(name) ??
      name;

    unique.set(
      normalizeIngredient(canonical),
      canonical
    );

    if (unique.size === maxIngredients) {
      break;
    }
  }

  const selected = [...unique.values()];

  const options = [
    ...new Set([
      ...ingredientOptions,
      ...selected,
    ]),
  ];

  // Include any selected ingredients that
  // were not present in the current catalog.
  const catalogNames = new Set(
    localizedCatalog.map(
      (ingredient) => ingredient.name
    )
  );

  const additionalNames = selected.filter(
    (name) => !catalogNames.has(name)
  );

  const additionalTranslations =
    additionalNames.length > 0
      ? await getLocalizedIngredients(
          additionalNames,
          locale
        )
      : [];

  // These are serializable display labels.
  // The original ingredient names remain
  // unchanged for searches and form submissions.
  const localizedIngredients = [
    ...localizedCatalog,
    ...additionalTranslations,
  ];

  const categoryOptions =
    categories.status === "fulfilled"
      ? categories.value
      : [];

  const path = `/${locale}/search`;

  const filtered = Boolean(
    query || selected.length || category
  );

  // Keep the existing search draft identity
  // independent of translated display labels.
  const searchKey = JSON.stringify([
    query,
    selected,
    category,
  ]);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">

      {/* Search filters and advertising placement */}
      <div className="min-w-0 space-y-6">
        <Suspense>
          <PantrySearch locale={locale} />
        </Suspense>

        <RecipeSearchForm
          locale={locale}
          key={searchKey}
          path={path}
          query={query}
          selected={selected}
          category={category}
          options={options}
          localizedIngredients={localizedIngredients}
          categoryOptions={categoryOptions}
          limit={maxIngredients}
          searchKey={searchKey}
          filtered={filtered}
          filtersFailed={
            ingredients.status === "rejected" ||
            categories.status === "rejected"
          }
          text={text}
        />

        <div className="hidden lg:block">
          <AdvertisementPlaceholder
            locale={locale}
          />
        </div>
      </div>

      {/* Recipe search results */}
      <section aria-labelledby="recipe-results">
        <h2
          id="recipe-results"
          className="mb-4 text-2xl font-bold"
        >
          {filtered ? text.results : text.defaults}
        </h2>

        <Suspense
          key={searchKey}
          fallback={
            <p role="status">
              {text.loading}
            </p>
          }
        >
          <RecipeResults
            locale={locale}
            query={query}
            ingredients={selected}
            category={category}
          />
        </Suspense>
      </section>
    </div>
  );
}

async function RecipeResults({
  locale,
  query,
  ingredients,
  category,
}: {
  locale: keyof typeof copy;
  query: string;
  ingredients: string[];
  category: string;
}) {
  const text = copy[locale];

  const minimum = 5;

  // Preserve the team's existing search
  // ranking and fallback functionality.
  const results = await rankSearch(
    query,
    ingredients,
    category,
    minimum
  ).catch(() => null);

  if (results === null) {
    return (
      <p role="alert">
        {text.error}
      </p>
    );
  }

  const { exact, related } = results;

  const remaining =
    minimum - exact.length - related.length;

  const labels = fallbackCopy[locale];

  return (
    <div className="space-y-6">

      {(query ||
        ingredients.length > 0 ||
        category) &&
        exact.length > 0 && (
          <p
            role="status"
            className="text-sm text-[var(--text-muted)]"
          >
            {new Intl.NumberFormat(locale).format(
              exact.length
            )}{" "}

            {locale === "en"
              ? exact.length === 1
                ? "exact match"
                : "exact matches"
              : locale === "es"
                ? exact.length === 1
                  ? "coincidencia exacta"
                  : "coincidencias exactas"
                : exact.length === 1
                  ? "resultado exato"
                  : "resultados exatos"}
          </p>
        )}

      {exact.length ? (
        <RecipeList
          locale={locale}
          recipes={exact}
        />
      ) : (
        <p role="status">
          {text.empty}
        </p>
      )}

      {related.length > 0 && (
        <section
          aria-labelledby="similar-recipes"
          className="space-y-3"
        >
          <h3
            id="similar-recipes"
            className="text-xl font-bold"
          >
            {labels.related}
          </h3>

          <RecipeList
            locale={locale}
            recipes={related.map(
              ({
                recipe,
                nameMatched,
                matchedIngredients,
                sharedCategory,
              }) => ({
                ...recipe,

                note: [
                  sharedCategory
                    ? `${labels.sameCategory}: ${categoryLabel(
                        sharedCategory,
                        locale
                      )}`
                    : "",

                  ingredients.length
                    ? labels.overlap(
                        matchedIngredients,
                        ingredients.length
                      )
                    : "",

                  query && !nameMatched
                    ? labels.nameMiss
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · "),
              })
            )}
          />
        </section>
      )}

      {remaining > 0 &&
        (query ||
          ingredients.length > 0 ||
          category) && (
          <Suspense>
            <PopularResults
              locale={locale}
              limit={remaining}
              excluded={[
                ...exact.map(
                  (recipe) => recipe.id
                ),

                ...related.map(
                  ({ recipe }) => recipe.id
                ),
              ]}
            />
          </Suspense>
        )}
    </div>
  );
}

async function PopularResults({
  locale,
  limit,
  excluded,
}: {
  locale: keyof typeof copy;
  limit: number;
  excluded: string[];
}) {
  const recipes =
    await getPopularSearchRecipes(
      new Set(excluded),
      limit
    ).catch(() => []);

  if (!recipes.length) {
    return null;
  }

  return (
    <section
      aria-labelledby="popular-recipes"
      className="space-y-3"
    >
      <h3
        id="popular-recipes"
        className="text-xl font-bold"
      >
        {fallbackCopy[locale].popular}
      </h3>

      <RecipeList
        locale={locale}
        recipes={recipes}
      />
    </section>
  );
}

async function RecipeList({
  locale,
  recipes,
}: {
  locale: keyof typeof copy;
  recipes: (RecipeSummary & {
    note?: string;
  })[];
}) {
  // Reuse the existing persistent recipe
  // title translation service.
  //
  // Keep automatic translation disabled
  // for search result lists.
  const localizedRecipes =
    await getLocalizedRecipeTitles(
      recipes.map((recipe) => ({
        ...recipe,
        imageAlt: recipe.title,
      })),
      locale
    );

  return (
    <ul className="space-y-3">
      {localizedRecipes.map((recipe) => {
        const image = mealImage(recipe.image);

        return (
          <li key={recipe.id}>
            <Link
              href={`/${locale}/recipes/${encodeURIComponent(
                recipe.id
              )}`}
              prefetch={false}
              className="flex items-center gap-4 rounded-[var(--radius-medium)] border border-[var(--border-color)] bg-[var(--surface)] p-3 hover:border-[var(--brand-accent)] sm:gap-5"
            >
              {image ? (
                <Image
                  src={image}
                  alt=""
                  width={112}
                  height={88}
                  className="h-18 w-22 shrink-0 rounded-lg object-cover sm:h-22 sm:w-28"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="h-18 w-22 shrink-0 rounded-lg bg-[var(--surface-muted)] sm:h-22 sm:w-28"
                />
              )}

              <span className="min-w-0 flex-1 break-words">
                <span className="block text-lg font-semibold">
                  {recipe.title}
                </span>

                {recipe.note && (
                  <span className="block text-sm text-[var(--text-muted)]">
                    {recipe.note}
                  </span>
                )}
              </span>

              <span
                aria-hidden="true"
                className="text-[var(--brand-accent)]"
              >
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function LocalizedSearch({
  params,
  searchParams,
}: Props) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dictionary =
    await getDictionary(locale);

  const text = copy[locale];

  return (
    <>
      <Header
        locale={locale}
        dictionary={dictionary}
      />

      <main
        id="main-content"
        className="site-container py-10 sm:py-14"
      >
        <div className="mb-8 border-b border-[var(--border-color)] pb-6">
          <h1 className="text-3xl font-bold sm:text-4xl">
            {text.title}
          </h1>

          <p className="mt-2 text-[var(--text-muted)]">
            {text.intro}
          </p>
        </div>

        <Suspense
          fallback={
            <p role="status">
              {text.loading}
            </p>
          }
        >
          <SearchContent
            locale={locale}
            searchParams={searchParams}
          />
        </Suspense>
      </main>

      <Footer
        locale={locale}
        dictionary={dictionary}
      />
    </>
  );
}

export default function SearchPage(props: Props) {
  return (
    <Suspense>
      <LocalizedSearch {...props} />
    </Suspense>
  );
}

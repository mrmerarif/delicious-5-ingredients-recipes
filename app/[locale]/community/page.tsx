import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { authCopy } from "@/lib/auth/copy";
import { getCurrentUser } from "@/lib/auth/session";
import { submitCommunityRecipe, withdrawCommunityRecipe } from "@/lib/community/actions";
import {
  communityCopy,
  isCommunityError,
  maxCommunityIngredients,
  type CommunityCopy,
} from "@/lib/community/copy";
import { getMyCommunityRecipes } from "@/lib/community/recipes";
import { isValidLocale, localeLanguageTags, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string | string[]; saved?: string | string[] }>;
};

const inputStyle =
  "w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface)] p-3";

const statusStyle = {
  pending: "bg-[var(--fsm-accent-2)] text-[var(--fsm-primary)]",
  approved: "bg-green-700 text-white",
  rejected: "bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border-color)]",
} as const;

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  const text = communityCopy[isValidLocale(locale) ? locale : "en"];
  return { title: text.title, description: text.intro };
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function SubmitForm({ locale, text }: { locale: Locale; text: CommunityCopy }) {
  return (
    <form action={submitCommunityRecipe.bind(null, locale)} className="space-y-5">
      <label className="block space-y-2 font-semibold">
        <span>{text.recipeTitle}</span>
        <input type="text" name="title" required minLength={3} maxLength={80} className={inputStyle} />
      </label>

      <fieldset className="space-y-3">
        <legend className="font-semibold">{text.ingredientsLegend}</legend>
        <p className="text-sm text-[var(--text-muted)]">{text.ingredientsHint}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: maxCommunityIngredients }, (_, index) => (
            <label key={index} className="block space-y-1 text-sm">
              <span>{text.ingredient(index + 1)}</span>
              <input
                type="text"
                name="ingredient"
                required={index === 0}
                maxLength={60}
                className={inputStyle}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-2 font-semibold">
        <span>{text.instructions}</span>
        <textarea
          name="instructions"
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          className={inputStyle}
        />
      </label>

      <button type="submit" className="btn-primary w-full sm:w-auto">
        {text.submit}
      </button>
    </form>
  );
}

async function MemberArea({ locale, text, searchParams }: {
  locale: Locale;
  text: CommunityCopy;
  searchParams: Props["searchParams"];
}) {
  const user = await getCurrentUser();
  const path = `/${locale}/community`;

  if (!user) {
    return (
      <section
        aria-labelledby="join-title"
        className="rounded-[var(--radius-large)] border border-[var(--border-color)] bg-[var(--surface-muted)] p-6 sm:p-8"
      >
        <h2 id="join-title" className="text-2xl font-bold">{text.signedOutTitle}</h2>
        <p className="mt-2 text-[var(--text-muted)]">{text.signedOutText}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/${locale}/signup?next=${encodeURIComponent(path)}`} className="btn-primary">
            {authCopy[locale].signupTitle}
          </Link>
          <Link href={`/${locale}/login?next=${encodeURIComponent(path)}`} className="btn-accent">
            {authCopy[locale].loginTitle}
          </Link>
        </div>
      </section>
    );
  }

  const { error, saved } = await searchParams;
  const errorCode = first(error);
  const savedCode = first(saved);

  let recipes: Awaited<ReturnType<typeof getMyCommunityRecipes>> | null = null;
  try {
    recipes = await getMyCommunityRecipes(user.id);
  } catch {
    recipes = null;
  }

  const dateFormat = new Intl.DateTimeFormat(localeLanguageTags[locale], { dateStyle: "medium" });

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
      <section
        id="submit-recipe"
        aria-labelledby="submit-title"
        className="rounded-[var(--radius-large)] border border-[var(--border-color)] bg-[var(--surface-muted)] p-6 sm:p-8"
      >
        <h2 id="submit-title" className="text-2xl font-bold">{text.formTitle}</h2>
        <p className="mb-5 mt-2 text-[var(--text-muted)]">{text.formIntro}</p>
        {isCommunityError(errorCode) && (
          <p role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {text.errors[errorCode]}
          </p>
        )}
        <SubmitForm locale={locale} text={text} />
      </section>

      <section id="my-recipes" aria-labelledby="my-recipes-title" className="space-y-4">
        <h2 id="my-recipes-title" className="text-2xl font-bold">{text.myRecipesTitle}</h2>
        {savedCode === "submitted" && <p role="status">{text.submitted}</p>}
        {savedCode === "withdrawn" && <p role="status">{text.withdrawn}</p>}

        {recipes === null ? (
          <p role="alert">{text.unavailable}</p>
        ) : recipes.length === 0 ? (
          <p className="text-[var(--text-muted)]">{text.noRecipes}</p>
        ) : (
          <ul className="space-y-3">
            {recipes.map((recipe) => (
              <li
                key={recipe.id}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-semibold">{recipe.title}</h3>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[recipe.status]}`}>
                    {text.status[recipe.status]}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {text.submittedOn} {dateFormat.format(new Date(recipe.created_at))}
                </p>
                <p className="mt-2 text-sm">{recipe.ingredients.join(" · ")}</p>
                {recipe.status === "pending" && (
                  <form action={withdrawCommunityRecipe.bind(null, locale)} className="mt-3">
                    <input type="hidden" name="id" value={recipe.id} />
                    <button
                      type="submit"
                      aria-label={`${text.withdraw}: ${recipe.title}`}
                      className="min-h-10 rounded-full border border-[var(--border-color)] px-4 text-sm hover:border-[var(--brand-accent)]"
                    >
                      {text.withdraw}
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

async function LocalizedCommunity({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dictionary = await getDictionary(locale);
  const text = communityCopy[locale];

  return (
    <>
      <Header locale={locale} dictionary={dictionary} />
      <main id="main-content" className="site-container space-y-10 py-10 sm:py-14">
        <div className="border-b border-[var(--border-color)] pb-6">
          <h1 className="text-3xl font-bold sm:text-4xl">{text.title}</h1>
          <p className="mt-3 max-w-3xl text-lg text-[var(--text-muted)]">{text.intro}</p>
        </div>

        <section aria-labelledby="how-title">
          <h2 id="how-title" className="text-2xl font-bold">{text.howTitle}</h2>
          <ol className="mt-5 grid gap-4 md:grid-cols-3">
            {text.steps.map((step, index) => (
              <li
                key={step.title}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-muted)] p-5"
              >
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--brand-accent)] font-bold text-white"
                >
                  {index + 1}
                </span>
                <h3 className="mt-3 font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <Suspense fallback={<p role="status">…</p>}>
          <MemberArea locale={locale} text={text} searchParams={searchParams} />
        </Suspense>

        <section
          aria-labelledby="guidelines-title"
          className="rounded-xl border-l-4 border-[var(--fsm-accent-2)] bg-[var(--surface-muted)] p-5"
        >
          <h2 id="guidelines-title" className="text-xl font-bold">{text.guidelinesTitle}</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {text.guidelines.map((rule) => <li key={rule}>{rule}</li>)}
          </ul>
        </section>
      </main>
      <Footer locale={locale} dictionary={dictionary} />
    </>
  );
}

export default function CommunityPage(props: Props) {
  return (
    <Suspense>
      <LocalizedCommunity {...props} />
    </Suspense>
  );
}

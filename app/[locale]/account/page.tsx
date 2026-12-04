import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { updateDisplayName } from "@/lib/account/actions";
import { getDisplayName } from "@/lib/account/profile";
import { accountCopy, isAccountError } from "@/lib/account/copy";
import { signOut } from "@/lib/auth/actions";
import { authCopy } from "@/lib/auth/copy";
import { requireUser } from "@/lib/auth/session";
import { isValidLocale, localeLanguageTags, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string | string[]; saved?: string | string[] }>;
};

const inputStyle =
  "w-full rounded-lg border border-[var(--border-color)] bg-[var(--surface)] p-3";

const cardStyle =
  "rounded-[var(--radius-large)] border border-[var(--border-color)] bg-[var(--surface-muted)] p-6 sm:p-8";

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: accountCopy[isValidLocale(locale) ? locale : "en"].title,
    robots: { index: false, follow: false },
  };
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function AccountContent({ locale, searchParams }: {
  locale: Locale;
  searchParams: Props["searchParams"];
}) {
  const user = await requireUser(locale, `/${locale}/account`);
  const text = accountCopy[locale];
  const { error, saved } = await searchParams;
  const errorCode = first(error);

  const currentName = await getDisplayName(user) ?? "";
  const memberSince = new Intl.DateTimeFormat(localeLanguageTags[locale], { dateStyle: "long" })
    .format(new Date(user.created_at));

  const shortcuts = [
    { label: text.pantry, href: `/${locale}/pantry` },
    { label: text.community, href: `/${locale}/community#my-recipes` },
    { label: text.mealPlanner, href: `/${locale}/meal-planner` },
  ];

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
      <section aria-labelledby="profile-title" className={cardStyle}>
        <h2 id="profile-title" className="text-2xl font-bold">{text.profileTitle}</h2>

        {/^(?:1|\d{13})$/.test(first(saved) ?? "") && <p role="status" className="mt-4">{text.saved}</p>}
        {isAccountError(errorCode) && (
          <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {text.errors[errorCode]}
          </p>
        )}

        <dl className="mt-5 space-y-3">
          <div>
            <dt className="text-sm text-[var(--text-muted)]">{text.email}</dt>
            <dd className="font-semibold break-all">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--text-muted)]">{text.memberSince}</dt>
            <dd className="font-semibold">{memberSince}</dd>
          </div>
        </dl>

        <form action={updateDisplayName.bind(null, locale)} className="mt-6 space-y-4">
          <label className="block space-y-2 font-semibold">
            <span>{text.displayName}</span>
            <input
              type="text"
              name="displayName"
              autoComplete="name"
              maxLength={60}
              defaultValue={currentName}
              aria-describedby="display-name-hint"
              className={inputStyle}
            />
            <span id="display-name-hint" className="block text-sm font-normal text-[var(--text-muted)]">
              {text.displayNameHint}
            </span>
          </label>
          <button type="submit" className="btn-primary">{text.save}</button>
        </form>
      </section>

      <div className="space-y-6">
        <section aria-labelledby="shortcuts-title" className={cardStyle}>
          <h2 id="shortcuts-title" className="text-xl font-bold">{text.shortcutsTitle}</h2>
          <ul className="mt-4 space-y-2">
            {shortcuts.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="inline-flex min-h-11 items-center font-semibold underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="signout-title" className={cardStyle}>
          <h2 id="signout-title" className="text-xl font-bold">{text.signOutTitle}</h2>
          <p className="mt-2 text-[var(--text-muted)]">{text.signOutText}</p>
          <form action={signOut} className="mt-4">
            <input type="hidden" name="locale" value={locale} />
            <button type="submit" className="btn-accent">{authCopy[locale].signOut}</button>
          </form>
        </section>
      </div>
    </div>
  );
}

async function LocalizedAccount({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dictionary = await getDictionary(locale);
  const text = accountCopy[locale];

  return (
    <>
      <Header locale={locale} dictionary={dictionary} />
      <main id="main-content" className="site-container space-y-8 py-10 sm:py-14">
        <div className="border-b border-[var(--border-color)] pb-5">
          <h1 className="text-3xl font-bold">{text.title}</h1>
          <p className="mt-2 text-[var(--text-muted)]">{text.intro}</p>
        </div>
        <Suspense fallback={<p role="status">{authCopy[locale].pending}</p>}>
          <AccountContent locale={locale} searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer locale={locale} dictionary={dictionary} />
    </>
  );
}

export default function AccountPage(props: Props) {
  return (
    <Suspense>
      <LocalizedAccount {...props} />
    </Suspense>
  );
}

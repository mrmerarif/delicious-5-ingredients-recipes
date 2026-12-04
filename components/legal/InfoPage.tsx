import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { isValidLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { infoPages, type InfoPageKey } from "@/lib/legal/copy";

export type InfoPageProps = {
  params: Promise<{ locale: string }>;
};

export async function infoPageMetadata(page: InfoPageKey, { params }: InfoPageProps): Promise<Metadata> {
  const { locale } = await params;
  return { title: infoPages[isValidLocale(locale) ? locale : "en"][page].title };
}

async function LocalizedInfoPage({ page, params }: InfoPageProps & { page: InfoPageKey }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const dictionary = await getDictionary(locale);
  const content = infoPages[locale][page];

  return (
    <>
      <Header locale={locale} dictionary={dictionary} />
      <main id="main-content" className="site-container max-w-3xl flex-1 space-y-4 py-10 sm:py-14">
        <h1 className="text-3xl font-bold">{content.title}</h1>
        {content.paragraphs.map((paragraph) => (
          <p key={paragraph} className="leading-relaxed text-[var(--text-muted)]">{paragraph}</p>
        ))}
      </main>
      <Footer locale={locale} dictionary={dictionary} />
    </>
  );
}

export default function InfoPage(props: InfoPageProps & { page: InfoPageKey }) {
  return (
    <Suspense>
      <LocalizedInfoPage {...props} />
    </Suspense>
  );
}

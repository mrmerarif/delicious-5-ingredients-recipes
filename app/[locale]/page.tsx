
import { Suspense } from "react";
import { notFound } from "next/navigation";
import LocalizedLoading from "@/components/layout/LocalizedLoading";

import Header from "../../components/layout/Header";
import Footer from "../../components/layout/Footer";

import HeroSection from "../../components/home/HeroSection";
import FeaturedRecipes from "../../components/home/FeaturedRecipes";
import KitchenEssentialsCarousel from "../../components/home/KitchenEssentialsCarousel";

import { isValidLocale } from "../../lib/i18n/config";

import { getDictionary } from "../../lib/i18n/dictionaries";

interface HomePageProps {
  params: Promise<{
    locale: string;
  }>;
}

async function LocalizedHome({
  params,
}: HomePageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dictionary = await getDictionary(locale);

  return (
    <>
      <Header
        locale={locale}
        dictionary={dictionary}
      />

      <main id="main-content">
        {/* Main recipe search hero */}
        <HeroSection
          locale={locale}
          dictionary={dictionary}
        />

        {/* Compact kitchen essentials carousel */}
        <KitchenEssentialsCarousel
          locale={locale}
          dictionary={dictionary}
        />

        {/* Featured recipes */}
        <FeaturedRecipes
          locale={locale}
          dictionary={dictionary}
        />
      </main>

      <Footer
        locale={locale}
        dictionary={dictionary}
      />
    </>
  );
}

export default function HomePage({
  params,
}: HomePageProps) {
  return (
    <Suspense fallback={<LocalizedLoading params={params} />}>
      <LocalizedHome params={params} />
    </Suspense>
  );
}

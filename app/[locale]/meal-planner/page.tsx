
import { Suspense } from "react";
import { notFound } from "next/navigation";
import LocalizedLoading from "@/components/layout/LocalizedLoading";

import Header from "../../../components/layout/Header";
import Footer from "../../../components/layout/Footer";
import MealPlannerContent from "../../../components/meal-planner/MealPlannerContent";

import { isValidLocale } from "../../../lib/i18n/config";
import { getDictionary } from "../../../lib/i18n/dictionaries";
import { getPantryKeys } from "@/lib/pantry/inventory";

interface MealPlannerPageProps {
  params: Promise<{
    locale: string;
  }>;
}

async function MealPlannerPageContent({
  params,
}: MealPlannerPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const [dictionary, pantryKeys] = await Promise.all([getDictionary(locale), getPantryKeys()]);

  return (
    <>
      <Header
        locale={locale}
        dictionary={dictionary}
      />

      <main
        id="main-content"
        className="flex-1 bg-[var(--background)]"
      >
        <MealPlannerContent locale={locale} pantryKeys={pantryKeys} />
      </main>

      <Footer
        locale={locale}
        dictionary={dictionary}
      />
    </>
  );
}

export default function MealPlannerPage({
  params,
}: MealPlannerPageProps) {
  return (
    <Suspense fallback={<LocalizedLoading params={params} />}>
      <MealPlannerPageContent params={params} />
    </Suspense>
  );
}


import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { isValidLocale, locales } from "@/lib/i18n/config";
import { notFound } from "next/navigation";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Delicious 5 Ingredients Recipes",
    template: "%s | Delicious 5 Ingredients Recipes",
  },
  description:
    "Discover easy and delicious recipes using ingredients you already have. Find meal ideas, explore recipes, and make everyday cooking simple.",
  applicationName: "Delicious 5 Ingredients Recipes",
  keywords: [
    "easy recipes",
    "5 ingredient recipes",
    "recipes by ingredients",
    "meal ideas",
    "quick meals",
    "simple cooking",
  ],
  robots: {
    index: true,
    follow: true,
  },
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

const skipLabels = { en: "Skip to content", es: "Saltar al contenido", "pt-BR": "Pular para o conteúdo" };

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen flex flex-col antialiased">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-[var(--surface)] focus:p-3">
          {skipLabels[locale]}
        </a>
        {children}
      </body>
    </html>
  );
}


"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import LanguageSwitcher from "./LanguageSwitcher";
import AuthLinks from "./AuthLinks";

import { getNavigationLinkStyle } from "./navigationStyles";

import type { Locale } from "../../lib/i18n/config";
import type { Dictionary } from "../../lib/i18n/dictionaries";

interface HeaderProps {
  locale: Locale;
  dictionary: Dictionary;
}

export default function Header({
  locale,
  dictionary,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const labels = {
    en: {
      main: "Main navigation",
      mobile: "Mobile navigation",
      open: "Open menu",
      close: "Close menu",
    },
    es: {
      main: "Navegación principal",
      mobile: "Navegación móvil",
      open: "Abrir menú",
      close: "Cerrar menú",
    },
    "pt-BR": {
      main: "Navegação principal",
      mobile: "Navegação móvel",
      open: "Abrir menu",
      close: "Fechar menu",
    },
  }[locale];

  const navigation = [
    {
      label: dictionary.navigation.home,
      href: `/${locale}`,
    },
    {
      label: dictionary.navigation.recipes,
      href: `/${locale}/search`,
    },
    {
      label: dictionary.navigation.pantry,
      href: `/${locale}/pantry`,
    },
    {
      label: dictionary.navigation.mealPlanner,
      href: `/${locale}/meal-planner`,
    },
    {
      label: dictionary.navigation.community,
      href: `/${locale}/community`,
    },
  ];

  function isActiveRoute(href: string) {
    if (href === `/${locale}`) {
      return pathname === href;
    }

    if (
      href === `/${locale}/search` &&
      pathname.startsWith(`/${locale}/recipes/`)
    ) {
      return true;
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  return (
    <>
      {/* Language row - scrolls away with the page */}
      <div className="language-row bg-[var(--header-language-bg)] text-[var(--header-language-text)]">
        <div className="site-container flex min-h-11 items-center justify-end py-1">
          <Suspense fallback={null}>
            <LanguageSwitcher
              locale={locale}
              label={dictionary.navigation.language}
            />
          </Suspense>
        </div>
      </div>

      {/* Main header - stays visible while scrolling */}
      <header className="site-header sticky top-0 z-50">

        {/* Gold divider */}
        <div
          aria-hidden="true"
          className="h-1 bg-[var(--header-divider)]"
        />

        {/* Main navigation */}
        <div className="bg-[var(--header-nav-bg)] shadow-md">
          <div className="site-container flex min-h-20 items-center justify-between gap-4 py-3">

            {/* Logo */}
            <Link
              href={`/${locale}`}
              className="flex shrink-0 items-center gap-3 rounded-lg lg:-translate-x-8"
              aria-label={dictionary.brand.name}
              onClick={() => setMenuOpen(false)}
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--header-logo-bg)] text-xl text-[var(--header-logo-text)]"
              >
                {"\u{1F37D}"}
              </span>

              <span className="flex flex-col">
                <span className="text-lg font-bold leading-tight text-[var(--header-nav-text)]">
                  Delicious 5
                </span>

                <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--header-nav-hover)]">
                  Ingredients Recipes
                </span>
              </span>
            </Link>

            {/* Desktop navigation */}
            <nav
              className="hidden items-center gap-2 lg:flex"
              aria-label={labels.main}
            >
              {navigation.map((item) => {
                const isActive = isActiveRoute(
                  item.href
                );

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={
                      isActive ? "page" : undefined
                    }
                    className={getNavigationLinkStyle(
                      isActive
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop authentication navigation */}
            <AuthLinks
              locale={locale}
              loginLabel={
                dictionary.navigation.login
              }
              signupLabel={
                dictionary.navigation.signup
              }
              className="hidden lg:flex"
            />

            {/* Mobile menu button */}
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--header-nav-muted)] text-[var(--header-nav-text)] transition-colors hover:bg-[var(--header-language-active-bg)] lg:hidden"
              onClick={() =>
                setMenuOpen((previous) => !previous)
              }
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={
                menuOpen ? labels.close : labels.open
              }
            >
              <span
                aria-hidden="true"
                className="text-2xl"
              >
                {menuOpen ? "\u00D7" : "\u2630"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile navigation */}
        {menuOpen && (
          <nav
            id="mobile-navigation"
            aria-label={labels.mobile}
            className="border-t border-white/20 bg-[var(--header-nav-bg)] shadow-lg lg:hidden"
          >
            <div className="site-container flex flex-col gap-1 py-3">
              {navigation.map((item) => {
                const isActive = isActiveRoute(
                  item.href
                );

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() =>
                      setMenuOpen(false)
                    }
                    aria-current={
                      isActive ? "page" : undefined
                    }
                    className={getNavigationLinkStyle(
                      isActive,
                      true
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {/* Mobile authentication navigation */}
              <AuthLinks
                locale={locale}
                loginLabel={
                  dictionary.navigation.login
                }
                signupLabel={
                  dictionary.navigation.signup
                }
                onNavigate={() =>
                  setMenuOpen(false)
                }
                mobile
                className="mt-2 border-t border-white/20 pt-3"
              />
            </div>
          </nav>
        )}
      </header>
    </>
  );
}

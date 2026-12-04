
/**
 * Delicious 5 Ingredients Recipes
 * Shared header navigation styles.
 *
 * All colors come from the centralized CSS theme.
 */

const baseNavigationStyle =
  "min-h-11 items-center rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--header-nav-hover)]";

const inactiveNavigationStyle =
  "text-[var(--header-nav-text)] hover:bg-[var(--header-language-active-bg)] hover:text-[var(--header-language-active-text)]";

const activeNavigationStyle =
  "bg-[var(--header-language-active-bg)] text-[var(--header-language-active-text)]";

export function getNavigationLinkStyle(
  isActive = false,
  mobile = false
): string {
  const layoutStyle = mobile
    ? "flex w-full justify-start py-3"
    : "inline-flex justify-center text-center";

  return [
    baseNavigationStyle,
    layoutStyle,
    isActive
      ? activeNavigationStyle
      : inactiveNavigationStyle,
  ].join(" ");
}


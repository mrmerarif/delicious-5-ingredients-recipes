
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { signOut } from "@/lib/auth/actions";
import { authCopy } from "@/lib/auth/copy";
import type { Locale } from "@/lib/i18n/config";

import { getNavigationLinkStyle } from "./navigationStyles";

type CurrentUser = {
  id: string;
  email: string | null;
  displayName: string | null;
};

interface AuthLinksProps {
  locale: Locale;
  loginLabel: string;
  signupLabel: string;
  onNavigate?: () => void;
  className?: string;
  mobile?: boolean;
}

export default function AuthLinks(props: AuthLinksProps) {
  return <Suspense><AuthLinksContent {...props} /></Suspense>;
}

function AuthLinksContent({
  locale,
  loginLabel,
  signupLabel,
  onNavigate,
  className = "",
  mobile = false,
}: AuthLinksProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const nameRevision = pathname === `/${locale}/account` ? searchParams.get("saved") : null;

  // undefined = still loading
  // null = signed out
  const [user, setUser] = useState<
    CurrentUser | null | undefined
  >(undefined);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/auth/me", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) =>
        response.ok
          ? response.json()
          : { user: null }
      )
      .then(
        (body: { user: CurrentUser | null }) => {
          if (!controller.signal.aborted) {
            setUser(body.user);
          }
        }
      )
      .catch(() => {
        if (!controller.signal.aborted) {
          setUser(null);
        }
      });

    return () => controller.abort();
  }, [pathname, nameRevision]);

  const loginPath = `/${locale}/login`;
  const signupPath = `/${locale}/signup`;
  const accountPath = `/${locale}/account`;

  const isLoginActive =
    pathname === loginPath ||
    pathname.startsWith(`${loginPath}/`);

  const isSignupActive =
    pathname === signupPath ||
    pathname.startsWith(`${signupPath}/`);

  const isAccountActive =
    pathname === accountPath ||
    pathname.startsWith(`${accountPath}/`);

  const containerStyle = mobile
    ? "flex flex-col items-stretch gap-1"
    : "items-center gap-2";

  if (user === undefined) {
    return (
      <div
        className={`${containerStyle} ${className}`}
        aria-hidden="true"
      />
    );
  }

  if (user) {
    return (
      <div
        className={`${containerStyle} ${className}`}
      >
        {/* My Account navigation */}
        <Link
          href={accountPath}
          className={`${getNavigationLinkStyle(
            isAccountActive,
            mobile
          )} ${mobile ? "w-full" : "max-w-48"}`}
          title={user.email ?? undefined}
          aria-current={
            isAccountActive ? "page" : undefined
          }
          onClick={onNavigate}
        >
          <span className="min-w-0 truncate">
            {user.displayName || user.email}
          </span>
        </Link>

        {/* Sign out */}
        <form
          action={signOut}
          className={mobile ? "w-full" : ""}
        >
          <input
            type="hidden"
            name="locale"
            value={locale}
          />

          <button
            type="submit"
            className={getNavigationLinkStyle(
              false,
              mobile
            )}
            onClick={onNavigate}
          >
            {authCopy[locale].signOut}
          </button>
        </form>
      </div>
    );
  }

  // Bring the visitor back to the current page
  // after logging in or creating an account.
  const query = searchParams.toString();
  const returnPath = query ? `${pathname}?${query}` : pathname;
  const next =
    isLoginActive || isSignupActive
      ? ""
      : `?next=${encodeURIComponent(returnPath)}`;

  return (
    <div
      className={`${containerStyle} ${className}`}
    >
      <Link
        href={`${loginPath}${next}`}
        aria-current={
          isLoginActive ? "page" : undefined
        }
        className={getNavigationLinkStyle(
          isLoginActive,
          mobile
        )}
        onClick={onNavigate}
      >
        {loginLabel}
      </Link>

      <Link
        href={`${signupPath}${next}`}
        aria-current={
          isSignupActive ? "page" : undefined
        }
        className={getNavigationLinkStyle(
          isSignupActive,
          mobile
        )}
        onClick={onNavigate}
      >
        {signupLabel}
      </Link>
    </div>
  );
}

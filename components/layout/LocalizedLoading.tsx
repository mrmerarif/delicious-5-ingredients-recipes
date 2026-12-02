import { getValidLocale } from "@/lib/i18n/config";

const labels = {
  en: "Loading…",
  es: "Cargando…",
  "pt-BR": "Carregando…",
};

export default async function LocalizedLoading({ params }: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return (
    <main id="main-content" className="grid min-h-screen place-items-center px-6">
      <p role="status" className="text-[var(--text-muted)]">{labels[getValidLocale(locale)]}</p>
    </main>
  );
}

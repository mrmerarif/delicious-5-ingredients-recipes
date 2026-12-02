import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isValidLocale } from "@/lib/i18n/config";

const content = {
  en: {
    privacy: ["Privacy", "Supabase manages account information and saves pantry ingredients for signed-in users. We count recipe page visits to show popular recipes. The meal planner saves scheduled meals in your browser."],
    terms: ["Terms of use", "This is a student recipe discovery project. Recipes come from TheMealDB and may include automatic translations. Check ingredients and quantities against the original recipe where available, especially if you have dietary restrictions."],
    contact: ["Contact", "Use the project’s GitHub issue tracker to report a bug or suggest an improvement. GitHub issues are public, so leave out passwords and personal account information."],
    issues: "Open the GitHub issue tracker",
    source: "Visit TheMealDB",
  },
  es: {
    privacy: ["Privacidad", "Supabase gestiona la información de las cuentas y guarda los ingredientes de la despensa de los usuarios con sesión iniciada. Contamos las visitas a las páginas de recetas para mostrar las más populares. El planificador guarda las comidas programadas en tu navegador."],
    terms: ["Términos de uso", "Este es un proyecto estudiantil para descubrir recetas. Las recetas provienen de TheMealDB y pueden incluir traducciones automáticas. Comprueba los ingredientes y las cantidades en la receta original cuando esté disponible, especialmente si tienes restricciones alimentarias."],
    contact: ["Contacto", "Usa el registro de incidencias de GitHub para informar de un error o sugerir una mejora. Las incidencias son públicas. Evita publicar contraseñas o información personal de tu cuenta."],
    issues: "Abrir el registro de incidencias de GitHub",
    source: "Visitar TheMealDB",
  },
  "pt-BR": {
    privacy: ["Privacidade", "O Supabase gerencia as informações da conta e salva os ingredientes da despensa de usuários conectados. Contamos as visitas às páginas de receitas para mostrar as mais populares. O planejador salva as refeições programadas no seu navegador."],
    terms: ["Termos de uso", "Este é um projeto estudantil para descobrir receitas. As receitas vêm do TheMealDB e podem incluir traduções automáticas. Confira os ingredientes e as quantidades na receita original quando disponível, especialmente se você tiver restrições alimentares."],
    contact: ["Contato", "Use o rastreador de issues do GitHub para relatar um erro ou sugerir uma melhoria. As issues são públicas. Evite publicar senhas ou informações pessoais da sua conta."],
    issues: "Abrir o rastreador de issues do GitHub",
    source: "Visitar o TheMealDB",
  },
};

export type InfoProps = { params: Promise<{ locale: string }> };
type InfoKind = "privacy" | "terms" | "contact";

async function Content({ params, kind }: InfoProps & { kind: InfoKind }) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const text = content[locale];
  const [title, description] = text[kind];

  return (
    <>
      <Header locale={locale} dictionary={dictionary} />
      <main id="main-content" className="site-container flex-1 py-10 sm:py-14">
        <article className="max-w-prose space-y-5">
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          <p className="leading-relaxed text-[var(--text-muted)]">{description}</p>
          {kind === "contact" && <a className="btn-primary" href="https://github.com/mrmerarif/delicious-5-ingredients-recipes/issues">{text.issues}</a>}
          {kind === "terms" && <a className="inline-flex min-h-11 items-center underline" href="https://www.themealdb.com/">{text.source}</a>}
        </article>
      </main>
      <Footer locale={locale} dictionary={dictionary} />
    </>
  );
}

export default function ProjectInfoPage(props: InfoProps & { kind: InfoKind }) {
  return <Suspense><Content {...props} /></Suspense>;
}

import type { Locale } from "@/lib/i18n/config";

export type InfoPageKey = "privacy" | "terms" | "contact";

type InfoPage = { title: string; paragraphs: string[] };

/** Short informational pages linked from the footer. */
export const infoPages: Record<Locale, Record<InfoPageKey, InfoPage>> = {
  en: {
    privacy: {
      title: "Privacy Policy",
      paragraphs: [
        "Delicious 5 Ingredients Recipes is a BYU-Idaho CSE 499 senior project.",
        "When you create an account we store your email, your optional display name, your pantry ingredients and the recipes you submit to the community. This data is only used to run the features of this website.",
        "Your data is stored in Supabase and protected so that only you can read or change it. We do not sell or share your information. You can ask us to delete your account at any time.",
      ],
    },
    terms: {
      title: "Terms of Use",
      paragraphs: [
        "This website is a student project provided for learning and demonstration purposes, without warranties of any kind.",
        "Recipe data comes from TheMealDB. Always check ingredients for allergies and follow safe food-handling practices.",
        "Recipes you submit must be your own and follow the community guidelines. We may decline or remove submissions.",
      ],
    },
    contact: {
      title: "Contact",
      paragraphs: [
        "This website was built by Merari Flores, Samuel Riveros and Lucas Perez Echeimberg for the BYU-Idaho CSE 499 Senior Project.",
        "For questions or feedback, please contact the team through the BYU-Idaho course channels.",
      ],
    },
  },
  es: {
    privacy: {
      title: "Política de privacidad",
      paragraphs: [
        "Delicious 5 Ingredients Recipes es un proyecto final del curso CSE 499 de BYU-Idaho.",
        "Cuando creas una cuenta guardamos tu correo, tu nombre visible opcional, los ingredientes de tu despensa y las recetas que envías a la comunidad. Estos datos solo se usan para el funcionamiento de este sitio.",
        "Tus datos se guardan en Supabase y están protegidos para que solo tú puedas verlos o modificarlos. No vendemos ni compartimos tu información. Puedes pedirnos que eliminemos tu cuenta en cualquier momento.",
      ],
    },
    terms: {
      title: "Términos de uso",
      paragraphs: [
        "Este sitio es un proyecto estudiantil ofrecido con fines de aprendizaje y demostración, sin garantías de ningún tipo.",
        "Los datos de las recetas provienen de TheMealDB. Revisa siempre los ingredientes por alergias y sigue prácticas seguras de manipulación de alimentos.",
        "Las recetas que envíes deben ser tuyas y seguir las normas de la comunidad. Podemos rechazar o eliminar envíos.",
      ],
    },
    contact: {
      title: "Contacto",
      paragraphs: [
        "Este sitio fue creado por Merari Flores, Samuel Riveros y Lucas Perez Echeimberg para el proyecto final CSE 499 de BYU-Idaho.",
        "Para preguntas o comentarios, contacta al equipo a través de los canales del curso de BYU-Idaho.",
      ],
    },
  },
  "pt-BR": {
    privacy: {
      title: "Política de privacidade",
      paragraphs: [
        "Delicious 5 Ingredients Recipes é um projeto final da disciplina CSE 499 da BYU-Idaho.",
        "Quando você cria uma conta, armazenamos seu e-mail, seu nome de exibição opcional, os ingredientes da sua despensa e as receitas que você envia para a comunidade. Esses dados são usados apenas para o funcionamento deste site.",
        "Seus dados ficam no Supabase e são protegidos para que só você possa vê-los ou alterá-los. Não vendemos nem compartilhamos suas informações. Você pode pedir a exclusão da sua conta a qualquer momento.",
      ],
    },
    terms: {
      title: "Termos de uso",
      paragraphs: [
        "Este site é um projeto acadêmico oferecido para fins de aprendizado e demonstração, sem garantias de qualquer tipo.",
        "Os dados das receitas vêm do TheMealDB. Sempre confira os ingredientes por causa de alergias e siga práticas seguras de manipulação de alimentos.",
        "As receitas que você enviar devem ser suas e seguir as regras da comunidade. Podemos recusar ou remover envios.",
      ],
    },
    contact: {
      title: "Contato",
      paragraphs: [
        "Este site foi criado por Merari Flores, Samuel Riveros e Lucas Perez Echeimberg para o projeto final CSE 499 da BYU-Idaho.",
        "Para dúvidas ou sugestões, entre em contato com a equipe pelos canais da disciplina na BYU-Idaho.",
      ],
    },
  },
};
